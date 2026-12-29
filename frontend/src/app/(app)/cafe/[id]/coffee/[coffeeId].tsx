import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getCoffeeInCafe } from '@/api/cafes';
import {
  deleteCoffeeRating,
  getCafeCoffeeRatings,
  saveCafeCoffee,
  unsaveCafeCoffee,
} from '@/api/users';
import { RatingFormModal } from '@/components/rating-form-modal';
import { RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { UpdateCafeCoffeeModal } from '@/components/update-cafe-coffee-modal';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CafeCoffee, UserCoffeeRating } from '@/types/api';

export default function CafeCoffeeDetailScreen() {
  const { id, coffeeId } = useLocalSearchParams<{
    id: string;
    coffeeId: string;
  }>();
  const cafeId = Number(id);
  const parsedCoffeeId = Number(coffeeId);
  const colors = useTheme();

  const [cafeCoffee, setCafeCoffee] = useState<CafeCoffee | null>(null);
  const [ratings, setRatings] = useState<UserCoffeeRating[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingToggle, setIsSavingToggle] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [editingRating, setEditingRating] = useState<UserCoffeeRating | null>(
    null
  );

  const loadData = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const detail = await getCoffeeInCafe(cafeId, parsedCoffeeId);
        setCafeCoffee(detail);
        const ratingData = await getCafeCoffeeRatings(detail.id);
        setRatings(ratingData.user_coffee_ratings);
      } catch {
        setCafeCoffee(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [cafeId, parsedCoffeeId]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleToggleSave = async () => {
    if (!cafeCoffee) {
      return;
    }
    setIsSavingToggle(true);
    try {
      if (cafeCoffee.is_saved) {
        await unsaveCafeCoffee(cafeCoffee.id);
      } else {
        await saveCafeCoffee(cafeCoffee.id);
      }
      await loadData(true);
    } finally {
      setIsSavingToggle(false);
    }
  };

  const handleDeleteRating = async (ratingId: number) => {
    await deleteCoffeeRating(ratingId);
    await loadData(true);
  };

  if (isLoading) {
    return <LoadingState message="Loading cafe coffee..." />;
  }

  if (!cafeCoffee) {
    return (
      <EmptyState
        icon="cafe-outline"
        title="Cafe coffee not found"
        subtitle="This menu item could not be loaded."
      />
    );
  }

  const priceEntries = cafeCoffee.price ? Object.entries(cafeCoffee.price) : [];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => loadData(true)}
          tintColor={colors.primary}
        />
      }>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}>
        <Text style={[styles.title, { color: colors.text }]}>
          {cafeCoffee.name}
        </Text>
        <Pressable
          onPress={() => router.push(`/(app)/cafe/${cafeCoffee.cafe.id}`)}>
          <Text style={[styles.subtitle, { color: colors.primary }]}>
            {cafeCoffee.cafe.name}
          </Text>
        </Pressable>

        <View style={styles.badgeRow}>
          <RatingBadge rating={cafeCoffee.average_rating} />
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {cafeCoffee.total_ratings ?? 0} rating(s)
          </Text>
        </View>

        {cafeCoffee.description ? (
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            {cafeCoffee.description}
          </Text>
        ) : null}

        {priceEntries.length > 0 ? (
          <View style={styles.priceList}>
            {priceEntries.map(([size, val]) => (
              <View
                key={size}
                style={[
                  styles.priceChip,
                  { backgroundColor: colors.backgroundElement },
                ]}>
                <Text style={[styles.priceText, { color: colors.text }]}>
                  {size}: {val}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.buttonGroup}>
          <BrandButton
            title={
              cafeCoffee.is_saved ? 'Unsave Cafe Coffee' : 'Save Cafe Coffee'
            }
            variant={cafeCoffee.is_saved ? 'outline' : 'secondary'}
            onPress={handleToggleSave}
            isLoading={isSavingToggle}
          />
          <BrandButton
            title="Update Cafe Coffee"
            variant="outline"
            onPress={() => setIsUpdateModalOpen(true)}
          />
          <BrandButton
            title="View Base Coffee"
            variant="outline"
            onPress={() =>
              router.push(`/(app)/coffee/${cafeCoffee.coffee.id}`)
            }
          />
        </View>
      </View>

      <View style={styles.ratingsHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Your Ratings
        </Text>
        <BrandButton
          title="Rate Cafe Coffee"
          onPress={() => {
            setEditingRating(null);
            setIsRatingModalOpen(true);
          }}
        />
      </View>

      {ratings.length === 0 ? (
        <Text style={[styles.emptyRatings, { color: colors.textSecondary }]}>
          No ratings yet. Tap &ldquo;Rate Cafe Coffee&rdquo; to log your first
          cup!
        </Text>
      ) : (
        ratings.map((item) => (
          <View
            key={item.id}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <View style={styles.ratingTopRow}>
              <RatingBadge rating={item.rating} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {item.branch} · {item.visit_date}
              </Text>
            </View>

            {item.notes ? (
              <Text style={[styles.bodyText, { color: colors.text }]}>
                {item.notes}
              </Text>
            ) : null}

            {item.image_url ? (
              <Image
                source={{ uri: item.image_url }}
                style={styles.ratingImage}
                contentFit="cover"
              />
            ) : null}

            {(item.coffee_additions?.length || item.tags?.length) ? (
              <View style={styles.tagsRow}>
                {item.coffee_additions?.map((addition) => (
                  <View
                    key={`add-${addition}`}
                    style={[
                      styles.tagChip,
                      { backgroundColor: colors.backgroundElement },
                    ]}>
                    <Text style={{ color: colors.text, fontSize: 12 }}>
                      + {addition}
                    </Text>
                  </View>
                ))}
                {item.tags?.map((tag) => (
                  <View
                    key={`tag-${tag}`}
                    style={[
                      styles.tagChip,
                      { backgroundColor: colors.backgroundElement },
                    ]}>
                    <Text style={{ color: colors.accent, fontSize: 12 }}>
                      #{tag}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.ratingActions}>
              <BrandButton
                title="Update"
                variant="outline"
                onPress={() => {
                  setEditingRating(item);
                  setIsRatingModalOpen(true);
                }}
                style={styles.flexButton}
              />
              <BrandButton
                title="Remove"
                variant="danger"
                onPress={() => handleDeleteRating(item.id)}
                style={styles.flexButton}
              />
            </View>
          </View>
        ))
      )}

      {isUpdateModalOpen ? (
        <UpdateCafeCoffeeModal
          visible={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          onSaved={() => loadData(true)}
          cafeCoffee={cafeCoffee}
        />
      ) : null}

      {isRatingModalOpen ? (
        <RatingFormModal
          visible={isRatingModalOpen}
          onClose={() => setIsRatingModalOpen(false)}
          onSaved={() => loadData(true)}
          cafeCoffeeId={cafeCoffee.id}
          branches={cafeCoffee.cafe.branches}
          existingRating={editingRating}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  countText: {
    fontSize: 13,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  priceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  priceChip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  priceText: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonGroup: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  ratingsHeader: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptyRatings: {
    fontSize: 14,
  },
  ratingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  metaText: {
    fontSize: 13,
  },
  ratingImage: {
    width: '100%',
    height: 170,
    borderRadius: Radii.medium,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  tagChip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  ratingActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  flexButton: {
    flex: 1,
  },
});
