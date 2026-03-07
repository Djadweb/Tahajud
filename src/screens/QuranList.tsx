import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  View,
  FlatList,
  TouchableOpacity,
  Text,
  StyleSheet,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import quran from '../data/quran-ar.json';
import { getLastPosition, initDB, LastPosition } from '../storage/progress';

type SurahMeta = {
  chapter: number;
  latinName: string;
  arabicName: string;
  revelation: 'Makki' | 'Madani';
};

const SURAH_META: SurahMeta[] = [
  { chapter: 1, latinName: 'Al-Fatihah', arabicName: 'الفاتحة', revelation: 'Makki' },
  { chapter: 2, latinName: 'Al-Baqarah', arabicName: 'البقرة', revelation: 'Madani' },
  { chapter: 3, latinName: 'Ali Imran', arabicName: 'آل عمران', revelation: 'Madani' },
  { chapter: 4, latinName: 'An-Nisa', arabicName: 'النساء', revelation: 'Madani' },
  { chapter: 5, latinName: 'Al-Ma’idah', arabicName: 'المائدة', revelation: 'Madani' },
  { chapter: 6, latinName: 'Al-An’am', arabicName: 'الأنعام', revelation: 'Makki' },
  { chapter: 7, latinName: 'Al-A’raf', arabicName: 'الأعراف', revelation: 'Makki' },
  { chapter: 8, latinName: 'Al-Anfal', arabicName: 'الأنفال', revelation: 'Madani' },
  { chapter: 9, latinName: 'At-Tawbah', arabicName: 'التوبة', revelation: 'Madani' },
  { chapter: 10, latinName: 'Yunus', arabicName: 'يونس', revelation: 'Makki' },
  { chapter: 11, latinName: 'Hud', arabicName: 'هود', revelation: 'Makki' },
  { chapter: 12, latinName: 'Yusuf', arabicName: 'يوسف', revelation: 'Makki' },
  { chapter: 13, latinName: 'Ar-Ra’d', arabicName: 'الرعد', revelation: 'Madani' },
  { chapter: 14, latinName: 'Ibrahim', arabicName: 'إبراهيم', revelation: 'Makki' },
  { chapter: 15, latinName: 'Al-Hijr', arabicName: 'الحجر', revelation: 'Makki' },
  { chapter: 16, latinName: 'An-Nahl', arabicName: 'النحل', revelation: 'Makki' },
  { chapter: 17, latinName: 'Al-Isra', arabicName: 'الإسراء', revelation: 'Makki' },
  { chapter: 18, latinName: 'Al-Kahf', arabicName: 'الكهف', revelation: 'Makki' },
  { chapter: 19, latinName: 'Maryam', arabicName: 'مريم', revelation: 'Makki' },
  { chapter: 20, latinName: 'Ta-Ha', arabicName: 'طه', revelation: 'Makki' },
  { chapter: 21, latinName: 'Al-Anbiya', arabicName: 'الأنبياء', revelation: 'Makki' },
  { chapter: 22, latinName: 'Al-Hajj', arabicName: 'الحج', revelation: 'Madani' },
  { chapter: 23, latinName: 'Al-Mu’minun', arabicName: 'المؤمنون', revelation: 'Makki' },
  { chapter: 24, latinName: 'An-Nur', arabicName: 'النور', revelation: 'Madani' },
  { chapter: 25, latinName: 'Al-Furqan', arabicName: 'الفرقان', revelation: 'Makki' },
  { chapter: 26, latinName: 'Ash-Shu’ara', arabicName: 'الشعراء', revelation: 'Makki' },
  { chapter: 27, latinName: 'An-Naml', arabicName: 'النمل', revelation: 'Makki' },
  { chapter: 28, latinName: 'Al-Qasas', arabicName: 'القصص', revelation: 'Makki' },
  { chapter: 29, latinName: 'Al-’Ankabut', arabicName: 'العنكبوت', revelation: 'Makki' },
  { chapter: 30, latinName: 'Ar-Rum', arabicName: 'الروم', revelation: 'Makki' },
  { chapter: 31, latinName: 'Luqman', arabicName: 'لقمان', revelation: 'Makki' },
  { chapter: 32, latinName: 'As-Sajdah', arabicName: 'السجدة', revelation: 'Makki' },
  { chapter: 33, latinName: 'Al-Ahzab', arabicName: 'الأحزاب', revelation: 'Madani' },
  { chapter: 34, latinName: 'Saba', arabicName: 'سبأ', revelation: 'Makki' },
  { chapter: 35, latinName: 'Fatir', arabicName: 'فاطر', revelation: 'Makki' },
  { chapter: 36, latinName: 'Ya-Sin', arabicName: 'يس', revelation: 'Makki' },
  { chapter: 37, latinName: 'As-Saffat', arabicName: 'الصافات', revelation: 'Makki' },
  { chapter: 38, latinName: 'Sad', arabicName: 'ص', revelation: 'Makki' },
  { chapter: 39, latinName: 'Az-Zumar', arabicName: 'الزمر', revelation: 'Makki' },
  { chapter: 40, latinName: 'Ghafir', arabicName: 'غافر', revelation: 'Makki' },
  { chapter: 41, latinName: 'Fussilat', arabicName: 'فصلت', revelation: 'Makki' },
  { chapter: 42, latinName: 'Ash-Shuraa', arabicName: 'الشورى', revelation: 'Makki' },
  { chapter: 43, latinName: 'Az-Zukhruf', arabicName: 'الزخرف', revelation: 'Makki' },
  { chapter: 44, latinName: 'Ad-Dukhan', arabicName: 'الدخان', revelation: 'Makki' },
  { chapter: 45, latinName: 'Al-Jathiyah', arabicName: 'الجاثية', revelation: 'Makki' },
  { chapter: 46, latinName: 'Al-Ahqaf', arabicName: 'الأحقاف', revelation: 'Makki' },
  { chapter: 47, latinName: 'Muhammad', arabicName: 'محمد', revelation: 'Madani' },
  { chapter: 48, latinName: 'Al-Fath', arabicName: 'الفتح', revelation: 'Madani' },
  { chapter: 49, latinName: 'Al-Hujurat', arabicName: 'الحجرات', revelation: 'Madani' },
  { chapter: 50, latinName: 'Qaf', arabicName: 'ق', revelation: 'Makki' },
  { chapter: 51, latinName: 'Adh-Dhariyat', arabicName: 'الذاريات', revelation: 'Makki' },
  { chapter: 52, latinName: 'At-Tur', arabicName: 'الطور', revelation: 'Makki' },
  { chapter: 53, latinName: 'An-Najm', arabicName: 'النجم', revelation: 'Makki' },
  { chapter: 54, latinName: 'Al-Qamar', arabicName: 'القمر', revelation: 'Makki' },
  { chapter: 55, latinName: 'Ar-Rahman', arabicName: 'الرحمن', revelation: 'Madani' },
  { chapter: 56, latinName: 'Al-Waqi’ah', arabicName: 'الواقعة', revelation: 'Makki' },
  { chapter: 57, latinName: 'Al-Hadid', arabicName: 'الحديد', revelation: 'Madani' },
  { chapter: 58, latinName: 'Al-Mujadilah', arabicName: 'المجادلة', revelation: 'Madani' },
  { chapter: 59, latinName: 'Al-Hashr', arabicName: 'الحشر', revelation: 'Madani' },
  { chapter: 60, latinName: 'Al-Mumtahanah', arabicName: 'الممتحنة', revelation: 'Madani' },
  { chapter: 61, latinName: 'As-Saff', arabicName: 'الصف', revelation: 'Madani' },
  { chapter: 62, latinName: 'Al-Jumu’ah', arabicName: 'الجمعة', revelation: 'Madani' },
  { chapter: 63, latinName: 'Al-Munafiqun', arabicName: 'المنافقون', revelation: 'Madani' },
  { chapter: 64, latinName: 'At-Taghabun', arabicName: 'التغابن', revelation: 'Madani' },
  { chapter: 65, latinName: 'At-Talaq', arabicName: 'الطلاق', revelation: 'Madani' },
  { chapter: 66, latinName: 'At-Tahrim', arabicName: 'التحريم', revelation: 'Madani' },
  { chapter: 67, latinName: 'Al-Mulk', arabicName: 'الملك', revelation: 'Makki' },
  { chapter: 68, latinName: 'Al-Qalam', arabicName: 'القلم', revelation: 'Makki' },
  { chapter: 69, latinName: 'Al-Haqqah', arabicName: 'الحاقة', revelation: 'Makki' },
  { chapter: 70, latinName: 'Al-Ma’arij', arabicName: 'المعارج', revelation: 'Makki' },
  { chapter: 71, latinName: 'Nuh', arabicName: 'نوح', revelation: 'Makki' },
  { chapter: 72, latinName: 'Al-Jinn', arabicName: 'الجن', revelation: 'Makki' },
  { chapter: 73, latinName: 'Al-Muzzammil', arabicName: 'المزمل', revelation: 'Makki' },
  { chapter: 74, latinName: 'Al-Muddaththir', arabicName: 'المدثر', revelation: 'Makki' },
  { chapter: 75, latinName: 'Al-Qiyamah', arabicName: 'القيامة', revelation: 'Makki' },
  { chapter: 76, latinName: 'Al-Insan', arabicName: 'الإنسان', revelation: 'Madani' },
  { chapter: 77, latinName: 'Al-Mursalat', arabicName: 'المرسلات', revelation: 'Makki' },
  { chapter: 78, latinName: 'An-Naba', arabicName: 'النبأ', revelation: 'Makki' },
  { chapter: 79, latinName: 'An-Nazi’at', arabicName: 'النازعات', revelation: 'Makki' },
  { chapter: 80, latinName: 'Abasa', arabicName: 'عبس', revelation: 'Makki' },
  { chapter: 81, latinName: 'At-Takwir', arabicName: 'التكوير', revelation: 'Makki' },
  { chapter: 82, latinName: 'Al-Infitar', arabicName: 'الإنفطار', revelation: 'Makki' },
  { chapter: 83, latinName: 'Al-Mutaffifin', arabicName: 'المطففين', revelation: 'Makki' },
  { chapter: 84, latinName: 'Al-Inshiqaq', arabicName: 'الإنشقاق', revelation: 'Makki' },
  { chapter: 85, latinName: 'Al-Buruj', arabicName: 'البروج', revelation: 'Makki' },
  { chapter: 86, latinName: 'At-Tariq', arabicName: 'الطارق', revelation: 'Makki' },
  { chapter: 87, latinName: 'Al-A’la', arabicName: 'الأعلى', revelation: 'Makki' },
  { chapter: 88, latinName: 'Al-Ghashiyah', arabicName: 'الغاشية', revelation: 'Makki' },
  { chapter: 89, latinName: 'Al-Fajr', arabicName: 'الفجر', revelation: 'Makki' },
  { chapter: 90, latinName: 'Al-Balad', arabicName: 'البلد', revelation: 'Makki' },
  { chapter: 91, latinName: 'Ash-Shams', arabicName: 'الشمس', revelation: 'Makki' },
  { chapter: 92, latinName: 'Al-Layl', arabicName: 'الليل', revelation: 'Makki' },
  { chapter: 93, latinName: 'Ad-Duhaa', arabicName: 'الضحى', revelation: 'Makki' },
  { chapter: 94, latinName: 'Ash-Sharh', arabicName: 'الشرح', revelation: 'Makki' },
  { chapter: 95, latinName: 'At-Tin', arabicName: 'التين', revelation: 'Makki' },
  { chapter: 96, latinName: 'Al-’Alaq', arabicName: 'العلق', revelation: 'Makki' },
  { chapter: 97, latinName: 'Al-Qadr', arabicName: 'القدر', revelation: 'Makki' },
  { chapter: 98, latinName: 'Al-Bayyinah', arabicName: 'البينة', revelation: 'Madani' },
  { chapter: 99, latinName: 'Az-Zalzalah', arabicName: 'الزلزلة', revelation: 'Madani' },
  { chapter: 100, latinName: 'Al-’Adiyat', arabicName: 'العاديات', revelation: 'Makki' },
  { chapter: 101, latinName: 'Al-Qari’ah', arabicName: 'القارعة', revelation: 'Makki' },
  { chapter: 102, latinName: 'At-Takathur', arabicName: 'التكاثر', revelation: 'Makki' },
  { chapter: 103, latinName: 'Al-’Asr', arabicName: 'العصر', revelation: 'Makki' },
  { chapter: 104, latinName: 'Al-Humazah', arabicName: 'الهمزة', revelation: 'Makki' },
  { chapter: 105, latinName: 'Al-Fil', arabicName: 'الفيل', revelation: 'Makki' },
  { chapter: 106, latinName: 'Quraysh', arabicName: 'قريش', revelation: 'Makki' },
  { chapter: 107, latinName: 'Al-Ma’un', arabicName: 'الماعون', revelation: 'Makki' },
  { chapter: 108, latinName: 'Al-Kawthar', arabicName: 'الكوثر', revelation: 'Makki' },
  { chapter: 109, latinName: 'Al-Kafirun', arabicName: 'الكافرون', revelation: 'Makki' },
  { chapter: 110, latinName: 'An-Nasr', arabicName: 'النصر', revelation: 'Madani' },
  { chapter: 111, latinName: 'Al-Masad', arabicName: 'المسد', revelation: 'Makki' },
  { chapter: 112, latinName: 'Al-Ikhlas', arabicName: 'الإخلاص', revelation: 'Makki' },
  { chapter: 113, latinName: 'Al-Falaq', arabicName: 'الفلق', revelation: 'Makki' },
  { chapter: 114, latinName: 'An-Nas', arabicName: 'الناس', revelation: 'Makki' },
];

