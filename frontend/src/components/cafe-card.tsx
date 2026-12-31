import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type {
  CafeCoffeeSummary,
  CafeWithCoffeeSummaries,
} from '@/types/api';

const MAX_VISIBLE_BRANCHES = 2;
const MAX_VISIBLE_COFFEES = 3;

interface CafeCardProps {
  cafe: CafeWithCoffeeSummaries;
  onPress: () => void;
}

interface CafeMenuPreview {
  featuredCoffees: CafeCoffeeSummary[];
  totalCoffeeCount: number;
}

function getBranchDisplay(branches: string[]): {
  label: string;
  extraCount: number;
} {
  if (branches.length === 0) {
    return { label: 'No branches listed', extraCount: 0 };
  }

  const visibleBranches = branches.slice(0, MAX_VISIBLE_BRANCHES);
  const extraCount = Math.max(0, branches.length - MAX_VISIBLE_BRANCHES);

  return {
    label: visibleBranches.join(' · '),
    extraCount,
  };
}

function formatDrinkCount(count: number): string {
  return count === 1 ? '1 drink' : `${count} drinks`;
}

function CafeMenuFooter({
  menuPreview,
}: {
  menuPreview: CafeMenuPreview;
}) {
  const colors = useTheme();
  const { featuredCoffees, totalCoffeeCount } = menuPreview;
  const extraCoffeeCount = Math.max(0, totalCoffeeCount - MAX_VISIBLE_COFFEES);

  return (
    <View
      style={[
        styles.footer,
        { borderTopColor: colors.border },
      ]}>
      <View style={styles.footerHeader}>
        <View style={styles.footerTitleRow}>
          <Ionicons
            name="cafe-outline"
            size={13}
            color={colors.textSecondary}
          />
          <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
            ON THE MENU
          </Text>
        </View>
        <Text style={[styles.drinkCount, { color: colors.textSecondary }]}>
          {formatDrinkCount(totalCoffeeCount)}
        </Text>
      </View>

      <View style={styles.coffeeRow}>
        {featuredCoffees.map((cafeCoffee) => (
          <View
            key={cafeCoffee.id}
            style={[
              styles.coffeeChip,
              {
                backgroundColor: colors.backgroundSelected,
                borderColor: colors.border,
              },
            ]}>
            <Text
              style={[styles.coffeeChipText, { color: colors.text }]}
              numberOfLines={1}>
              {cafeCoffee.name}
            </Text>
          </View>
        ))}

        {extraCoffeeCount > 0 ? (
          <View
            style={[
              styles.moreChip,
              { borderColor: colors.border },
            ]}>
            <Text
              style={[styles.moreChipText, { color: colors.textSecondary }]}>
              +{extraCoffeeCount}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function CafeCard({ cafe, onPress }: CafeCardProps) {
  const colors = useTheme();
  const branchDisplay = getBranchDisplay(cafe.branches);
  const allCoffees = cafe.cafe_coffees;
  const menuPreview: CafeMenuPreview = {
    featuredCoffees: allCoffees.slice(0, MAX_VISIBLE_COFFEES),
    totalCoffeeCount: allCoffees.length,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={cafe.name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}>
      <View style={styles.titleBlock}>
        <Text
          style={[styles.title, { color: colors.text }]}
          numberOfLines={1}>
          {cafe.name}
        </Text>

        <View style={styles.branchRow}>
          <Ionicons
            name="location-outline"
            size={13}
            color={colors.textSecondary}
          />
          <Text
            style={[styles.branchText, { color: colors.textSecondary }]}
            numberOfLines={1}>
            {branchDisplay.label}
          </Text>
          {branchDisplay.extraCount > 0 ? (
            <View
              style={[
                styles.branchCountPill,
                { backgroundColor: colors.backgroundSelected },
              ]}>
              <Text
                style={[
                  styles.branchCountText,
                  { color: colors.textSecondary },
                ]}>
                +{branchDisplay.extraCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {menuPreview.featuredCoffees.length > 0 ? (
        <CafeMenuFooter menuPreview={menuPreview} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.three,
    gap: Spacing.two + 4,
    shadowColor: '#1E1410',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  titleBlock: {
    gap: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  branchText: {
    fontSize: 13,
    fontWeight: '500',
    flexShrink: 1,
  },
  branchCountPill: {
    borderRadius: Radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  branchCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two + 2,
    gap: Spacing.two,
  },
  footerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  drinkCount: {
    fontSize: 11,
    fontWeight: '600',
  },
  coffeeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  coffeeChip: {
    maxWidth: '100%',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radii.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
  },
  coffeeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  moreChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radii.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
  },
  moreChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
