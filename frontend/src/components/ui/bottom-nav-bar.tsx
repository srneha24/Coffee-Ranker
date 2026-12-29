import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type NavTabKey = 'home' | 'coffee' | 'cafe';

interface NavTabItem {
  key: NavTabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: '/(app)/(tabs)' | '/(app)/(tabs)/coffee' | '/(app)/(tabs)/cafe';
}

const NAV_TABS: NavTabItem[] = [
  {
    key: 'home',
    label: 'Homepage',
    icon: 'home',
    route: '/(app)/(tabs)',
  },
  {
    key: 'coffee',
    label: 'Coffee',
    icon: 'cafe',
    route: '/(app)/(tabs)/coffee',
  },
  {
    key: 'cafe',
    label: 'Cafe',
    icon: 'storefront',
    route: '/(app)/(tabs)/cafe',
  },
];

function getActiveTab(pathname: string): NavTabKey | null {
  if (pathname === '/' || pathname === '/index') {
    return 'home';
  }
  if (pathname === '/coffee' || pathname.startsWith('/coffee/')) {
    return 'coffee';
  }
  if (pathname === '/cafe' || pathname.startsWith('/cafe/')) {
    return 'cafe';
  }
  return null;
}

export function BottomNavBar() {
  const colors = useTheme();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const activeTab = getActiveTab(pathname);

  const handlePress = (tab: NavTabItem) => {
    router.navigate(tab.route);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, Spacing.one),
        },
      ]}>
      {NAV_TABS.map((tab) => {
        const isActive = activeTab === tab.key;
        const tintColor = isActive
          ? colors.tabBarActive
          : colors.tabBarInactive;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            onPress={() => handlePress(tab)}
            style={({ pressed }) => [
              styles.tabButton,
              pressed && styles.tabPressed,
            ]}>
            <Ionicons name={tab.icon} size={22} color={tintColor} />
            <Text style={[styles.label, { color: tintColor }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
    paddingVertical: Spacing.one,
  },
  tabPressed: {
    opacity: 0.7,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
