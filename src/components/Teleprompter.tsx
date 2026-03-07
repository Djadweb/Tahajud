import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  LayoutChangeEvent, PanResponder, Animated, Easing, AppState,
} from 'react-native';

const ESTIMATED_SURAH_HEADER_HEIGHT = 90;
const ESTIMATED_BISMILLAH_HEIGHT = 74;
const ESTIMATED_VERSE_HEIGHT = 128;

// ─── Surah names in Arabic ───────────────────────────────────────────────────
const SURAH_NAMES: Record<number, string> = {
  1:'الفَاتِحَة',2:'البَقَرَة',3:'آل عِمرَان',4:'النِّسَاء',5:'المَائِدَة',
  6:'الأَنعَام',7:'الأَعرَاف',8:'الأَنفَال',9:'التَّوبَة',10:'يُونُس',
  11:'هُود',12:'يُوسُف',13:'الرَّعد',14:'إِبرَاهِيم',15:'الحِجر',
  16:'النَّحل',17:'الإِسرَاء',18:'الكَهف',19:'مَريَم',20:'طه',
  21:'الأَنبِيَاء',22:'الحَج',23:'المُؤمِنُون',24:'النُّور',25:'الفُرقَان',
  26:'الشُّعَرَاء',27:'النَّمل',28:'القَصَص',29:'العَنكَبُوت',30:'الرُّوم',
  31:'لُقمَان',32:'السَّجدَة',33:'الأَحزَاب',34:'سَبَأ',35:'فَاطِر',
  36:'يس',37:'الصَّافَّات',38:'ص',39:'الزُّمَر',40:'غَافِر',
  41:'فُصِّلَت',42:'الشُّورَى',43:'الزُّخرُف',44:'الدُّخَان',45:'الجَاثِيَة',
  46:'الأَحقَاف',47:'مُحَمَّد',48:'الفَتح',49:'الحُجُرَات',50:'ق',
  51:'الذَّارِيَات',52:'الطُّور',53:'النَّجم',54:'القَمَر',55:'الرَّحمَٰن',
  56:'الوَاقِعَة',57:'الحَدِيد',58:'المُجَادَلَة',59:'الحَشر',60:'المُمتَحَنَة',
  61:'الصَّف',62:'الجُمُعَة',63:'المُنَافِقُون',64:'التَّغَابُن',65:'الطَّلَاق',
  66:'التَّحرِيم',67:'المُلك',68:'القَلَم',69:'الحَاقَّة',70:'المَعَارِج',
  71:'نُوح',72:'الجِن',73:'المُزَّمِّل',74:'المُدَّثِّر',75:'القِيَامَة',
  76:'الإِنسَان',77:'المُرسَلَات',78:'النَّبَأ',79:'النَّازِعَات',80:'عَبَس',
  81:'التَّكوِير',82:'الانفِطَار',83:'المُطَفِّفِين',84:'الانشِقَاق',85:'البُرُوج',
  86:'الطَّارِق',87:'الأَعلَى',88:'الغَاشِيَة',89:'الفَجر',90:'البَلَد',
  91:'الشَّمس',92:'اللَّيل',93:'الضُّحَى',94:'الشَّرح',95:'التِّين',
  96:'العَلَق',97:'القَدر',98:'البَيِّنَة',99:'الزَّلزَلَة',100:'العَادِيَات',
  101:'القَارِعَة',102:'التَّكَاثُر',103:'العَصر',104:'الهُمَزَة',105:'الفِيل',
  106:'قُرَيش',107:'المَاعُون',108:'الكَوثَر',109:'الكَافِرُون',110:'النَّصر',
  111:'المَسَد',112:'الإِخلَاص',113:'الفَلَق',114:'النَّاس',
};

const BISMILLAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

// ─── Types ──────────────────────────────────────────────────────────────────
type RawVerse = { chapter?: string; verse?: number; text: string };

type ListItem =
  | { type: 'surah_header'; chapter: number }
  | { type: 'bismillah';    chapter: number }
  | { type: 'verse';        chapter: number; verse: number; text: string };

