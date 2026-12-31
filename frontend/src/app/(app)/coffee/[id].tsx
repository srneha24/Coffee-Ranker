import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getCoffee } from '@/api/cafes';
import { ApiError } from '@/api/client';
import {
  removeCoffeeFromRanking,
  saveCoffee,
  unsaveCoffee,
  upsertCoffeeRank,
} from '@/api/users';
import { RankBadge, RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { ConfirmationModal } from '@/components/ui/confirmation-modal';
import { BrandInput } from '@/components/ui/brand-input';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { Coffee } from '@/types/api';

export default function CoffeeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const coffeeId = Number(id);
  const colors = useTheme();

  const [coffee, setCoffee] = useState<Coffee | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingToggle, setIsSavingToggle] = useState(false);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);
  const [rankInput, setRankInput] = useState('');
  const [rankError, setRankError] = useState<string | null>(null);
  const [isRankSubmitting, setIsRankSubmitting] = useState(false);
  const [isRankRemovalConfirmationOpen, setIsRankRemovalConfirmationOpen] =
    useState(false);

  const loadCoffee = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getCoffee(coffeeId);
        setCoffee(result);
        setRankInput(result.rank ? String(result.rank) : '');
      } catch {
        setCoffee(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [coffeeId]
  );

  useFocusEffect(
    useCallback(() => {
      loadCoffee(false);
    }, [loadCoffee])
  );

  const handleToggleSave = async () => {
    if (!coffee) {
      return;
    }
    setIsSavingToggle(true);
    try {
      if (coffee.is_saved) {
        await unsaveCoffee(coffee.id);
      } else {
        await saveCoffee(coffee.id);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot });
      await loadCoffee(true);
    } catch {
      Alert.alert('Unable to update saved coffee', 'Please try again.');
    } finally {
      setIsSavingToggle(false);
    }
  };

  const handleSubmitRank = async () => {
    if (!coffee) {
      return;
    }
    setRankError(null);
    const parsed = Number.parseInt(rankInput, 10);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setRankError('Rank must be a whole number of 1 or greater.');
      return;
    }

    setIsRankSubmitting(true);
    try {
      await upsertCoffeeRank(coffee.id, parsed);
      setIsRankModalOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.highestRankedCoffee,
        }),
      ]);
      await loadCoffee(true);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Unable to save rank.';
      setRankError(message);
    } finally {
      setIsRankSubmitting(false);
    }
  };

  const handleRemoveRank = async () => {
    if (!coffee) {
      return;
    }
    setIsRankSubmitting(true);
    try {
      await removeCoffeeFromRanking(coffee.id);
      setIsRankModalOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.highestRankedCoffee,
        }),
      ]);
      await loadCoffee(true);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Unable to remove rank.';
      setRankError(message);
    } finally {
      setIsRankSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading coffee details..." />;
  }

  if (!coffee) {
    return (
      <EmptyState
        icon="alert-circle-outline"
        title="Coffee not found"
        subtitle="This coffee may not exist or could not be loaded."
      />
    );
  }

  const openRankModal = () => {
    setRankError(null);
    setRankInput(coffee.rank ? String(coffee.rank) : '1');
    setIsRankModalOpen(true);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadCoffee(true)}
            tintColor={colors.primary}
          />
        }>
      {coffee.image_url ? (
        <Image
          source={{ uri: coffee.image_url }}
          style={styles.heroImage}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.heroPlaceholder,
            { backgroundColor: colors.backgroundElement },
          ]}>
          <Ionicons name="cafe" size={56} color={colors.primary} />
        </View>
      )}

      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: colors.text }]}>{coffee.name}</Text>
        <View style={styles.badges}>
          {coffee.rank ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Update rank ${coffee.rank}`}
              onPress={openRankModal}>
              <RankBadge rank={coffee.rank} />
            </Pressable>
          ) : null}
          <RatingBadge rating={coffee.average_rating} />
          {coffee.is_milk_based !== 'no' ? (
            <View
              style={[
                styles.milkPill,
                { backgroundColor: colors.backgroundElement },
              ]}>
              <Text style={[styles.milkText, { color: colors.textSecondary }]}>
                {coffee.is_milk_based === 'partially' ? '◓🥛' : '🥛'}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Description
        </Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {coffee.description}
        </Text>
      </View>

      </ScrollView>

      <View
        style={[
          styles.bottomActions,
          { justifyContent: coffee.rank ? 'flex-end' : 'space-between' },
        ]}>
        {!coffee.rank ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add coffee rank"
            onPress={openRankModal}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.secondary,
                borderColor: colors.secondary,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <Ionicons name="trophy" size={20} color={colors.onPrimary} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={coffee.is_saved ? 'Unsave coffee' : 'Save coffee'}
          disabled={isSavingToggle}
          onPress={handleToggleSave}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity: isSavingToggle ? 0.55 : pressed ? 0.75 : 1,
            },
          ]}>
          <Ionicons
            name={coffee.is_saved ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={coffee.is_saved ? colors.accent : colors.text}
          />
        </Pressable>
      </View>

      <Modal
        visible={isRankModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRankModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {coffee.rank ? 'Update Rank' : 'Rank This Coffee'}
            </Text>
            <BrandInput
              label="Rank Position (1 = Highest)"
              value={rankInput}
              onChangeText={setRankInput}
              keyboardType="number-pad"
              placeholder="1"
              errorMessage={rankError}
            />
            <View style={styles.modalButtons}>
              <BrandButton
                title="Cancel"
                variant="outline"
                onPress={() => setIsRankModalOpen(false)}
                style={styles.flexButton}
              />
              <BrandButton
                title="Save"
                onPress={handleSubmitRank}
                isLoading={isRankSubmitting}
                style={styles.flexButton}
              />
            </View>
            {coffee.rank ? (
              <BrandButton
                title="Remove From Ranking"
                variant="danger"
                onPress={() => setIsRankRemovalConfirmationOpen(true)}
              />
            ) : null}
          </View>
        </View>
      </Modal>
      <ConfirmationModal
        visible={isRankRemovalConfirmationOpen}
        title="Remove from ranking?"
        message={`Remove ${coffee.name} from your ranked coffees?`}
        confirmLabel="Remove"
        isLoading={isRankSubmitting}
        onCancel={() => setIsRankRemovalConfirmationOpen(false)}
        onConfirm={async () => {
          await handleRemoveRank();
          setIsRankRemovalConfirmationOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.five + 64,
  },
  heroImage: {
    width: '100%',
    height: 220,
    borderRadius: Radii.large,
  },
  heroPlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: Radii.large,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  milkPill: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  milkText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  card: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.one + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  bottomActions: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexButton: {
    flex: 1,
  },
});
