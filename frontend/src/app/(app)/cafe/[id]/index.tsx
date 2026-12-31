import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { addBranchToCafe, getCoffeesInCafe } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { saveCafeCoffee, unsaveCafeCoffee } from '@/api/users';
import { RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { BottomTabInset, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { CafeCoffeeMenuItem, CafeWithMenu } from '@/types/api';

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
  const { width: windowWidth } = useWindowDimensions();
  const coffeeCardWidth = (windowWidth - Spacing.three * 2 - Spacing.two) / 2;

  const [cafe, setCafe] = useState<CafeWithMenu | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [areAddOptionsVisible, setAreAddOptionsVisible] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [branchError, setBranchError] = useState<string | null>(null);
  const [isBranchSubmitting, setIsBranchSubmitting] = useState(false);
  const [savingCafeCoffeeIds, setSavingCafeCoffeeIds] = useState<number[]>([]);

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
      await queryClient.invalidateQueries({ queryKey: queryKeys.cafesRoot });
      await loadCafe(true);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Unable to add branch.';
      setBranchError(message);
    } finally {
      setIsBranchSubmitting(false);
    }
  };

  const toggleCafeCoffeeSaved = async (
    item: CafeCoffeeMenuItem,
    event: { stopPropagation: () => void }
  ) => {
    event.stopPropagation();
    if (savingCafeCoffeeIds.includes(item.id)) return;

    setSavingCafeCoffeeIds((currentIds) => [...currentIds, item.id]);
    try {
      if (item.is_saved) {
        await unsaveCafeCoffee(item.id);
      } else {
        await saveCafeCoffee(item.id);
      }
      setCafe((currentCafe) =>
        currentCafe
          ? {
              ...currentCafe,
              cafe_coffees: currentCafe.cafe_coffees.map((cafeCoffee) =>
                cafeCoffee.id === item.id
                  ? { ...cafeCoffee, is_saved: !item.is_saved }
                  : cafeCoffee
              ),
            }
          : currentCafe
      );
    } catch {
      Alert.alert('Unable to update saved coffee', 'Please try again.');
    } finally {
      setSavingCafeCoffeeIds((currentIds) =>
        currentIds.filter((cafeCoffeeId) => cafeCoffeeId !== item.id)
      );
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

  const renderCafeCoffee = ({ item }: { item: CafeCoffeeMenuItem }) => (
    <Pressable
      onPress={() =>
        router.push(`/(app)/cafe/${cafe.id}/coffee/${item.id}`)
      }
      style={({ pressed }) => [
        styles.coffeeRow,
        { width: coffeeCardWidth },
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
      <Pressable
        style={styles.bookmarkButton}
        accessibilityRole="button"
        accessibilityLabel={
          item.is_saved ? 'Unsave cafe coffee' : 'Save cafe coffee'
        }
        disabled={savingCafeCoffeeIds.includes(item.id)}
        hitSlop={8}
        onPress={(event) => toggleCafeCoffeeSaved(item, event)}>
        <Ionicons
          name={item.is_saved ? 'bookmark' : 'bookmark-outline'}
          size={20}
          color={item.is_saved ? colors.accent : colors.textSecondary}
        />
      </Pressable>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        key="cafe-coffee-grid-2-columns"
        data={cafe.cafe_coffees}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.coffeeGridRow}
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

            <View style={styles.branchesSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Branches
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

      {areAddOptionsVisible ? (
        <View style={styles.addOptions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAreAddOptionsVisible(false);
              setBranchError(null);
              setIsBranchModalOpen(true);
            }}
            style={({ pressed }) => [
              styles.addOption,
              { backgroundColor: colors.card, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Text style={[styles.addOptionText, { color: colors.text }]}>
              ⛫ Add Branch
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAreAddOptionsVisible(false);
              router.push(`/(app)/cafe/${cafe.id}/add-coffee`);
            }}
            style={({ pressed }) => [
              styles.addOption,
              { backgroundColor: colors.card, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Text style={[styles.addOptionText, { color: colors.text }]}>
              ☕︎ Add Coffee
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={areAddOptionsVisible ? 'Close add options' : 'Add'}
        onPress={() => setAreAddOptionsVisible((visible) => !visible)}
        style={({ pressed }) => [
          styles.addButton,
          {
            backgroundColor: colors.primary,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        <Ionicons
          name={areAddOptionsVisible ? 'close' : 'add'}
          size={30}
          color={colors.onPrimary}
        />
      </Pressable>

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
    paddingBottom: 100,
  },
  coffeeGridRow: {
    gap: Spacing.two,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  cafeTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  branchesSection: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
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
  addOptions: {
    position: 'absolute',
    right: Spacing.three + 56 + Spacing.two,
    bottom: Spacing.three,
    gap: Spacing.two,
    alignItems: 'flex-end',
  },
  addOption: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
    elevation: 4,
  },
  addOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  addButton: {
    position: 'absolute',
    right: Spacing.three,
    bottom: Spacing.three,
    width: 56,
    height: 56,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  coffeeRow: {
    position: 'relative',
    flexDirection: 'column',
    alignItems: 'stretch',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  coffeeRowInfo: {
    width: '100%',
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  coffeeName: {
    flex: 1,
    minWidth: 0,
    paddingRight: 32,
    fontSize: 16,
    fontWeight: '700',
  },
  bookmarkButton: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    zIndex: 1,
    padding: 4,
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
