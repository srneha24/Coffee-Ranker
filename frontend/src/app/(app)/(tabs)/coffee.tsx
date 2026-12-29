import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { getCoffees } from '@/api/cafes';
import { CoffeeCard } from '@/components/coffee-card';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { BottomTabInset, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee } from '@/types/api';

export default function CoffeeListScreen() {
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

  const fetchCoffees = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getCoffees(debouncedSearch);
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
      fetchCoffees(false);
    }, [fetchCoffees])
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topControls}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search coffees..."
        />
      </View>

      {isLoading ? (
        <LoadingState message="Loading coffees..." />
      ) : (
        <FlatList
          key="coffee-grid-2-columns"
          data={coffees}
          numColumns={2}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.gridRow}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchCoffees(true)}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <CoffeeCard
              coffee={item}
              layout="grid"
              onPress={() => router.push(`/(app)/coffee/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="cafe-outline"
              title="No coffees found"
              subtitle="Try a different search or create a new coffee."
            />
          }
        />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create coffee"
        onPress={() => router.push('/(app)/coffee/create')}
        style={({ pressed }) => [
          styles.createButton,
          {
            backgroundColor: colors.primary,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topControls: {
    padding: Spacing.three,
    paddingBottom: Spacing.two,
  },
  listContent: {
    padding: Spacing.three,
    paddingTop: Spacing.one,
    rowGap: Spacing.two,
    flexGrow: 1,
    paddingBottom: BottomTabInset + Spacing.six,
  },
  gridRow: {
    gap: Spacing.two,
  },
  createButton: {
    position: 'absolute',
    right: Spacing.three,
    bottom: BottomTabInset + Spacing.three,
    width: 56,
    height: 56,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
