import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function RatingBadge({ rating }: { rating: number | null | undefined }) {
  const colors = useTheme();
  if (rating === null || rating === undefined) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: colors.danger }]}>
      <Ionicons name="star" size={12} color="#FFFFFF" />
      <Text style={styles.text}>{rating.toFixed(1)}</Text>
    </View>
  );
}

export function RankBadge({ rank }: { rank: number | null | undefined }) {
  const colors = useTheme();
  if (rank === null || rank === undefined) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
      <Ionicons name="trophy" size={12} color="#FFFFFF" />
      <Text style={styles.text}>#{rank}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
