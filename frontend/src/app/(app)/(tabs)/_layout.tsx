import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';

import { ProfileHeaderButton } from '@/components/ui/profile-header-button';
import { useTheme } from '@/hooks/use-theme';

export default function AppTabsLayout() {
  const colors = useTheme();

  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => <ProfileHeaderButton />,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Homepage',
          tabBarLabel: 'Homepage',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="coffee"
        options={{
          title: 'Coffee',
          tabBarLabel: 'Coffee',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cafe" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="cafe"
        options={{
          title: 'Cafe',
          tabBarLabel: 'Cafe',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="storefront" size={size} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
