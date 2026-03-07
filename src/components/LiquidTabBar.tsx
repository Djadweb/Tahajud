import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path, G } from 'react-native-svg';

type TabItem = {
  key: string;
  label: string;
  onPress: () => void;
  active?: boolean;
};

export default function LiquidTabBar({ items }: { items: TabItem[] }) {
  return (
    <View pointerEvents={Platform.OS === 'ios' ? 'auto' : 'box-none'} style={styles.container}>
      <BlurView intensity={80} tint="dark" style={styles.blur}>
        <View style={styles.inner} pointerEvents="box-none">
          {items.map(item => (
            <TouchableOpacity key={item.key} style={styles.tab} onPress={item.onPress}>
              <View style={styles.iconWrap}>
                {item.key === 'home' && (
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <Path d="M3 10.5L12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z" fill={item.active ? '#fff' : '#c7d0d8'} />
                  </Svg>
                )}
                {item.key === 'quran' && (
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <Path d="M4 4h12v14H4z" fill="none" stroke={item.active ? '#fff' : '#c7d0d8'} strokeWidth={1.4} />
                    <Path d="M6 6h8" stroke={item.active ? '#fff' : '#c7d0d8'} strokeWidth={1.4} />
                  </Svg>
                )}
                {item.key === 'settings' && (
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <G fill={item.active ? '#fff' : '#c7d0d8'}>
                      <Path d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7z" />
                      <Path d="M19.4 13.6a7.3 7.3 0 0 0 0-3.2l2.1-1.6-2-3.5-2.5.9a7.5 7.5 0 0 0-2.7-1.5L14 1h-4l-.3 4.7a7.5 7.5 0 0 0-2.7 1.5L4.5 6.7 2.5 10.2l2.1 1.6a7.3 7.3 0 0 0 0 3.2L2.5 16.6l2 3.5 2.5-.9c.9.7 1.9 1.2 2.7 1.5L10 23h4l.3-4.7c.9-.3 1.8-.8 2.7-1.5l2.5.9 2-3.5-2.1-1.6z" />
                    </G>
                  </Svg>
                )}
              </View>
              <Text style={[styles.label, item.active ? styles.labelActive : undefined]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 20, right: 20, bottom: 24 },
  blur: { borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 },
  inner: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', backgroundColor: 'transparent', borderRadius: 20 },
  tab: { alignItems: 'center', width: 72 },
  iconWrap: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  label: { color: '#c7d0d8', fontSize: 12 },
  labelActive: { color: '#fff', fontWeight: '600' }
});
