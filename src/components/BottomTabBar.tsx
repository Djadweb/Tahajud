import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path } from 'react-native-svg';

function HomeIcon({ active }: { active: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z" fill="none" stroke={active ? '#C9A84C' : '#666'} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M9 21V12h6v9" fill="none" stroke={active ? '#C9A84C' : '#666'} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

function BookIcon({ active }: { active: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" fill="none" stroke={active ? '#C9A84C' : '#666'} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15z" fill="none" stroke={active ? '#C9A84C' : '#666'} strokeWidth={1.8} />
    </Svg>
  );
}

export default function BottomTabBar({ active, setActive }: { active: 'Dashboard' | 'Quran'; setActive: (s: 'Dashboard' | 'Quran') => void }) {
  return (
    <BlurView intensity={70} tint="dark" style={styles.tabBarBlur}>
      <View style={styles.tabBarInner}>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActive('Dashboard')}>
          <HomeIcon active={active === 'Dashboard'} />
          <Text style={[styles.tabLabel, active === 'Dashboard' ? styles.tabLabelActive : undefined]}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActive('Quran')}>
          <BookIcon active={active === 'Quran'} />
          <Text style={[styles.tabLabel, active === 'Quran' ? styles.tabLabelActive : undefined]}>Quran</Text>
        </TouchableOpacity>
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  tabBarBlur: {
    position: 'absolute',
    bottom: 28,
    left: 28,
    right: 28,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  tabBarInner: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 4 },
  tabLabel: { color: '#666', fontSize: 11 },
  tabLabelActive: { color: '#C9A84C', fontWeight: '600' },
});
