import React, { useEffect, useState } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Dimensions,
} from 'react-native';
import Svg, { Path, Circle, Rect, Ellipse, Defs, RadialGradient, Stop } from 'react-native-svg';
import CircularProgress from '../components/CircularProgress';
import { t } from '../i18n';
import { initDB, getLastPosition, LastPosition } from '../storage/progress';

const { width: SW } = Dimensions.get('window');

// ── Mosque silhouette ornament ───────────────────────────────────────────────
function MosqueOrnament({ size = 220 }: { size?: number }) {
  const h = size * (190 / 240);
  return (
    <Svg width={size} height={h} viewBox="0 0 240 190">
      <Defs>
        <RadialGradient id="mg" cx="50%" cy="70%" r="55%">
          <Stop offset="0%" stopColor="#C9A84C" stopOpacity="0.16" />
          <Stop offset="100%" stopColor="#C9A84C" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* glow wash */}
      <Ellipse cx="120" cy="140" rx="115" ry="65" fill="url(#mg)" />

      {/* ── left minaret ── */}
      <Rect x="18" y="52" width="20" height="130" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.45" />
      {/* left minaret balcony */}
      <Rect x="14" y="88" width="28" height="5" rx="1" fill="none" stroke="#C9A84C" strokeWidth="0.8" strokeOpacity="0.4" />
      {/* left minaret pointed cap */}
      <Path d="M18 52 L28 36 L38 52 Z" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.5" strokeLinejoin="round" />
      {/* left crescent */}
      <Path d="M25 41 A4 4 0 1 1 31 41 A2.5 2.5 0 0 0 25 41 Z" fill="#C9A84C" fillOpacity="0.45" />

      {/* ── right minaret ── */}
      <Rect x="202" y="52" width="20" height="130" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.45" />
      {/* right minaret balcony */}
      <Rect x="198" y="88" width="28" height="5" rx="1" fill="none" stroke="#C9A84C" strokeWidth="0.8" strokeOpacity="0.4" />
      {/* right minaret pointed cap */}
      <Path d="M202 52 L212 36 L222 52 Z" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.5" strokeLinejoin="round" />
      {/* right crescent */}
      <Path d="M209 41 A4 4 0 1 1 215 41 A2.5 2.5 0 0 0 209 41 Z" fill="#C9A84C" fillOpacity="0.45" />

      {/* ── main building base ── */}
      <Rect x="38" y="108" width="164" height="74" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.4" />

      {/* ── left flanking dome ── */}
      <Path d="M38 108 A32 36 0 0 1 102 108" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.45" />

      {/* ── right flanking dome ── */}
      <Path d="M138 108 A32 36 0 0 1 202 108" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.45" />

      {/* ── central main dome ── */}
      <Path d="M76 108 A44 52 0 0 1 164 108" fill="none" stroke="#C9A84C" strokeWidth="1.4" strokeOpacity="0.6" />
      {/* dome finial */}
      <Path d="M117 56 L120 48 L123 56" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.5" strokeLinejoin="round" />
      <Circle cx="120" cy="48" r="2.5" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.5" />

      {/* ── arched entrance door ── */}
      <Path d="M107 182 L107 152 A13 13 0 0 1 133 152 L133 182" fill="none" stroke="#C9A84C" strokeWidth="1" strokeOpacity="0.4" />

      {/* ── arched windows ── */}
      <Path d="M52 150 A9 11 0 0 1 70 150 L70 165 L52 165 Z" fill="none" stroke="#C9A84C" strokeWidth="0.8" strokeOpacity="0.3" />
      <Path d="M170 150 A9 11 0 0 1 188 150 L188 165 L170 165 Z" fill="none" stroke="#C9A84C" strokeWidth="0.8" strokeOpacity="0.3" />
    </Svg>
  );
}

