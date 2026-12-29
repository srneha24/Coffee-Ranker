import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { addBranchToCafe, getCoffeesInCafe } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CafeCoffeeItem, CafeWithCoffees } from '@/types/api';

function formatPrices(price: Record<string, number> | null): string {
  if (!price) {
    return 'Price not set';
  }
  const entries = Object.entries(price);
  if (entries.length === 0) {
    return 'Price not set';
  }
  return entries.map(([size, val]) => `${size}: ${val}`).join(' · ');
}

export default function CafeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cafeId = Number(id);
  const colors = useTheme();

  const [cafe, setCafe] = useState<CafeWithCoffees | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [branchError, setBranchError] = useState<string | null>(null);
  const [isBranchSubmitting, setIsBranchSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCafe = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getCoffeesInCafe(cafeId, debouncedSearch);
        setCafe(result);
      } catch {
        setCafe(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [cafeId, debouncedSearch]
  );

  useFocusEffect(
    useCallback(() => {
      loadCafe(false);
    }, [loadCafe])
  );

  const handleAddBranch = async () => {
    setBranchError(null);
    if (!branchName.trim()) {
      setBranchError('Please enter a branch name.');
      return;
    }

    setIsBranchSubmitting(true);
    try {
      await addBranchToCafe(cafeId, { branch: branchName.trim() });
      setBranchName('');
      setIsBranchModalOpen(false);
      await loadCafe(true);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Unable to add branch.';
      setBranchError(message);
    } finally {
      setIsBranchSubmitting(false);
    }
  };

  if (isLoading && !cafe) {
    return <LoadingState message="Loading cafe..." />;
  }

  if (!cafe) {
    return (
      <EmptyState
        icon="storefront-outline"
        title="Cafe not found"
        subtitle="This cafe could not be loaded."
      />
    );
  }

  const renderCafeCoffee = ({ item }: { item: CafeCoffeeItem }) => (
    <Pressable
      onPress={() =>
        router.push(`/(app)/cafe/${cafe.id}/coffee/${item.coffee.id}`)
      }
      style={({ pressed }) => [
        styles.coffeeRow,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={styles.coffeeRowInfo}>
        <View style={styles.titleRow}>
          <Text style={[styles.coffeeName, { color: colors.text }]}>
            {item.name}
          </Text>
          {item.is_saved ? (
            <Ionicons name="bookmark" size={16} color={colors.accent} />
          ) : null}
        </View>
        <Text style={[styles.priceText, { color: colors.textSecondary }]}>
          {formatPrices(item.price)}
        </Text>
        <View style={styles.badgeRow}>
          <RatingBadge rating={item.average_rating} />
          {item.total_ratings ? (
            <Text style={[styles.countText, { color: colors.textSecondary }]}>
              ({item.total_ratings})
            </Text>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={cafe.cafe_coffees}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadCafe(true)}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.cafeTitle, { color: colors.text }]}>
              {cafe.name}
            </Text>

            <View style={styles.branchRow}>
              {cafe.branches.map((branch) => (
                <View
                  key={branch}
                  style={[
                    styles.branchChip,
                    { backgroundColor: colors.backgroundElement },
                  ]}>
                  <Text
                    style={[
                      styles.branchText,
                      { color: colors.textSecondary },
                    ]}>
                    {branch}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.actionRow}>
              <BrandButton
                title="Add Branch"
                variant="outline"
                onPress={() => {
                  setBranchError(null);
                  setIsBranchModalOpen(true);
                }}
                style={styles.flexButton}
              />
              <BrandButton
                title="Add Coffee"
                onPress={() => router.push(`/(app)/cafe/${cafe.id}/add-coffee`)}
                style={styles.flexButton}
              />
            </View>

            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search coffee in this cafe..."
            />
          </View>
        }
        renderItem={renderCafeCoffee}
        ListEmptyComponent={
          <EmptyState
            icon="cafe-outline"
            title="No coffees in this cafe"
            subtitle="Add a coffee to this cafe's menu."
          />
        }
      />

      <Modal
        visible={isBranchModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsBranchModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Add Branch to {cafe.name}
            </Text>
            <BrandInput
              label="Branch Name"
              value={branchName}
              onChangeText={setBranchName}
              placeholder="e.g. Banani"
              errorMessage={branchError}
            />
            <View style={styles.actionRow}>
              <BrandButton
                title="Cancel"
                variant="outline"
                onPress={() => setIsBranchModalOpen(false)}
                style={styles.flexButton}
              />
              <BrandButton
                title="Add Branch"
                onPress={handleAddBranch}
                isLoading={isBranchSubmitting}
                style={styles.flexButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.three,
    gap: Spacing.two,
    flexGrow: 1,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  cafeTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  branchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  branchChip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  branchText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexButton: {
    flex: 1,
  },
  coffeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  coffeeRowInfo: {
    flex: 1,
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  coffeeName: {
    fontSize: 16,
    fontWeight: '700',
  },
  priceText: {
    fontSize: 13,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    marginTop: 2,
  },
  countText: {
    fontSize: 12,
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
});
