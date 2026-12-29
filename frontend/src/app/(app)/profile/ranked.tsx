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

import { getRankedCoffees, triggerCoffeeRanking } from '@/api/users';
import { RankBadge, RatingBadge } from '@/components/ui/badges';
import { BrandButton } from '@/components/ui/brand-button';
import { EmptyState, LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RankedCoffee } from '@/types/api';

export default function RankedCoffeesScreen() {
  const colors = useTheme();
  const [items, setItems] = useState<RankedCoffee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTriggering, setIsTriggering] = useState(false);

  const loadRanked = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const result = await getRankedCoffees();
      setItems(result);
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
      await loadRanked(true);
    } finally {
      setIsTriggering(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topAction}>
        <BrandButton
          title="Trigger Coffee Ranking"
          onPress={handleTriggerRanking}
          isLoading={isTriggering}
        />
      </View>

      {isLoading ? (
        <LoadingState message="Loading ranked coffees..." />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadRanked(true)}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/coffee/${item.id}`)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <View style={styles.info}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {item.name}
                </Text>
                <View style={styles.badges}>
                  <RankBadge rank={item.rank.value} />
                  <RatingBadge rating={item.average_rating} />
                  <Text
                    style={[styles.metaText, { color: colors.textSecondary }]}>
                    Best: #{item.rank.highest_rank}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="trophy-outline"
              title="No ranked coffees yet"
              subtitle="Rank coffees manually or trigger auto-ranking from your ratings."
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topAction: {
    padding: Spacing.three,
    paddingBottom: Spacing.two,
  },
  listContent: {
    padding: Spacing.three,
    paddingTop: Spacing.one,
    gap: Spacing.two,
    flexGrow: 1,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  info: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
