import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  getRankedCoffees,
  triggerCoffeeRanking,
  upsertCoffeeRank,
} from '@/api/users';
import { RankedCoffeeShelf } from '@/components/ranked-coffee-shelf';
import { CoffeeLoader } from '@/components/ui/coffee-loader';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { RankedCoffee } from '@/types/api';

function moveItem(
  list: RankedCoffee[],
  fromIndex: number,
  toIndex: number
): RankedCoffee[] {
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return list;
  }
  next.splice(toIndex, 0, moved);
  return next.map((coffee, index) => ({
    ...coffee,
    rank: { ...coffee.rank, value: index + 1 },
  }));
}

export default function RankedCoffeesScreen() {
  const colors = useTheme();
  const [items, setItems] = useState<RankedCoffee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTriggering, setIsTriggering] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const isBusy = isTriggering || isReordering;

  const loadRanked = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const rankedCoffees = await getRankedCoffees();
      setItems(rankedCoffees);
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRanked(false);
    }, [loadRanked])
  );

  const handleTriggerRanking = async () => {
    setIsTriggering(true);
    try {
      await triggerCoffeeRanking();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.highestRankedCoffee,
        }),
      ]);
      const refreshedCoffees = await getRankedCoffees();
      setItems(refreshedCoffees);
    } catch {
      Alert.alert(
        'Could not update ranking',
        'Please try triggering auto-ranking again.'
      );
    } finally {
      setIsTriggering(false);
    }
  };

  const handleReorder = useCallback(
    async (fromIndex: number, toIndex: number) => {
      const movedCoffee = items[fromIndex];
      if (!movedCoffee) {
        return;
      }

      const reorderedItems = moveItem(items, fromIndex, toIndex);
      setItems(reorderedItems);
      setIsReordering(true);

      try {
        await upsertCoffeeRank(movedCoffee.id, toIndex + 1);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.highestRankedCoffee,
          }),
        ]);
        const refreshedCoffees = await getRankedCoffees();
        setItems(refreshedCoffees);
      } catch {
        try {
          const fallbackCoffees = await getRankedCoffees();
          setItems(fallbackCoffees);
        } catch {
          setItems(items);
        }
        Alert.alert(
          'Could not update ranking',
          'Please try moving the coffee again.'
        );
      } finally {
        setIsReordering(false);
      }
    },
    [items]
  );

  const handlePressCoffee = useCallback((coffeeId: number) => {
    router.push(`/(app)/coffee/${coffeeId}`);
  }, []);

  const overlayMessage = isTriggering
    ? 'Auto-ranking your coffees...'
    : 'Adjusting rankings...';

  return (
    <GestureHandlerRootView
      style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topAction}>
        <Text style={[styles.hintText, { color: colors.textSecondary }]}>
          Drag cards between shelves to reorder
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trigger coffee ranking"
          disabled={isBusy}
          onPress={handleTriggerRanking}
          style={({ pressed }) => [
            styles.triggerButton,
            {
              backgroundColor: colors.primary,
              opacity: pressed || isBusy ? 0.7 : 1,
            },
          ]}>
          {isTriggering ? (
            <CoffeeLoader size={22} color={colors.onPrimary} />
          ) : (
            <Text style={[styles.triggerIcon, { color: colors.onPrimary }]}>
              𖤹
            </Text>
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <LoadingState message="Loading ranked coffees..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          scrollEnabled={!isDragging && !isBusy}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadRanked(true)}
              tintColor={colors.primary}
            />
          }>
          {items.length > 0 ? (
            <RankedCoffeeShelf
              items={items}
              isDisabled={isBusy}
              onPressItem={handlePressCoffee}
              onDragStateChange={setIsDragging}
              onReorder={handleReorder}
            />
          ) : (
            <EmptyState
              icon="trophy-outline"
              title="No ranked coffees yet"
              subtitle="Rank coffees manually or trigger auto-ranking from your ratings."
            />
          )}
        </ScrollView>
      )}

      {isBusy ? (
        <View
          style={[StyleSheet.absoluteFill, styles.overlay]}
          pointerEvents="auto">
          <View
            style={[
              styles.overlayCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}>
            <CoffeeLoader size={52} color={colors.primary} />
            <Text style={[styles.overlayText, { color: colors.text }]}>
              {overlayMessage}
            </Text>
          </View>
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topAction: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  triggerButton: {
    width: 46,
    height: 46,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerIcon: {
    fontSize: 23,
    fontWeight: '700',
    lineHeight: 28,
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.five,
    flexGrow: 1,
  },
  overlay: {
    backgroundColor: 'rgba(18, 12, 9, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    elevation: 20,
    padding: Spacing.four,
  },
  overlayCard: {
    minWidth: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    borderRadius: Radii.large,
    borderWidth: 1,
  },
  overlayText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
});
