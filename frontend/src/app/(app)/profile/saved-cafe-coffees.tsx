import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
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
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CafeWithCoffees } from '@/types/api';

export default function SavedCafeCoffeesScreen() {
  const colors = useTheme();
  const [cafes, setCafes] = useState<CafeWithCoffees[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSaved = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const result = await getSavedCafeCoffees();
      setCafes(result);
    } catch {
      setCafes([]);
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
    return <LoadingState message="Loading saved cafe coffees..." />;
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={cafes}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.listContent}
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
                  `/(app)/cafe/${cafe.id}/coffee/${cafeCoffee.coffee.id}`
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
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          ))}
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="bookmark-outline"
          title="No saved cafe coffees"
          subtitle="Save coffees from a cafe menu to find them quickly here."
        />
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
    fontSize: 15,
    fontWeight: '600',
  },
});