export default function QuranList({ navigate }: { navigate?: (route: string, params?: any) => void }) {
  const [query, setQuery] = useState('');
  const [last, setLast] = useState<LastPosition | null>(null);
  const [loadingLast, setLoadingLast] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initDB();
        const position = await getLastPosition();
        if (mounted) setLast(position);
      } catch {}
      finally {
        if (mounted) setLoadingLast(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const surahs = useMemo(() => {
    const raw = (quran as any).quran || (Array.isArray(quran) ? quran : []);
    const verseCountMap: Record<number, number> = {};

    for (const verse of raw) {
      const chapter = Number(verse.chapter || verse.surah || 0) || 0;
      if (!chapter) continue;
      verseCountMap[chapter] = Math.max(verseCountMap[chapter] || 0, Number(verse.verse || verse.ayah || 0) || 0);
    }

    return SURAH_META.map((surah) => ({
      ...surah,
      verseCount: verseCountMap[surah.chapter] || 0,
    }));
  }, []);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return surahs;

    return surahs.filter((surah) => (
      String(surah.chapter).includes(trimmed)
      || surah.latinName.toLowerCase().includes(trimmed)
      || surah.arabicName.includes(query.trim())
      || surah.revelation.toLowerCase().includes(trimmed)
    ));
  }, [query, surahs]);

  return (
    <SafeAreaView style={styles.root}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.chapter)}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={(
          <View style={styles.header}>
            <Text style={styles.kicker}>Browse</Text>
            <Text style={styles.title}>The Quran</Text>
            <Text style={styles.subtitle}>Find a surah quickly and continue where you left off.</Text>

            <View style={styles.searchWrap}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search surah, number, or type"
                placeholderTextColor="rgba(232,213,163,0.34)"
                style={styles.searchInput}
              />
            </View>

            {loadingLast ? (
              <View style={styles.resumeCardLoading}>
                <ActivityIndicator color="#C9A84C" />
              </View>
            ) : last ? (
              <TouchableOpacity
                activeOpacity={0.86}
                style={styles.resumeCard}
                onPress={() => navigate?.('Reading', { chapter: last.chapter, ayah: last.ayah, from: 'quran-list-resume' })}
              >
                <View>
                  <Text style={styles.resumeLabel}>Continue reading</Text>
                  <Text style={styles.resumeTitle}>{SURAH_META[last.chapter - 1]?.latinName || `Surah ${last.chapter}`}</Text>
                  <Text style={styles.resumeMeta}>Ayah {last.ayah} · Page {last.page}</Text>
                </View>
                <View style={styles.resumeBadge}>
                  <Text style={styles.resumeBadgeText}>{Math.round((last.progress || 0) * 100)}%</Text>
                </View>
              </TouchableOpacity>
            ) : null}

            <View style={styles.summaryRow}>
              <View style={styles.summaryPill}><Text style={styles.summaryText}>114 Surahs</Text></View>
              <View style={styles.summaryPill}><Text style={styles.summaryText}>{filtered.length} Results</Text></View>
            </View>
          </View>
        )}
        renderItem={({ item }) => {
          const isCurrent = last?.chapter === item.chapter;
          return (
            <TouchableOpacity
              activeOpacity={0.86}
              style={[styles.card, isCurrent ? styles.cardActive : undefined]}
              onPress={() => navigate?.('Reading', { chapter: item.chapter, ayah: 1, from: 'quran-list' })}
            >
              <View style={styles.indexWrap}>
                <Text style={styles.indexText}>{item.chapter}</Text>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.latinName}>{item.latinName}</Text>
                    <Text style={styles.metaText}>{item.revelation} · {item.verseCount} Ayahs</Text>
                  </View>
                  <Text style={styles.arabicName}>{item.arabicName}</Text>
                </View>

                {isCurrent ? (
                  <View style={styles.currentRow}>
                    <Text style={styles.currentText}>Continue from Ayah {last?.ayah}</Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>No surah matched your search.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0B07' },
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 132 },

  header: { paddingTop: 12, paddingBottom: 18 },
  kicker: { color: 'rgba(201,168,76,0.72)', fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  title: { color: '#E8D5A3', fontSize: 34, fontWeight: '800', marginTop: 8 },
  subtitle: { color: 'rgba(232,213,163,0.62)', fontSize: 14, lineHeight: 22, marginTop: 8 },

  searchWrap: {
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.14)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 16,
  },
  searchInput: {
    color: '#E8D5A3',
    fontSize: 15,
    paddingVertical: 15,
  },

  resumeCardLoading: {
    marginTop: 16,
    minHeight: 88,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.12)',
  },
  resumeCard: {
    marginTop: 16,
    borderRadius: 22,
    padding: 18,
    backgroundColor: 'rgba(201,168,76,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resumeLabel: { color: 'rgba(201,168,76,0.72)', fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase' },
  resumeTitle: { color: '#E8D5A3', fontSize: 20, fontWeight: '700', marginTop: 6 },
  resumeMeta: { color: 'rgba(232,213,163,0.56)', marginTop: 4, fontSize: 13 },
  resumeBadge: {
    minWidth: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(13,11,7,0.56)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.16)',
  },
  resumeBadgeText: { color: '#C9A84C', fontSize: 15, fontWeight: '800' },

  summaryRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  summaryPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.1)',
  },
  summaryText: { color: 'rgba(232,213,163,0.72)', fontSize: 12, fontWeight: '600' },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.025)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.08)',
  },
  cardActive: {
    backgroundColor: 'rgba(201,168,76,0.08)',
    borderColor: 'rgba(201,168,76,0.22)',
  },
  indexWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(201,168,76,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.14)',
    marginRight: 14,
  },
  indexText: { color: '#C9A84C', fontSize: 18, fontWeight: '800' },
  cardBody: { flex: 1 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center' },
  latinName: { color: '#E8D5A3', fontSize: 18, fontWeight: '700' },
  metaText: { color: 'rgba(232,213,163,0.52)', fontSize: 13, marginTop: 4 },
  arabicName: {
    color: '#E8D5A3',
    fontSize: 24,
    marginLeft: 16,
    writingDirection: 'rtl',
  },
  currentRow: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(201,168,76,0.12)',
  },
  currentText: { color: '#C9A84C', fontSize: 12, fontWeight: '700' },
  emptyText: { color: 'rgba(232,213,163,0.6)', textAlign: 'center', marginTop: 48, fontSize: 15 },
});
