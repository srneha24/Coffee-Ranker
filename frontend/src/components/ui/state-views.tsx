import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/ui/brand-button';
import { CoffeeLoader } from '@/components/ui/coffee-loader';
import { Spacing } from '@/constants/theme';
import { useServerStatus } from '@/hooks/use-server-status';
import { useTheme } from '@/hooks/use-theme';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  const colors = useTheme();
  const serverStatus = useServerStatus();

  return (
    <View style={styles.container}>
      <CoffeeLoader size={56} color={colors.primary} />
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {message}
      </Text>
      {serverStatus === 'waking' ? (
        <Text style={[styles.wakingHint, { color: colors.textSecondary }]}>
          Waking up the server, this may take a moment…
        </Text>
      ) : null}
    </View>
  );
}

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'cafe-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={44} color={colors.accent} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <BrandButton
          title={actionLabel}
          onPress={onAction}
          style={styles.actionButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  wakingHint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    opacity: 0.8,
  },
  actionButton: {
    marginTop: Spacing.two,
    minWidth: 160,
  },
});
