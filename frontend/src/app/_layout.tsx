import {
  DarkTheme,
  DefaultTheme,
  Slot,
  ThemeProvider,
  router,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { warmUpBackend } from '@/api/client';
import { LoadingState } from '@/components/ui/state-views';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { ThemePreferenceProvider } from '@/context/theme-preference-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { isLoading, isAuthenticated, hasUpdatedPassword } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const routeSegments = segments as string[];
    const inAuthGroup = routeSegments[0] === '(auth)';

    if (!isAuthenticated) {
      if (!inAuthGroup || routeSegments[1] !== 'login') {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (!hasUpdatedPassword) {
      if (routeSegments[1] !== 'update-password') {
        router.replace('/(auth)/update-password');
      }
      return;
    }

    if (inAuthGroup) {
      router.replace('/(app)/(tabs)');
    }
  }, [isLoading, isAuthenticated, hasUpdatedPassword, segments]);

  if (isLoading) {
    return <LoadingState message="Brewing your session..." />;
  }

  return <Slot />;
}

export default function RootLayout() {
  useEffect(() => {
    void warmUpBackend();
  }, []);

  return (
    <ThemePreferenceProvider>
      <AuthProvider>
        <AppTheme />
      </AuthProvider>
    </ThemePreferenceProvider>
  );
}

function AppTheme() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <RootNavigator />
    </ThemeProvider>
  );
}
