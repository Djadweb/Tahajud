import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { SafeAreaView, View, StyleSheet, ActivityIndicator, Text, Animated, Easing, TouchableOpacity, Platform, PermissionsAndroid } from 'react-native';
import quran from '../data/quran-ar.json';
import Teleprompter from '../components/Teleprompter';
import { initDB, getLastPosition, setLastPosition, LastPosition } from '../storage/progress';
import useVoiceControls from '../hooks/useVoiceControls';

export default function ReadingScreen({
  navigate,
  forceLandscapeFallback: _forceLandscapeFallback,
  params,
}: {
  navigate?: (route: string, params?: any) => Promise<void> | void;
  forceLandscapeFallback?: boolean;
  params?: any;
}) {
  const [savedPosition, setSavedPosition] = useState<LastPosition | null>(null);
  const [ready, setReady] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [externalPlaying, setExternalPlaying] = useState<boolean | undefined>(undefined);
  const manualOverrideUntilRef = useRef<number>(0);

  // Pulse animation for the loading spinner label
  const pulseAnim = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.5, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Load last saved position on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initDB();
        const pos = await getLastPosition();
        // if params specify a chapter, prefer that as the initial position
        if (mounted) {
          if (params && typeof params.chapter === 'number') {
            setSavedPosition({
              chapter: Number(params.chapter) || 1,
              surah: params.surah || pos.surah || '—',
              ayah: Number(params.ayah || 1) || 1,
              page: Number(params.page || pos.page || 1) || 1,
              progress: 0,
              offset: params.offset ?? 0,
              maxOffset: params.maxOffset ?? 0,
              updatedAt: pos.updatedAt,
              version: pos.version,
            } as LastPosition);
          } else {
            setSavedPosition(pos);
          }
        }
      } catch (_) {}
      finally {
        if (mounted) {
          // Fade out the loading overlay then mark ready
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 400,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }).start(() => { if (mounted) setReady(true); });
        }
      }
    })();
    return () => { mounted = false; };
  }, [fadeAnim]);

  // Called by Teleprompter whenever user pauses, exits, or app backgrounds
  const handleSavePosition = useCallback(
    async (info: { chapter: number; verse: number; surahName: string; progress: number; offset: number; maxOffset: number }) => {
      try {
        const next: LastPosition = {
          chapter: info.chapter,
          surah: info.surahName,
          ayah: info.verse,
          page: info.chapter, // page not available in data; use chapter as proxy
          progress: info.progress,
          offset: info.offset,
          maxOffset: info.maxOffset,
        };
        await setLastPosition(next);
        setSavedPosition(next);
        // persisted state written
        // position saved
      } catch (err) { console.warn('handleSavePosition error', err); }
    },
    [],
  );
  // teleprompter will handle scrolling and speed

  // Voice control callbacks
  const onStartCommand = () => {
    // respect manual override window
    if (Date.now() < manualOverrideUntilRef.current) return;
    setExternalPlaying(true);
    setToast('Auto-scroll resumed — voice command received');
    setTimeout(() => setToast(null), 1800);
  };

  const onStopCommand = () => {
    // respect manual override window
    if (Date.now() < manualOverrideUntilRef.current) return;
    setExternalPlaying(false);
    setToast('Auto-scroll paused — voice command received');
    setTimeout(() => setToast(null), 1800);
  };

  const { listening, startListening, stopListening } = useVoiceControls(onStartCommand, onStopCommand);
  const { requestPermissions } = useVoiceControls(onStartCommand, onStopCommand) as any;

  const [showMicPrompt, setShowMicPrompt] = useState(false);
  const micPromptShownRef = useRef(false);

  // On first entry to the reading screen, show a one-time mic permission prompt if needed.
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!ready) return;
      if (micPromptShownRef.current) return;
      // On Android, check permission first
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
          if (!granted && mounted) {
            micPromptShownRef.current = true;
            setShowMicPrompt(true);
          }
        } catch (e) {
          // if check fails, still show prompt
          micPromptShownRef.current = true;
          setShowMicPrompt(true);
        }
      } else {
        // iOS: show the prompt once so user can trigger the system permission flow
        micPromptShownRef.current = true;
        setShowMicPrompt(true);
      }
    })();
    return () => { mounted = false; };
  }, [ready]);

  // Called by Teleprompter when user toggles play/pause manually
  const handleManualToggle = (playing: boolean) => {
    // Prevent voice from immediately overriding manual choice for 10 seconds
    manualOverrideUntilRef.current = Date.now() + 10_000;
    setExternalPlaying(undefined); // let Teleprompter internal state take control
    // optional: if user manually pauses, we could also stop listening briefly
  };

  // Build a full, ordered verses list (chapter asc, verse asc) so reader always starts at 1:1
  const versesList = useMemo(() => {
    try {
      const raw = (quran && (quran as any).quran) || (Array.isArray(quran) ? quran : null);
      if (!raw || !Array.isArray(raw) || raw.length === 0) return [];

      const cloned = Array.from(raw as any[]);
      cloned.sort((a: any, b: any) => {
        const ca = Number(a.chapter || a.surah || 0) || 0;
        const cb = Number(b.chapter || b.surah || 0) || 0;
        if (ca !== cb) return ca - cb;
        const va = Number(a.verse || a.ayah || 0) || 0;
        const vb = Number(b.verse || b.ayah || 0) || 0;
        return va - vb;
      });

      return cloned.map(v => ({
        chapter: Number(v.chapter || v.surah || 0) || 0,
        verse: Number(v.verse || v.ayah || 0) || 0,
        text: v.text || v.t || '',
      }));
    } catch (e) {
      return [];
    }
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.readerRoot}>
        {ready && (
          <Teleprompter
            verses={versesList.map(v => ({ text: v.text, chapter: v.chapter as any, verse: v.verse }))}
            initialIndex={0}
            initialSpeed={40}
            initialProgress={savedPosition?.progress ?? 0}
            initialChapter={savedPosition?.chapter}
            initialVerse={savedPosition?.ayah}
            initialOffset={savedPosition?.offset}
            initialMaxOffset={savedPosition?.maxOffset}
            onSavePosition={handleSavePosition}
            onExit={async () => { await navigate?.('Dashboard'); }}
            externalPlaying={externalPlaying}
            onManualToggle={handleManualToggle}
          />
        )}

        {/* Loading overlay */}
        {!ready && (
          <Animated.View style={[styles.loadingOverlay, { opacity: fadeAnim }]}>
            <ActivityIndicator size="large" color="#C9A84C" />
            <Animated.Text style={[styles.loadingArabic, { opacity: pulseAnim }]}>
              بِسۡمِ ٱللَّهِ
            </Animated.Text>
            <Text style={styles.loadingLabel}>Preparing your Quran…</Text>
          </Animated.View>
        )}
        {/* Voice controls UI (mic toggle + toast) */}
        <View style={{ position: 'absolute', right: 18, bottom: 132 }}>
          <TouchableOpacity
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: listening ? '#C9A84C' : 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' }}
            onPress={async () => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (next) {
                await startListening();
              } else {
                await stopListening();
              }
            }}
          >
            <Text style={{ color: listening ? '#1A1200' : '#E8D5A3', fontSize: 20 }}>{listening ? '🎙️' : '🎤'}</Text>
          </TouchableOpacity>
        </View>

        {/* Mic permission prompt modal (one-time per app session) */}
        {showMicPrompt && (
          <View style={styles.modalOverlay} pointerEvents="box-none">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Enable Microphone</Text>
              <Text style={{ color: '#9AA6AD', textAlign: 'center' }}>Allow the app to access your microphone so you can control auto-scroll with voice commands.</Text>
              <TouchableOpacity
                style={[styles.speedButton, { marginTop: 16 }]}
                onPress={async () => {
                  try {
                    if (typeof requestPermissions === 'function') {
                      const ok = await requestPermissions();
                      setShowMicPrompt(false);
                      if (!ok) {
                        setToast('Microphone permission denied');
                        setTimeout(() => setToast(null), 1800);
                      }
                    } else {
                      setShowMicPrompt(false);
                    }
                  } catch (e) {
                    setShowMicPrompt(false);
                  }
                }}
              >
                <Text style={styles.speedText}>Allow</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.speedButton, { marginTop: 8 }]}
                onPress={() => { setShowMicPrompt(false); }}
              >
                <Text style={[styles.speedText, { opacity: 0.8 }]}>Not now</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        {toast ? (
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: 210, alignItems: 'center' }}>
            <View style={{ backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}>
              <Text style={{ color: '#fff' }}>{toast}</Text>
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B07' },
  readerRoot: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D0B07',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  loadingArabic: {
    color: '#C9A84C',
    fontSize: 28,
    fontFamily: 'Amiri_400Regular',
    marginTop: 4,
  },
  loadingLabel: {
    color: '#7A6A46',
    fontSize: 13,
    letterSpacing: 0.4,
  },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageInner: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  chapter: { color: '#c7d0d8', fontSize: 14, marginBottom: 12 },
  ayah: { color: '#fff', fontSize: 28, textAlign: 'center', lineHeight: 40 },
  pageNumber: { color: '#7d8b92', marginTop: 18 }
  ,
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  modalCard: { width: 320, backgroundColor: '#0b0f12', padding: 18, borderRadius: 12, alignItems: 'center' },
  modalTitle: { color: '#fff', fontSize: 16, marginBottom: 12 },
  speedButton: { paddingVertical: 10, paddingHorizontal: 14, width: '100%', alignItems: 'center', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.03)', marginTop: 8 },
  speedText: { color: '#fff' },
  closeButton: { backgroundColor: 'rgba(255,255,255,0.02)' }
});
