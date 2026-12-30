import { Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomNavBar } from '@/components/ui/bottom-nav-bar';
import { ProfileHeaderButton } from '@/components/ui/profile-header-button';
import { useTheme } from '@/hooks/use-theme';

export default function AppStackLayout() {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerRight: () => <ProfileHeaderButton />,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="coffee/create"
          options={{ title: 'Create Coffee' }}
        />
        <Stack.Screen
          name="coffee/[id]"
          options={{ title: 'Coffee Details' }}
        />
        <Stack.Screen name="cafe/create" options={{ title: 'Create Cafe' }} />
        <Stack.Screen
          name="cafe/[id]/index"
          options={{ title: 'Cafe Details' }}
        />
        <Stack.Screen
          name="cafe/[id]/add-coffee"
          options={{ title: 'Add Coffee to Cafe' }}
        />
        <Stack.Screen
          name="cafe/[id]/coffee/[cafeCoffeeId]"
          options={{ title: 'Cafe Coffee' }}
        />
        <Stack.Screen name="profile/index" options={{ title: 'Profile' }} />
        <Stack.Screen
          name="profile/update-password"
          options={{ title: 'Update Password' }}
        />
        <Stack.Screen
          name="profile/rated"
          options={{ title: 'Rated Cafe Coffees' }}
        />
        <Stack.Screen
          name="profile/ranked"
          options={{ title: 'Ranked Coffees' }}
        />
        <Stack.Screen
          name="profile/saved-cafe-coffees"
          options={{ title: 'Saved Cafe Coffees' }}
        />
        <Stack.Screen
          name="profile/saved-coffees"
          options={{ title: 'Saved Coffees' }}
        />
      </Stack>
      <BottomNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