// ── Moon icon ────────────────────────────────────────────────────────────────
function MoonIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="none" stroke="#C9A84C" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// ── Dashboard ────────────────────────────────────────────────────────────────
export default function Dashboard({ navigate }: { navigate?: (route: string, params?: any) => void }) {
  const [loading, setLoading] = useState(true);
  const [last, setLast] = useState<LastPosition>({ chapter: 1, surah: '—', ayah: 1, page: 1, progress: 0 });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initDB();
        const pos = await getLastPosition();
        if (mounted) setLast(pos);
      } catch {}
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const progress = last.progress ?? 0;
  const hasProgress = progress > 0;

  return (
    <SafeAreaView style={styles.root}>

      {/* ── top bar ── */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <MoonIcon />
          <Text style={styles.appName}>Tahajjud</Text>
        </View>
      </View>

      {/* ── hero ── */}
      <View style={styles.hero}>
        <View style={styles.ornamentWrap}>
          <MosqueOrnament size={SW * 0.72} />
        </View>
        <Text style={styles.arabicGreeting}>السَّلَامُ عَلَيْكُم</Text>
        <Text style={styles.heroSub}>Ready for your night prayer?</Text>
      </View>

      {/* ── progress + card ── */}
      <View style={styles.card}>
        {/* progress ring */}
        <View style={styles.cardLeft}>
          <CircularProgress
            size={86}
            strokeWidth={6}
            progress={progress}
            color="#C9A84C"
            bgColor="rgba(201,168,76,0.12)"
          />
        </View>

        {/* info */}
        <View style={styles.cardInfo}>
          <Text style={styles.cardLabel}>Last position</Text>
          {loading
            ? <ActivityIndicator color="#C9A84C" style={{ marginTop: 6 }} />
            : <>
                <Text style={styles.cardSurah}>{last.surah}</Text>
                <Text style={styles.cardMeta}>Ayah {last.ayah} · Page {last.page}</Text>
              </>
          }
        </View>
      </View>

      {/* ── CTA button ── */}
      <TouchableOpacity
        style={styles.ctaBtn}
        activeOpacity={0.82}
        onPress={() => navigate?.('Reading', { from: 'dashboard' })}
      >
        {/* faux gradient: two nested views */}
        <View style={styles.ctaBtnInner}>
          <Text style={styles.ctaText}>{hasProgress ? '▶  Resume Reading' : '▶  Start Reading'}</Text>
        </View>
      </TouchableOpacity>

      {/* ── divider quote ── */}
      <View style={styles.quoteRow}>
        <View style={styles.quoteLine} />
        <Text style={styles.quoteText}>وَمِنَ الَّيْلِ فَتَهَجَّدْ بِهِ نَافِلَةً لَّكَ</Text>
        <View style={styles.quoteLine} />
      </View>
      <Text style={styles.quoteTranslation}>From the night, perform Tahajjud as a voluntary prayer; perhaps your Lord will raise you to a praised station. — Al-Isra 17:79</Text>

    </SafeAreaView>
  );
}

// ── Colours ──────────────────────────────────────────────────────────────────
const BG       = '#0D0B07';
const GOLD     = '#C9A84C';
const GOLD_DIM = 'rgba(201,168,76,0.15)';
const BORDER   = 'rgba(201,168,76,0.2)';
const TEXT     = '#E8D5A3';
const MUTED    = '#7A6A46';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // top bar
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingTop: 6, paddingBottom: 2,
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  appName: { color: GOLD, fontSize: 16, fontWeight: '700', letterSpacing: 1.5 },

  // hero
  hero: { alignItems: 'center', marginTop: 4, marginBottom: 6 },
  ornamentWrap: { position: 'absolute', top: -14, alignSelf: 'center', opacity: 0.85 },
  arabicGreeting: {
    color: TEXT, fontSize: 32, fontFamily: 'Amiri_700Bold',
    textAlign: 'center', marginTop: SW * 0.18, writingDirection: 'rtl',
  },
  heroSub: { color: MUTED, fontSize: 14, marginTop: 6, letterSpacing: 0.3 },

  // card
  card: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 20, marginTop: 28,
    backgroundColor: 'rgba(201,168,76,0.06)',
    borderWidth: 1, borderColor: BORDER,
    borderRadius: 18, padding: 18,
  },
  cardLeft: { marginRight: 20 },
  cardInfo: { flex: 1 },
  cardLabel: { color: MUTED, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  cardSurah: { color: TEXT, fontSize: 18, fontWeight: '700', marginTop: 4 },
  cardMeta: { color: MUTED, fontSize: 13, marginTop: 2 },

  // CTA button
  ctaBtn: {
    marginHorizontal: 20, marginTop: 22,
    borderRadius: 16,
    shadowColor: GOLD, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 8,
  },
  ctaBtnInner: {
    backgroundColor: GOLD, borderRadius: 16,
    paddingVertical: 16, alignItems: 'center',
  },
  ctaText: { color: '#1A1200', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },

  // divider quote
  quoteRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 28, marginTop: 32,
  },
  quoteLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: BORDER },
  quoteText: {
    color: GOLD, fontSize: 17, fontFamily: 'Amiri_400Regular',
    marginHorizontal: 12, writingDirection: 'rtl',
  },
  quoteTranslation: {
    color: MUTED, fontSize: 11, textAlign: 'center',
    marginTop: 6, marginHorizontal: 28, letterSpacing: 0.2,
  },

});
