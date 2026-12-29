import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';

import { getSavedCoffees } from '@/api/users';
import { CoffeeCard } from '@/components/coffee-card';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee } from '@/types/api';

export default function SavedCoffeesScreen() {
  const colors = useTheme();
  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSaved = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const result = await getSavedCoffees();
      setCoffees(result);
    } catch {
      setCoffees([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSaved(false);
    }, [loadSaved])
  );

  if (isLoading) {
    return <LoadingState message="Loading saved coffees..." />;
  }

  return (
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
        <EmptyState
          icon="heart-outline"
          title="No saved coffees"
          subtitle="Bookmark coffees you want to remember."
        />
      }
    />
  );
}

const styles = StyleSheet.create({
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
