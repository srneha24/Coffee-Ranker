import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Svg, { Polygon } from 'react-native-svg';
import { router } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ApiError } from '@/api/client';
import {
  getHighestRankedCoffee,
  getHighestRatedCafeCoffee,
} from '@/api/users';
import { RankBadge, RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryKeys } from '@/lib/query-client';
import type {
  HighestRankedCoffee,
  UserCafeCoffeeRatingSummary,
} from '@/types/api';

async function fetchHighestRankedCoffee(): Promise<HighestRankedCoffee | null> {
  try {
    return await getHighestRankedCoffee();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

async function fetchHighestRatedCafeCoffee(): Promise<
  UserCafeCoffeeRatingSummary | null
> {
  try {
    return await getHighestRatedCafeCoffee();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export default function HomepageScreen() {
  const colors = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const highestCoffeeQuery = useQuery({
    queryKey: queryKeys.highestRankedCoffee,
    queryFn: fetchHighestRankedCoffee,
  });

  const highestCafeCoffeeQuery = useQuery({
    queryKey: queryKeys.highestRatedCafeCoffee,
    queryFn: fetchHighestRatedCafeCoffee,
  });

  const highestCoffee = highestCoffeeQuery.data ?? null;
  const highestCafeCoffee = highestCafeCoffeeQuery.data ?? null;
  const isLoading =
    highestCoffeeQuery.isPending || highestCafeCoffeeQuery.isPending;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        highestCoffeeQuery.refetch(),
        highestCafeCoffeeQuery.refetch(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [highestCoffeeQuery, highestCafeCoffeeQuery]);

  if (isLoading) {
    return <LoadingState message="Loading your highlights..." />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.primary}
        />
      }>
      <Text style={[styles.heading, { color: colors.text }]}>
        Your Coffee Highlights
      </Text>

      <View style={styles.highlightSection}>
        <View style={styles.cardHeader}>
          <Ionicons name="trophy" size={20} color={colors.secondary} />
          <Text style={[styles.cardLabel, { color: colors.secondary }]}>
            Highest Ranked Coffee
          </Text>
        </View>

        <HexagonCard backgroundColor={colors.card} borderColor={colors.border}>
          {highestCoffee ? (
            <Pressable
              onPress={() => router.push(`/(app)/coffee/${highestCoffee.id}`)}
              style={styles.highlightRow}>
              {highestCoffee.image_url ? (
                <Image
                  source={{ uri: highestCoffee.image_url }}
                  style={styles.image}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    styles.imagePlaceholder,
                    { backgroundColor: colors.backgroundElement },
                  ]}>
                  <Ionicons name="cafe" size={28} color={colors.primary} />
                </View>
              )}
              <View style={styles.highlightInfo}>
                <Text style={[styles.highlightTitle, { color: colors.text }]}>
                  {highestCoffee.name}
                </Text>
                <Text
                  style={[styles.highlightDesc, { color: colors.textSecondary }]}
                  numberOfLines={2}>
                  {highestCoffee.description}
                </Text>
                <View style={styles.badgeRow}>
                  <RankBadge rank={highestCoffee.rank} />
                  <RatingBadge rating={highestCoffee.average_rating} />
                </View>
              </View>
            </Pressable>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                You have not ranked any coffees yet.
              </Text>
              <BrandButton
                title="Explore Coffees"
                variant="outline"
                onPress={() => router.push('/(app)/(tabs)/coffee')}
              />
            </View>
          )}
        </HexagonCard>
      </View>

      <View style={styles.highlightSection}>
        <View style={styles.cardHeader}>
          <Ionicons name="star" size={20} color={colors.danger} />
          <Text style={[styles.cardLabel, { color: colors.danger }]}>
            Highest Rated Cafe Coffee
          </Text>
        </View>

        <HexagonCard backgroundColor={colors.card} borderColor={colors.border}>
          {highestCafeCoffee ? (
            <Pressable
              onPress={() =>
                router.push(
                  `/(app)/cafe/${highestCafeCoffee.cafe.id}/coffee/${highestCafeCoffee.id}`
                )
              }
              style={styles.highlightInfo}>
              <Text style={[styles.highlightTitle, { color: colors.text }]}>
                {highestCafeCoffee.name}
              </Text>
              <Text style={[styles.cafeName, { color: colors.primary }]}>
                at {highestCafeCoffee.cafe.name}
              </Text>
              <View style={styles.badgeRow}>
                <RatingBadge rating={highestCafeCoffee.average_rating} />
                <Text
                  style={[styles.totalText, { color: colors.textSecondary }]}>
                  {highestCafeCoffee.total_ratings ?? 0} rating(s)
                </Text>
              </View>
            </Pressable>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                You have not rated any cafe coffees yet.
              </Text>
              <BrandButton
                title="Explore Cafes"
                variant="outline"
                onPress={() => router.push('/(app)/(tabs)/cafe')}
              />
            </View>
          )}
        </HexagonCard>
      </View>
    </ScrollView>
  );
}

function HexagonCard({
  backgroundColor,
  borderColor,
  children,
}: {
  backgroundColor: string;
  borderColor: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 100 100"
        preserveAspectRatio="none">
        <Polygon
          points="14,1 86,1 99,50 86,99 14,99 1,50"
          fill={backgroundColor}
          stroke={borderColor}
          strokeWidth="1.5"
        />
      </Svg>
      <View style={styles.cardContent}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
  },
  card: {
    position: 'relative',
  },
  highlightSection: {
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  cardContent: {
    minHeight: 164,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five + Spacing.one * 4,
    paddingVertical: Spacing.four,
    gap: Spacing.three,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'center',
  },
  image: {
    width: 76,
    height: 76,
    borderRadius: Radii.medium,
  },
  imagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: Radii.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightInfo: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  highlightTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  cafeName: {
    fontSize: 14,
    fontWeight: '600',
  },
  highlightDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  totalText: {
    fontSize: 13,
  },
  emptyCard: {
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  emptyText: {
    fontSize: 14,
  },
});
