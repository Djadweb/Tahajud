import { useEffect, useRef, useState } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';

/**
 * useVoiceControls
 * - Uses `expo-speech-recognition` when available for speech detection.
 * - Falls back to a disabled no-op implementation if the native module is not present.
 *
 * API:
 *   const { listening, startListening, stopListening } = useVoiceControls(onStart, onStop)
 *
 * onStart / onStop are callbacks invoked when start/stop phrases are detected.
 */
export function useVoiceControls(onStartCommand: () => void, onStopCommand: () => void) {
  const [listening, setListening] = useState(false);
  const lastTriggerRef = useRef(0);
  const speechRef = useRef<any>(null);
  // keyword detection state: require N confirmations in a short window to reduce false positives
  const detectionsRef = useRef<{ start: number; stop: number }>({ start: 0, stop: 0 });
  const detectionTimersRef = useRef<{ start?: number | null; stop?: number | null }>({});
  const CONFIRM_WINDOW = 1200; // ms within which repeated detections confirm a keyword
  const MIN_TRIGGER_THROTTLE = 1500; // ms between accepted triggers

  // No native Vosk logic — we will dynamically import `expo-speech-recognition`
  // at runtime and fall back to a disabled no-op implementation when it's
  // not present. This avoids requiring native binaries in the JS bundle.
  useEffect(() => {
    speechRef.current = null;
  }, []);

  async function requestPermissionsIfNeeded() {
    if (Platform.OS === 'android') {
      const ok = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      return ok === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  }

  function normalizeText(raw: string) {
    return raw.replace(/[.,/#!$%^&*;:{}=\-_`~()\u0610-\u061A\u064B-\u065F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function matchStopPhrase(text: string) {
    if (!text) return false;
    if (/(الله أكبر|الله اكبر)/.test(text)) return true;
    if (/\b(allahu akbar|allah akbar)\b/.test(text)) return true;
    if (text.includes('allah') && text.includes('akbar')) return true;
    return false;
  }

  function matchStartPhrase(text: string) {
    if (!text) return false;
    if (/بسم الله الرحمن الرحيم/.test(text)) return true;
    if (/\b(bismillah|bismi allah|bismillah ar rahman ar rahim|bismillah ar-rahman ar-rahim)\b/.test(text)) return true;
    if (text.includes('bism') && text.includes('allah')) return true;
    return false;
  }

  function confirmAndTrigger(matcher: () => boolean, trigger: () => void) {
    const now = Date.now();
    // throttle overall triggers
    if (now - lastTriggerRef.current < MIN_TRIGGER_THROTTLE) return;
    // We use a two-hit confirmation inside CONFIRM_WINDOW for robustness.
    if (matcher()) {
      // Determine which matcher it is (start vs stop) by calling both matchers externally
      // This function will be called separately for each; here we just trigger immediately if called.
      lastTriggerRef.current = now;
      trigger();
    }
  }

  function handleTranscript(transcript: string) {
    const norm = normalizeText(transcript || '');

    // Keyword-only detection with confirmation: increment counters for matches, require 2 within window
    if (matchStopPhrase(norm)) {
      detectionsRef.current.stop += 1;
      if (detectionTimersRef.current.stop) {
        clearTimeout(detectionTimersRef.current.stop as any);
      }
      detectionTimersRef.current.stop = setTimeout(() => { detectionsRef.current.stop = 0; detectionTimersRef.current.stop = null; }, CONFIRM_WINDOW) as any;
      if (detectionsRef.current.stop >= 2) {
        const now = Date.now();
        if (now - lastTriggerRef.current >= MIN_TRIGGER_THROTTLE) {
          lastTriggerRef.current = now;
          detectionsRef.current.stop = 0;
          if (detectionTimersRef.current.stop) { clearTimeout(detectionTimersRef.current.stop as any); detectionTimersRef.current.stop = null; }
          onStopCommand();
        }
      }
    }

    if (matchStartPhrase(norm)) {
      detectionsRef.current.start += 1;
      if (detectionTimersRef.current.start) {
        clearTimeout(detectionTimersRef.current.start as any);
      }
      detectionTimersRef.current.start = setTimeout(() => { detectionsRef.current.start = 0; detectionTimersRef.current.start = null; }, CONFIRM_WINDOW) as any;
      if (detectionsRef.current.start >= 2) {
        const now = Date.now();
        if (now - lastTriggerRef.current >= MIN_TRIGGER_THROTTLE) {
          lastTriggerRef.current = now;
          detectionsRef.current.start = 0;
          if (detectionTimersRef.current.start) { clearTimeout(detectionTimersRef.current.start as any); detectionTimersRef.current.start = null; }
          onStartCommand();
        }
      }
    }
  }

  async function startListening() {
    const ok = await requestPermissionsIfNeeded();
    if (!ok) return;
    try {
      // Try dynamic import of the expo package; it's a safe JS import and
      // won't throw TurboModule errors like native requires can.
      const SR = await import('expo-speech-recognition').then(m => m && (m.default || m)).catch(() => null);
      if (!SR) {
        console.warn('expo-speech-recognition not available; voice controls disabled');
        return;
      }
      speechRef.current = SR;

      // Attempt multiple common APIs for speech-recognition packages. The
      // library may expose event callbacks or an event emitter.
      if (typeof SR.addListener === 'function') {
        try {
          SR.addListener('partial', (e: any) => { if (e && (e.partial || e.text)) handleTranscript(e.partial || e.text); });
          SR.addListener('result', (e: any) => { if (e && (e.text || e.partial)) handleTranscript(e.text || e.partial); });
        } catch {}
      }
      if ('onPartial' in SR) {
        try { SR.onPartial = (e: any) => handleTranscript(e.partial || e); } catch {}
      }
      if ('onResult' in SR) {
        try { SR.onResult = (e: any) => handleTranscript(e.text || e); } catch {}
      }

      // Start recognition using whichever start method exists.
      if (typeof SR.start === 'function') await SR.start();
      else if (typeof SR.startListening === 'function') await SR.startListening();
      else if (typeof SR.startRecognition === 'function') await SR.startRecognition();
      else if (typeof SR.startAsync === 'function') await SR.startAsync();

      setListening(true);
    } catch (err) {
      console.warn('startListening failed', err);
    }
  }

  async function stopListening() {
    try {
      const SR = speechRef.current;
      if (SR) {
        if (typeof SR.stop === 'function') await SR.stop();
        else if (typeof SR.stopListening === 'function') await SR.stopListening();
        else if (typeof SR.stopRecognition === 'function') await SR.stopRecognition();
      }
    } catch {}
    setListening(false);
  }

  useEffect(() => {
    return () => {
      // cleanup
      try {
        const SR = speechRef.current;
        if (SR && typeof SR.stop === 'function') SR.stop();
      } catch {}
    };
  }, []);

  return { listening, startListening, stopListening, requestPermissions: requestPermissionsIfNeeded };
}

export default useVoiceControls;
