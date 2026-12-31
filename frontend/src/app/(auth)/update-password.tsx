import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UpdatePasswordForm } from '@/components/update-password-form';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function InitialUpdatePasswordScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { markPasswordUpdated } = useAuth();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}>
      <UpdatePasswordForm
        title="Update Your Password"
        subtitle="Please set a new personal password before continuing to the app."
        onSuccess={async () => {
          await markPasswordUpdated();
          router.replace('/(app)/(tabs)');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
