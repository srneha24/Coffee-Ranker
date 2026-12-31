import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
import { queryKeys } from '@/lib/query-client';

export default function CoffeeListScreen() {
  const colors = useTheme();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: coffees = [],
    isPending: isLoading,
    refetch,
  } = useQuery({
    queryKey: queryKeys.coffees(debouncedSearch),
    queryFn: () => getCoffees(debouncedSearch),
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);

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
        <LoadingState message="Brewing coffees..." />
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
              onRefresh={() => void handleRefresh()}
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
    bottom: Spacing.three,
    width: 56,
    height: 56,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
