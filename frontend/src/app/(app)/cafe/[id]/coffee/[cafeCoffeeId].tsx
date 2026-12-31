import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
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
import { ConfirmationModal } from '@/components/ui/confirmation-modal';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { UpdateCafeCoffeeModal } from '@/components/update-cafe-coffee-modal';
import { BottomTabInset, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import { formatDisplayDate } from '@/utils/date';
import type { CafeCoffee, UserCoffeeRating } from '@/types/api';

export default function CafeCoffeeDetailScreen() {
  const { id, cafeCoffeeId } = useLocalSearchParams<{
    id: string;
    cafeCoffeeId: string;
  }>();
  const cafeId = Number(id);
  const parsedCafeCoffeeId = Number(cafeCoffeeId);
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
  const [ratingToDelete, setRatingToDelete] = useState<number | null>(null);
  const [isDeleteSubmitting, setIsDeleteSubmitting] = useState(false);

  const loadData = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const detail = await getCoffeeInCafe(cafeId, parsedCafeCoffeeId);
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
    [cafeId, parsedCafeCoffeeId]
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
    } catch {
      Alert.alert('Unable to update saved coffee', 'Please try again.');
    } finally {
      setIsSavingToggle(false);
    }
  };

  const handleDeleteRating = async (ratingId: number) => {
    setIsDeleteSubmitting(true);
    try {
      await deleteCoffeeRating(ratingId);
      setRatingToDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.highlights }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot }),
        queryClient.invalidateQueries({ queryKey: queryKeys.cafesRoot }),
      ]);
      await loadData(true);
    } catch {
      Alert.alert('Unable to delete rating', 'Please try again.');
    } finally {
      setIsDeleteSubmitting(false);
    }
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
          styles.detailsSection,
        ]}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>
            {cafeCoffee.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit cafe coffee"
            hitSlop={8}
            onPress={() => setIsUpdateModalOpen(true)}>
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>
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

        <View style={styles.typeRow}>
          <Text style={[styles.typeLabel, { color: colors.textSecondary }]}>
            Type:
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.push(`/(app)/coffee/${cafeCoffee.coffee.id}`)
            }>
            <Text style={[styles.typeLink, { color: colors.primary }]}>
              {cafeCoffee.coffee.name}
            </Text>
          </Pressable>
        </View>

        {cafeCoffee.description ? (
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            {cafeCoffee.description}
          </Text>
        ) : null}

        <View style={styles.priceSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Price</Text>
          {priceEntries.length > 0 ? (
          <View style={styles.priceList}>
            {priceEntries.map(([size, val]) => (
              <View
                key={size}
                style={styles.priceChip}>
                <Text style={[styles.priceText, { color: colors.text }]}>
                  {size}: {val}
                </Text>
              </View>
            ))}
          </View>
          ) : (
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              No prices listed.
            </Text>
          )}
        </View>
      </View>

      <View style={styles.ratingsHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Ratings
        </Text>
        <BrandButton
          title="New Rating"
          onPress={() => {
            setEditingRating(null);
            setIsRatingModalOpen(true);
          }}
          style={styles.newRatingButton}
        />
      </View>

      {ratings.length === 0 ? (
        <Text style={[styles.emptyRatings, { color: colors.textSecondary }]}>
          No ratings yet. Tap &ldquo;New Rating&rdquo; to log your first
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
              <Text
                style={[styles.ratingMetaText, { color: colors.textSecondary }]}>
                {item.branch} · {formatDisplayDate(item.visit_date)}
              </Text>
            </View>

            {item.sleep_quality !== null ? (
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                💤 {item.sleep_quality} / 10
              </Text>
            ) : null}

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

            {item.coffee_additions?.length ? (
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
              </View>
            ) : null}

            {item.tags?.length ? (
              <View style={styles.tagsRow}>
                {item.tags?.map((tag) => (
                  <View
                    key={`tag-${tag}`}
                    style={[
                      styles.tagChip,
                      { backgroundColor: colors.accent },
                    ]}>
                    <Text style={{ color: colors.onPrimary, fontSize: 12 }}>
                      {tag}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.ratingActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit rating"
                hitSlop={8}
                onPress={() => {
                  setEditingRating(item);
                  setIsRatingModalOpen(true);
                }}>
                <Ionicons name="create-outline" size={21} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove rating"
                hitSlop={8}
                onPress={() => setRatingToDelete(item.id)}>
                <Ionicons name="trash-outline" size={21} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        ))
      )}

      {isUpdateModalOpen ? (
        <UpdateCafeCoffeeModal
          visible={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          onSaved={() => {
            void queryClient.invalidateQueries({
              queryKey: queryKeys.cafesRoot,
            });
            void queryClient.invalidateQueries({
              queryKey: queryKeys.highestRatedCafeCoffee,
            });
            void loadData(true);
          }}
          cafeCoffee={cafeCoffee}
        />
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cafeCoffee.is_saved ? 'Unsave cafe coffee' : 'Save cafe coffee'}
        disabled={isSavingToggle}
        onPress={handleToggleSave}
        style={({ pressed }) => [
          styles.saveButton,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            opacity: pressed || isSavingToggle ? 0.7 : 1,
          },
        ]}>
        <Ionicons
          name={cafeCoffee.is_saved ? 'bookmark' : 'bookmark-outline'}
          size={23}
          color={cafeCoffee.is_saved ? colors.accent : colors.text}
        />
      </Pressable>

      {isRatingModalOpen ? (
        <RatingFormModal
          visible={isRatingModalOpen}
          onClose={() => setIsRatingModalOpen(false)}
          onSaved={() => {
            void queryClient.invalidateQueries({
              queryKey: queryKeys.highlights,
            });
            void queryClient.invalidateQueries({
              queryKey: queryKeys.coffeesRoot,
            });
            void queryClient.invalidateQueries({
              queryKey: queryKeys.cafesRoot,
            });
            void loadData(true);
          }}
          cafeCoffeeId={cafeCoffee.id}
          branches={cafeCoffee.cafe.branches}
          existingRating={editingRating}
        />
      ) : null}
      <ConfirmationModal
        visible={ratingToDelete !== null}
        title="Delete rating?"
        message="This rating will be permanently deleted."
        confirmLabel="Delete"
        isLoading={isDeleteSubmitting}
        onCancel={() => setRatingToDelete(null)}
        onConfirm={() => {
          if (ratingToDelete !== null) {
            void handleDeleteRating(ratingToDelete);
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.six + 56,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  detailsSection: {
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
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
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  typeLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  priceList: {
    flexDirection: 'column',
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
  priceSection: {
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  ratingsHeader: {
    gap: Spacing.two,
    alignItems: 'flex-start',
    marginTop: Spacing.two,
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
  ratingMetaText: {
    flexShrink: 1,
    fontSize: 13,
    textAlign: 'right',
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
    gap: Spacing.three,
    marginTop: Spacing.one,
    justifyContent: 'flex-end',
  },
  newRatingButton: {
    alignSelf: 'flex-end',
    minHeight: 34,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  saveButton: {
    position: 'absolute',
    right: Spacing.three,
    bottom: BottomTabInset + Spacing.three,
    width: 52,
    height: 52,
    borderWidth: 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
