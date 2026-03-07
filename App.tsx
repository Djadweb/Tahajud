import React, { useState, useEffect } from 'react';
import { StatusBar, SafeAreaView, View } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useFonts, Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import Dashboard from './src/screens/Dashboard';
import ReadingScreen from './src/screens/ReadingScreen';
import QuranList from './src/screens/QuranList';
import BottomTabBar from './src/components/BottomTabBar';

type RouteName = 'Dashboard' | 'Reading';

export default function App() {
  const [fontsLoaded] = useFonts({ Amiri_400Regular, Amiri_700Bold });
  const [route, setRoute] = useState<{ name: RouteName; params?: any }>({ name: 'Dashboard' });
  const [activeTab, setActiveTab] = useState<'Dashboard' | 'Quran'>('Dashboard');
  const [bootstrapped, setBootstrapped] = useState(false);
  const [forceLandscapeFallback, setForceLandscapeFallback] = useState(false);

  const navigate = async (name: RouteName | 'Quran', params?: any) => {
    // Switch route immediately so the destination screen's own loading overlay
    // is visible straight away — no black-screen gap while orientation locks.
    if (name === 'Quran') {
      setActiveTab('Quran');
      setRoute({ name: 'Dashboard' });
    } else if (name === 'Dashboard') {
      setActiveTab('Dashboard');
      setRoute({ name: 'Dashboard', params });
    } else {
      setRoute({ name: name as RouteName, params });
    }
    setForceLandscapeFallback(false);

    // Lock orientation in the background after the new screen is already mounted.
    if (name === 'Reading') {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch((e) => {
        console.warn('lockAsync LANDSCAPE failed', e);
      });
    } else {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch((e) => {
        console.warn('lockAsync PORTRAIT_UP failed', e);
      });
    }
  };

  // On app start, lock to portrait first then render the app to avoid initial flash
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      } catch (e) {
        // ignore
      }
      if (mounted) setBootstrapped(true);
    })();
    return () => { mounted = false; };
  }, []);

  if (!bootstrapped || !fontsLoaded) {
    // Don't render app content until we've enforced portrait on startup
    return <View style={{ flex: 1, backgroundColor: '#0D0B07' }} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0D0B07' }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1 }}>
        {route.name === 'Reading' ? (
          <ReadingScreen navigate={navigate as any} params={route.params} forceLandscapeFallback={forceLandscapeFallback} />
        ) : (
          activeTab === 'Quran' ? (
            <QuranList navigate={navigate as any} />
          ) : (
            <Dashboard navigate={navigate as any} />
          )
        )}
      </View>
      {route.name !== 'Reading' ? (
        <BottomTabBar active={activeTab} setActive={(tab) => navigate(tab)} />
      ) : null}
    </SafeAreaView>
  );
}
