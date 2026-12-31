import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getSavedCafeCoffees } from '@/api/users';
import { RatingBadge } from '@/components/ui/badges';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { SavedCafeGroup } from '@/types/api';

export default function SavedCafeCoffeesScreen() {
  const colors = useTheme();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cafes, setCafes] = useState<SavedCafeGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadSaved = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getSavedCafeCoffees(debouncedSearch);
        setCafes(result);
      } catch {
        setCafes([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [debouncedSearch]
  );

  useFocusEffect(
    useCallback(() => {
      loadSaved(false);
    }, [loadSaved])
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={cafes}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search saved cafe coffees..."
        />
      }
      ListHeaderComponentStyle={styles.searchWrap}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => loadSaved(true)}
          tintColor={colors.primary}
        />
      }
      renderItem={({ item: cafe }) => (
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <Text style={[styles.cafeName, { color: colors.primary }]}>
            {cafe.name}
          </Text>
          {cafe.cafe_coffees.map((cafeCoffee) => (
            <Pressable
              key={cafeCoffee.id}
              onPress={() =>
                router.push(
                  `/(app)/cafe/${cafe.id}/coffee/${cafeCoffee.id}`
                )
              }
              style={({ pressed }) => [
                styles.itemRow,
                {
                  borderTopColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {cafeCoffee.name}
                </Text>
                <RatingBadge rating={cafeCoffee.average_rating} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
      ListEmptyComponent={
        isLoading ? (
          <LoadingState message="Loading saved cafe coffees..." />
        ) : (
          <EmptyState
            icon="bookmark-outline"
            title="No saved cafe coffees"
            subtitle="Save coffees from a cafe menu to find them quickly here."
          />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  searchWrap: {
    marginBottom: Spacing.three,
  },
  groupCard: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  cafeName: {
    fontSize: 16,
    fontWeight: '800',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flex: 1,
  },
  itemName: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});
