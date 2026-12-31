import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useServerStatus } from '@/hooks/use-server-status';
import { useTheme } from '@/hooks/use-theme';

export default function LoginScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const serverStatus = useServerStatus();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    const trimmedUsername = username.trim();

    if (!trimmedUsername || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }
    if (password.length < 8 || password.length > 32) {
      setErrorMessage('Password must be between 8 and 32 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await signIn({
        username: trimmedUsername,
        password,
      });
      if (updated) {
        router.replace('/(app)/(tabs)');
      } else {
        router.replace('/(auth)/update-password');
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to sign in. Check your connection and try again.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
      style={[
        styles.flex,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={styles.brandHeader}>
          <Image
            source={require('@/assets/icon.png')}
            style={styles.logoImage}
            contentFit="contain"
          />
          <Text style={[styles.brandTitle, { color: colors.text }]}>
            Coffee Ranker
          </Text>
          <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
            Track, rate, and rank every cup
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <BrandInput
            label="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Enter your username"
          />

          <BrandInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter your password"
          />

          {errorMessage ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {errorMessage}
            </Text>
          ) : null}

          <BrandButton
            title="Sign In"
            onPress={handleLogin}
            isLoading={isSubmitting}
          />
          {isSubmitting && serverStatus === 'waking' ? (
            <Text style={[styles.wakingText, { color: colors.textSecondary }]}>
              Heating up the espresso machine...
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.three,
    gap: Spacing.four,
  },
  brandHeader: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  logoImage: {
    width: 88,
    height: 88,
    borderRadius: Radii.large,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  brandSubtitle: {
    fontSize: 15,
  },
  card: {
    borderRadius: Radii.large,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  wakingText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
