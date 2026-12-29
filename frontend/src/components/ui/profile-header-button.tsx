import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ProfileHeaderButton() {
  const colors = useTheme();
  const pathname = usePathname();

  const handlePress = () => {
    if (pathname === '/profile') {
      return;
    }
    router.push('/(app)/profile');
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={10}
      accessibilityLabel="Open profile"
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.backgroundElement,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Ionicons name="person-circle-outline" size={24} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
});
