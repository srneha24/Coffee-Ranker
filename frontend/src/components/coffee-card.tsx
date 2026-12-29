import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RankBadge, RatingBadge } from '@/components/ui/badges';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee } from '@/types/api';

interface CoffeeCardProps {
  coffee: Coffee;
  onPress: () => void;
}

const MILK_LABEL: Record<Coffee['is_milk_based'], string> = {
  yes: 'Milk-based',
  no: 'Black / No milk',
  partially: 'Optional milk',
};

export function CoffeeCard({ coffee, onPress }: CoffeeCardProps) {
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
      {coffee.image_url ? (
        <Image
          source={{ uri: coffee.image_url }}
          style={styles.thumbnail}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { backgroundColor: colors.backgroundElement },
          ]}>
          <Ionicons name="cafe" size={26} color={colors.primary} />
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}>
            {coffee.name}
          </Text>
          {coffee.is_saved ? (
            <Ionicons name="bookmark" size={16} color={colors.accent} />
          ) : null}
        </View>

        <Text
          style={[styles.description, { color: colors.textSecondary }]}
          numberOfLines={2}>
          {coffee.description}
        </Text>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.milkTag,
              { backgroundColor: colors.backgroundElement },
            ]}>
            <Text style={[styles.milkText, { color: colors.textSecondary }]}>
              {MILK_LABEL[coffee.is_milk_based]}
            </Text>
          </View>
          <RankBadge rank={coffee.rank} />
          <RatingBadge rating={coffee.average_rating} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.three,
    alignItems: 'center',
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: Radii.small,
  },
  placeholder: {
    width: 68,
    height: 68,
    borderRadius: Radii.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
    marginTop: 2,
  },
  milkTag: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  milkText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
