import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Cafe } from '@/types/api';

interface CafeCardProps {
  cafe: Cafe;
  onPress: () => void;
}

export function CafeCard({ cafe, onPress }: CafeCardProps) {
  const colors = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.backgroundElement },
        ]}>
        <Ionicons name="storefront" size={24} color={colors.primary} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {cafe.name}
        </Text>
        <View style={styles.branchRow}>
          {cafe.branches.slice(0, 3).map((branch) => (
            <View
              key={branch}
              style={[
                styles.branchChip,
                { backgroundColor: colors.backgroundElement },
              ]}>
              <Text
                style={[styles.branchText, { color: colors.textSecondary }]}
                numberOfLines={1}>
                {branch}
              </Text>
            </View>
          ))}
          {cafe.branches.length > 3 ? (
            <Text style={[styles.moreText, { color: colors.textSecondary }]}>
              +{cafe.branches.length - 3} more
            </Text>
          ) : null}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  branchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  branchChip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  branchText: {
    fontSize: 12,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
