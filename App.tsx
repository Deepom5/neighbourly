/**
 * Neighbourly — entry component.
 *
 * Hosts a lightweight tab container that swaps between two screens:
 *   - Explore  → categories landing → services list (internal stack)
 *   - Profile  → account & preferences
 *
 * Both tabs stay mounted so switching preserves scroll position and
 * in-flight fetches (see `useServices` inside `CategoriesScreen`). We hide
 * inactive tabs with `display: 'none'` rather than unmounting them.
 *
 * Kept as local state instead of `@react-navigation/*` because the app only
 * has two top-level screens; adding a router just for that would bloat
 * the bundle. If the surface grows, the state below drops in cleanly under
 * a real navigator.
 */

import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  FloatingTabBar,
  type TabKey,
} from './src/components/FloatingTabBar';
import { PreferencesProvider } from './src/context/PreferencesContext';
import { CategoriesScreen } from './src/screens/CategoriesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ServicesScreen } from './src/screens/ServicesScreen';
import { colors } from './src/theme';
import type { ServiceCategory } from './src/types/Service';

type ExploreRoute =
  | { name: 'categories' }
  | { name: 'services'; initialCategory?: ServiceCategory };

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [activeTab, setActiveTab] = useState<TabKey>('explore');
  const [exploreRoute, setExploreRoute] = useState<ExploreRoute>({
    name: 'categories',
  });

  const handleSelectCategory = useCallback(
    (selection: ServiceCategory | 'all') => {
      setExploreRoute({
        name: 'services',
        initialCategory: selection === 'all' ? undefined : selection,
      });
    },
    [],
  );

  const handleBack = useCallback(() => {
    setExploreRoute({ name: 'categories' });
  }, []);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      // Tapping the Explore tab while already on Explore pops the internal
      // stack back to the categories root — the standard "pop to root"
      // behaviour of native tab bars.
      if (tab === 'explore' && activeTab === 'explore') {
        setExploreRoute({ name: 'categories' });
        return;
      }
      setActiveTab(tab);
    },
    [activeTab],
  );

  const handleProfileFromHeader = useCallback(() => {
    setActiveTab('profile');
  }, []);

  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <StatusBar
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={colors.background}
        />
        <View style={styles.container}>
          <View
            style={[styles.tabScreen, activeTab !== 'explore' && styles.hidden]}
          >
            {exploreRoute.name === 'categories' ? (
              <CategoriesScreen
                onSelectCategory={handleSelectCategory}
                onOpenProfile={handleProfileFromHeader}
              />
            ) : (
              <ServicesScreen
                initialCategory={exploreRoute.initialCategory}
                onBack={handleBack}
                onOpenProfile={handleProfileFromHeader}
              />
            )}
          </View>
          <View
            style={[styles.tabScreen, activeTab !== 'profile' && styles.hidden]}
          >
            <ProfileScreen />
          </View>

          <FloatingTabBar active={activeTab} onSelect={handleSelectTab} />
        </View>
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  hidden: {
    display: 'none',
  },
});

export default App;