// ─── Component ──────────────────────────────────────────────────────────────
export default function Teleprompter({
  verses,
  initialIndex = 0,
  initialSpeed = 40,
  initialProgress = 0,
  initialChapter, // optional resume by chapter+verse
  initialVerse,
  initialOffset,
  initialMaxOffset,
  onExit,
  onSavePosition,
  externalPlaying,
  onManualToggle,
}: {
  verses: RawVerse[];
  initialIndex?: number;
  initialSpeed?: number;
  initialProgress?: number;
  initialChapter?: number;
  initialVerse?: number;
  initialOffset?: number;
  initialMaxOffset?: number;
  onExit?: () => void;
  onSavePosition?: (info: { chapter: number; verse: number; surahName: string; progress: number; offset: number; maxOffset: number }) => Promise<void> | void;
  externalPlaying?: boolean | undefined;
  onManualToggle?: (playing: boolean) => void;
}) {
  const flatRef  = useRef<FlatList<any> | null>(null);
  const offsetRef = useRef(0);
  const lastRef   = useRef<number | null>(null);
  const rafRef    = useRef<number | null>(null);
  const resumeRetryRef = useRef<number | null>(null);
  const pendingResumeIndexRef = useRef<number | null>(null);
  const exactResumeDoneRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false); // start paused; user taps Play
  const [speed,     setSpeed]     = useState(initialSpeed);
  const [containerH, setContainerH] = useState(0);
  const [contentH,  setContentH]  = useState(0);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef<number | null>(null);
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  // Allow external control (e.g. voice commands) to override playing state
  useEffect(() => {
    if (typeof externalPlaying === 'boolean') {
      setIsPlaying(externalPlaying);
    }
  }, [externalPlaying]);

  // ── Position tracking ───────────────────────────────────────────────────
  // Holds the last verse that scrolled into view
  const currentVerseRef = useRef<{ chapter: number; verse: number } | null>(null);
  // Keep onSavePosition stable in callbacks without stale closure
  const onSavePositionRef = useRef(onSavePosition);
  useEffect(() => { onSavePositionRef.current = onSavePosition; }, [onSavePosition]);

  const verseOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    verses.forEach((v, index) => {
      const chapter = Number((v as any).chapter ?? 0);
      const verse = Number(v.verse ?? 0);
      map.set(`${chapter}:${verse}`, index);
    });
    return map;
  }, [verses]);

  // helper: strip Arabic diacritics/marks and normalize Alef variants for robust matching
  const normalizeArabic = (s: string) => {
    if (!s) return '';
    return s
      .replace(/\u0640/g, '') // tatweel ـ
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DF-\u06E8\u06EA-\u06EF]/g, '') // diacritics & Quranic marks
      // Normalize all Alef variants → plain Alef ا
      .replace(/[\u0622\u0623\u0624\u0625\u0671-\u0673]/g, '\u0627')
      // Keep only Arabic base letters
      .replace(/[^\u0621-\u063A\u0641-\u064A]/g, '')
      .trim();
  };

  const NORM_BISMILLAH = normalizeArabic(BISMILLAH);
  const lastAutoStartRef = useRef<string | null>(null);

  function savePosition(): Promise<void> {
    if (!onSavePositionRef.current) {
      return Promise.resolve();
    }
    const max = maxOffsetRef.current;
    const cv = currentVerseRef.current;
    if (!cv) {
      return Promise.resolve();
    }
    const verseIndex = verseOrderMap.get(`${cv.chapter}:${cv.verse}`) ?? 0;
    const progress = verses.length > 1 ? Math.min(1, Math.max(0, verseIndex / (verses.length - 1))) : 0;
    const payload = {
      chapter: cv.chapter,
      verse: cv.verse,
      surahName: SURAH_NAMES[cv.chapter] ?? String(cv.chapter),
      progress,
      offset: offsetRef.current,
      maxOffset: max,
    };
    // save position payload
    try {
      const res = onSavePositionRef.current(payload);
      return Promise.resolve(res as Promise<void> | void);
    } catch (err) {
      console.warn('savePosition failed:', err);
      return Promise.resolve();
    }
  }

  // Viewability config: consider item visible when 40% enters the viewport
  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 40 });
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    const firstVerse = viewableItems.find((it: any) => it.item?.type === 'verse');
    if (firstVerse) {
      currentVerseRef.current = { chapter: firstVerse.item.chapter, verse: firstVerse.item.verse };
      // viewable items changed

      try {
        const text = String(firstVerse.item.text || '');
        const norm = normalizeArabic(text || '');
        const key = `${firstVerse.item.chapter}:${firstVerse.item.verse}`;
        // If the visible verse contains the Bismillah phrase, auto-start scrolling once
        if (norm && norm.indexOf(NORM_BISMILLAH) !== -1) {
          if (lastAutoStartRef.current !== key) {
            lastAutoStartRef.current = key;
            setIsPlaying(true);
          }
        } else {
          // clear lastAutoStart when moving away
          if (lastAutoStartRef.current === key) lastAutoStartRef.current = null;
        }
      } catch (e) {}
    }
  });

  // Save when app goes to background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') savePosition();
    });
    return () => sub.remove();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verseOrderMap, verses.length]);

  // Periodic auto-save every 15 s while playing
  useEffect(() => {
    const id = setInterval(() => {
      if (isPlayingRef.current) savePosition();
    }, 15_000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Seed currentVerseRef with the first verse as soon as items are built,
  // so savePosition() always has a valid reference even before any scroll.
  const items = useMemo(() => {
    const result: ListItem[] = [];
    let lastChapter = -1;

    // helper: strip Arabic diacritics/marks and normalize Alef variants for robust matching
    const normalizeArabic = (s: string) => {
      if (!s) return '';
      return s
        .replace(/\u0640/g, '') // tatweel ـ
        .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DF-\u06E8\u06EA-\u06EF]/g, '') // diacritics & Quranic marks
        // Normalize all Alef variants → plain Alef ا
        .replace(/[\u0622\u0623\u0624\u0625\u0671-\u0673]/g, '\u0627')
        // Keep only Arabic base letters
        .replace(/[^\u0621-\u063A\u0641-\u064A]/g, '')
        .trim();
    };
    const normBismillah = normalizeArabic(BISMILLAH);

    for (const v of verses) {
      const chapter = Number((v as any).chapter ?? 0);
      const verse   = Number(v.verse ?? 0);
      const text    = v.text ?? '';

      if (chapter !== lastChapter) {
        lastChapter = chapter;
        result.push({ type: 'surah_header', chapter });
        if (chapter !== 9) {
          result.push({ type: 'bismillah', chapter });
        }
      }

      // Avoid duplicate Bismillah: some sources include Bismillah as a verse text
      // right after the surah header. Normalize and compare to the canonical
      // BISMILLAH to robustly detect variants with different diacritics.
      const normText = normalizeArabic(text || '');
      if (normText && (normText === normBismillah || normText.indexOf(normBismillah) !== -1)) {
        // skip this verse because we already inserted an explicit bismillah row
        continue;
      }

      result.push({ type: 'verse', chapter, verse, text });
    }

    return result;
  }, [verses]);

  // Seed currentVerseRef with the first verse once items are available
  useEffect(() => {
    if (!currentVerseRef.current) {
      const first = items.find((it): it is Extract<ListItem, { type: 'verse' }> => it.type === 'verse');
      if (first) currentVerseRef.current = { chapter: first.chapter, verse: first.verse };
    }
  }, [items]);

  const resumeItemIndex = useMemo(() => {
    if (typeof initialChapter === 'number' && typeof initialVerse === 'number') {
      return items.findIndex(
        (item) => item.type === 'verse' && item.chapter === initialChapter && item.verse === initialVerse,
      );
    }

    if (initialIndex > 0 && initialIndex < items.length) {
      return initialIndex;
    }

    return -1;
  }, [initialChapter, initialVerse, initialIndex, items]);

  const estimatedLayouts = useMemo(() => {
    let offset = 0;
    return items.map((item, index) => {
      const length = item.type === 'surah_header'
        ? ESTIMATED_SURAH_HEADER_HEIGHT
        : item.type === 'bismillah'
          ? ESTIMATED_BISMILLAH_HEIGHT
          : ESTIMATED_VERSE_HEIGHT;
      const layout = { index, length, offset };
      offset += length;
      return layout;
    });
  }, [items]);

  function correctToResumeItem(y: number) {
    if (resumeItemIndex <= 0 || exactResumeDoneRef.current) return;
    exactResumeDoneRef.current = true;
    offsetRef.current = Math.max(0, y);
    flatRef.current?.scrollToOffset({ offset: Math.max(0, y), animated: false });
  }

  // actual content height measured by FlatList
  const maxOffset = Math.max(0, contentH - containerH);
  const maxOffsetRef = useRef(maxOffset);
  useEffect(() => { maxOffsetRef.current = maxOffset; }, [maxOffset]);

  function scrollToResumeIndex(index: number, animated = false) {
    if (index < 0) return;
    pendingResumeIndexRef.current = index;
    flatRef.current?.scrollToIndex({ index, animated, viewPosition: 0 });
  }

  // Resume: once maxOffset is measured (content laid out), jump to the saved scroll position
  const resumedRef = useRef(false);
  useEffect(() => {
    if (resumedRef.current) return;

    if (resumeItemIndex > 0) {
      resumedRef.current = true;
      currentVerseRef.current = { chapter: initialChapter!, verse: initialVerse! };
      requestAnimationFrame(() => scrollToResumeIndex(resumeItemIndex, false));
      return;
    }

    if (maxOffset > 0) {
      let target = 0;
      let hasTarget = false;

      if ((initialOffset ?? 0) > 0) {
        if ((initialMaxOffset ?? 0) > 0) {
          target = Math.min(maxOffset, ((initialOffset ?? 0) / Math.max(1, initialMaxOffset ?? 1)) * maxOffset);
        } else {
          target = Math.min(maxOffset, initialOffset ?? 0);
        }
        hasTarget = target > 0;
      }

      if (typeof initialChapter === 'number' && typeof initialVerse === 'number') {
        const vi = verses.findIndex(v => Number((v as any).chapter) === Number(initialChapter) && Number((v as any).verse) === Number(initialVerse));
        if (!hasTarget && vi >= 0 && verses.length > 0) {
          const frac = Math.min(1, Math.max(0, vi / Math.max(1, verses.length - 1)));
          target = Math.min(maxOffset, frac * maxOffset);
          hasTarget = target > 0;
        }
      }
      if (!hasTarget && initialProgress > 0) {
        target = Math.min(maxOffset, Math.min(1, Math.max(0, initialProgress)) * maxOffset);
        hasTarget = target > 0;
      }

      if (hasTarget) {
        resumedRef.current = true;
        offsetRef.current = target;
        flatRef.current?.scrollToOffset({ offset: target, animated: false });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxOffset, initialChapter, initialVerse, initialOffset, initialMaxOffset, initialProgress, resumeItemIndex, verses]);

  useEffect(() => {
    return () => {
      if (resumeRetryRef.current != null) {
        clearTimeout(resumeRetryRef.current);
        resumeRetryRef.current = null;
      }
    };
  }, []);

  // ── Auto-scroll RAF loop ────────────────────────────────────────────────
  useEffect(() => {
    function step(now: number) {
      if (!isPlaying) { lastRef.current = now; rafRef.current = requestAnimationFrame(step); return; }
      if (lastRef.current == null) lastRef.current = now;
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;
      offsetRef.current = Math.min(maxOffset, offsetRef.current + speed * dt);
      flatRef.current?.scrollToOffset({ offset: offsetRef.current, animated: false });
      if (offsetRef.current < maxOffset) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsPlaying(false);
      }
    }
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current); rafRef.current = null; };
  }, [isPlaying, speed, maxOffset]);

  useEffect(() => () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current); }, []);

  function onLayout(e: LayoutChangeEvent) { setContainerH(e.nativeEvent.layout.height); }

  const onContentSizeChange = (_: number, h: number) => { setContentH(h); };

  // ── PanResponder: tap = toggle play/pause, drag = manual scroll ──────────
  const dragStartOffset = useRef(0);
  const dragStartTime   = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: () => {
        dragStartOffset.current = offsetRef.current;
        dragStartTime.current   = Date.now();
        // show controls when user starts interacting
        showControls();
      },
      onPanResponderMove: (_, gesture) => {
        // dragging — pause auto-scroll and move list manually
        setIsPlaying(false);
        const next = Math.max(0, Math.min(maxOffsetRef.current, dragStartOffset.current - gesture.dy));
        offsetRef.current = next;
        flatRef.current?.scrollToOffset({ offset: next, animated: false });
      },
      onPanResponderRelease: (_, gesture) => {
        const elapsed = Date.now() - dragStartTime.current;
        const moved   = Math.abs(gesture.dy);
        if (moved < 8 && elapsed < 300) {
          // short tap — toggle play/pause
          setIsPlaying(p => {
            const next = !p;
            // show controls when toggling
            showControls();
            if (next) scheduleHideControls();
            if (!next) savePosition(); // save when pausing via tap
            try { onManualToggle?.(next); } catch {}
            return next;
          });
        } else {
          // finished drag — save position
          savePosition();
        }
      },
    })
  ).current;

  function scheduleHideControls() {
    // clear existing
    if (hideTimer.current != null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    // schedule: after delay check latest playing state and fade only if still playing
    hideTimer.current = setTimeout(() => {
      if (!isPlayingRef.current) { hideTimer.current = null; return; }
      Animated.timing(controlsOpacity, {
        toValue: 0.14,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      hideTimer.current = null;
    }, 4000) as unknown as number;
  }

  function showControls() {
    // clear scheduled hide
    if (hideTimer.current != null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 150,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      // schedule hide again if playing
      scheduleHideControls();
    });
  }

  // Keep controls visible when paused; hide after 4s only while auto-scroll is playing
  useEffect(() => {
    if (isPlaying) {
      scheduleHideControls();
    } else {
      // cancel any pending hide and ensure controls are visible while paused
      if (hideTimer.current != null) { clearTimeout(hideTimer.current); hideTimer.current = null; }
      Animated.timing(controlsOpacity, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    }
    // cleanup when unmounting
    return () => {
      if (hideTimer.current != null) { clearTimeout(hideTimer.current); hideTimer.current = null; }
    };
  }, [isPlaying]);

  // ── Render helpers ─────────────────────────────────────────────────────
  function toEasternNumerals(n: number): string {
    return String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
  }

  function renderItem({ item, index }: { item: ListItem; index: number }) {
    if (item.type === 'surah_header') {
      return (
        <View style={styles.surahHeader}>
          <View style={styles.surahBorderOuter}>
            <View style={styles.surahBorderInner}>
              <Text style={styles.surahText}>سُورَةُ {SURAH_NAMES[item.chapter] ?? item.chapter}</Text>
            </View>
          </View>
        </View>
      );
    }

    if (item.type === 'bismillah') {
      return (
        <View style={styles.bismillahRow}>
          <Text style={styles.bismillahText}>{BISMILLAH}</Text>
        </View>
      );
    }

    // verse
    return (
      <View
        style={styles.verseRow}
        onLayout={index === resumeItemIndex ? (e) => correctToResumeItem(e.nativeEvent.layout.y) : undefined}
      >
        <Text style={styles.verseText} allowFontScaling numberOfLines={undefined}>
          {item.text}
          {'  '}
          <Text style={styles.verseNum}>{'\u06DD'}{toEasternNumerals(item.verse)}</Text>
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container} onLayout={onLayout}>
      <FlatList
        ref={r => { flatRef.current = r; }}
        data={items}
        renderItem={renderItem}
        keyExtractor={(_, i) => String(i)}
        getItemLayout={(_, index) => estimatedLayouts[index] ?? { index, length: ESTIMATED_VERSE_HEIGHT, offset: ESTIMATED_VERSE_HEIGHT * index }}
        initialScrollIndex={resumeItemIndex > 0 ? resumeItemIndex : undefined}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={9}
        showsVerticalScrollIndicator={false}
        onScroll={ev => { offsetRef.current = ev.nativeEvent.contentOffset.y; }}
        onContentSizeChange={onContentSizeChange}
        onScrollToIndexFailed={(info) => {
          const estimated = estimatedLayouts[info.index];
          const estimatedOffset = Math.max(0, estimated?.offset ?? (info.averageItemLength || ESTIMATED_VERSE_HEIGHT) * info.index);
          flatRef.current?.scrollToOffset({ offset: estimatedOffset, animated: false });
          if (resumeRetryRef.current != null) clearTimeout(resumeRetryRef.current);
          resumeRetryRef.current = setTimeout(() => {
            scrollToResumeIndex(pendingResumeIndexRef.current ?? info.index, false);
          }, 120) as unknown as number;
        }}
        scrollEventThrottle={16}
        scrollEnabled={false}
        viewabilityConfig={viewabilityConfig.current}
        onViewableItemsChanged={onViewableItemsChanged.current}
        contentContainerStyle={styles.listContent}
      />

      {/* Gesture overlay: tap = play/pause, drag = manual scroll */}
      <View
        style={[StyleSheet.absoluteFill, { bottom: 110 }]}
        {...panResponder.panHandlers}
      />

      {/* Back button — top left */}
      <Animated.View style={[styles.backBtn, { opacity: controlsOpacity }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.backBtnInner}
          onPress={async () => { await savePosition(); onExit?.(); }}
        >
          <Text style={styles.backBtnText}>{'‹'}</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Controls */}
      <Animated.View style={[styles.controls, { opacity: controlsOpacity }]} pointerEvents="box-none">
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.ctrlBtn}
            onPress={() => {
              const next = !isPlaying;
              setIsPlaying(next);
              showControls();
              if (next) scheduleHideControls();
              if (!next) savePosition(); // save when pausing via button
            }}>
            <Text style={styles.ctrlText}>{isPlaying ? '▮▮ Pause' : '▶ Play'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.ctrlBtn}
            onPress={() => { setSpeed(s => Math.max(10, s - 10)); showControls(); }}>
            <Text style={styles.ctrlText}>−</Text>
          </TouchableOpacity>

          <Text style={styles.speedLabel}>{Math.round(speed)} px/s</Text>

          <TouchableOpacity style={styles.ctrlBtn}
            onPress={() => { setSpeed(s => Math.min(400, s + 10)); showControls(); }}>
            <Text style={styles.ctrlText}>+</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.ctrlBtn, styles.exitBtn]}
            onPress={async () => { await savePosition(); showControls(); onExit?.(); }}>
            <Text style={styles.ctrlText}>Done</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

// ─── Colours ────────────────────────────────────────────────────────────────
const BG         = '#0D0B07';   // near-black warm
const TEXT_VERSE = '#E8D5A3';   // warm cream
const TEXT_GOLD  = '#C9A84C';   // gold accent
const BORDER     = '#5C4720';   // dark gold border
const CTRL_BG    = 'rgba(10,8,4,0.88)';

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: BG },
  listContent: { paddingHorizontal: 24, paddingBottom: 110, paddingTop: 16 },

  // Surah header
  surahHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 12,
  },
  surahBorderOuter: {
    borderWidth: 2,
    borderColor: BORDER,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    width: '100%',
  },
  surahBorderInner: {
    borderWidth: 1,
    borderColor: TEXT_GOLD,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
  },
  surahText: {
    color: TEXT_GOLD,
    fontSize: 28,
    fontWeight: '600',
    fontFamily: 'Amiri_700Bold',
    textAlign: 'center',
    writingDirection: 'rtl',
    letterSpacing: 0,
  },

  // Bismillah
  bismillahRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginBottom: 8,
  },
  bismillahText: {
    color: '#B8A070',
    fontSize: 30,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'center',
    writingDirection: 'rtl',
  },

  // Verse
  verseRow: {
    paddingVertical: 22,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(92,71,32,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verseText: {
    color: TEXT_VERSE,
    fontSize: 36,
    lineHeight: 72,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  verseNum: {
    color: TEXT_GOLD,
    fontSize: 24,
    fontFamily: 'Amiri_400Regular',
  },

  // Controls
  controls: {
    position: 'absolute',
    bottom: 18,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    backgroundColor: CTRL_BG,
    padding: 8,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  ctrlBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 4,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 8,
  },
  ctrlText:   { color: '#E8D5A3', fontSize: 13, fontWeight: '500' },
  speedLabel: { color: '#C9A84C', marginHorizontal: 6, minWidth: 58, textAlign: 'center', fontSize: 12 },
  exitBtn:    { backgroundColor: 'rgba(180,50,30,0.85)' },

  // Back button
  backBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
  },
  backBtnInner: {
    backgroundColor: CTRL_BG,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { color: TEXT_VERSE, fontSize: 22, lineHeight: 28, fontWeight: '300' },
});
