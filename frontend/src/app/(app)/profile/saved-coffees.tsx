import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { getSavedCoffees } from '@/api/users';
import { CoffeeCard } from '@/components/coffee-card';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee } from '@/types/api';

export default function SavedCoffeesScreen() {
  const colors = useTheme();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [coffees, setCoffees] = useState<Coffee[]>([]);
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
        const result = await getSavedCoffees(debouncedSearch);
        setCoffees(result);
      } catch {
        setCoffees([]);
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.searchWrap}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search saved coffees..."
        />
      </View>
      <FlatList
        style={{ backgroundColor: colors.background }}
        data={coffees}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.gridRow}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadSaved(true)}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <CoffeeCard
            coffee={item}
            layout="grid"
            onPress={() => router.push(`/(app)/coffee/${item.id}`)}
            onSaveChange={(isSaved) => {
              if (!isSaved) {
                setCoffees((currentCoffees) =>
                  currentCoffees.filter((coffee) => coffee.id !== item.id)
                );
              }
            }}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <LoadingState message="Loading saved coffees..." />
          ) : (
            <EmptyState
              icon="heart-outline"
              title="No saved coffees"
              subtitle="Bookmark coffees you want to remember."
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrap: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  listContent: {
    padding: Spacing.three,
    rowGap: Spacing.two,
    flexGrow: 1,
    paddingBottom: BottomTabInset + Spacing.six,
  },
  gridRow: {
    gap: Spacing.two,
  },
});
