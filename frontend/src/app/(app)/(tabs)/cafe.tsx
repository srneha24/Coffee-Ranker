import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { getCafes } from '@/api/cafes';
import { CafeCard } from '@/components/cafe-card';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { BottomTabInset, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CafeWithCoffees } from '@/types/api';

export default function CafeListScreen() {
  const colors = useTheme();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cafes, setCafes] = useState<CafeWithCoffees[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchCafes = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const result = await getCafes(debouncedSearch, true);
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
      fetchCafes(false);
    }, [fetchCafes])
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topControls}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search cafes..."
        />
      </View>

      {isLoading ? (
        <LoadingState message="Loading cafes..." />
      ) : (
        <FlatList
          data={cafes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchCafes(true)}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <CafeCard
              cafe={item}
              onPress={() => router.push(`/(app)/cafe/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="storefront-outline"
              title="No cafes found"
              subtitle="Try a different search or create a new cafe."
            />
          }
        />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create cafe"
        onPress={() => router.push('/(app)/cafe/create')}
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
    paddingBottom: BottomTabInset + Spacing.six,
    gap: Spacing.two + 2,
    flexGrow: 1,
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
