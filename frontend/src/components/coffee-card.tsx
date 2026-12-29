import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { saveCoffee, unsaveCoffee } from '@/api/users';
import { RankBadge, RatingBadge } from '@/components/ui/badges';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee } from '@/types/api';

interface CoffeeCardProps {
  coffee: Coffee;
  onPress: () => void;
  onSaveChange?: (isSaved: boolean) => void;
  layout?: 'row' | 'grid';
}

export function CoffeeCard({
  coffee,
  onPress,
  onSaveChange,
  layout = 'row',
}: CoffeeCardProps) {
  const colors = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const gridCardWidth = (windowWidth - Spacing.three * 2 - Spacing.two) / 2;
  const [isSaved, setIsSaved] = useState(Boolean(coffee.is_saved));
  const [isSaving, setIsSaving] = useState(false);

  const toggleSaved = async (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    if (isSaving) return;

    setIsSaving(true);
    try {
      if (isSaved) {
        await unsaveCoffee(coffee.id);
      } else {
        await saveCoffee(coffee.id);
      }
      setIsSaved(!isSaved);
      onSaveChange?.(!isSaved);
    } catch {
      Alert.alert('Unable to update saved coffee', 'Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        layout === 'grid' ? [styles.gridCard, { width: gridCardWidth }] : null,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      {coffee.image_url ? (
        <Image
          source={{ uri: coffee.image_url }}
          style={layout === 'grid' ? styles.gridThumbnail : styles.thumbnail}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            layout === 'grid' ? styles.gridThumbnail : null,
            { backgroundColor: colors.backgroundElement },
          ]}>
          <Ionicons name="cafe" size={26} color={colors.primary} />
        </View>
      )}

      <View style={[styles.content, layout === 'grid' ? styles.gridContent : null]}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}>
            {coffee.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Unsave coffee' : 'Save coffee'}
            disabled={isSaving}
            hitSlop={8}
            onPress={toggleSaved}>
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={isSaved ? colors.accent : colors.textSecondary}
            />
          </Pressable>
        </View>

        <View style={styles.metaRow}>
          {coffee.is_milk_based !== 'no' ? (
            <View
              style={[
                styles.milkTag,
                { backgroundColor: colors.backgroundElement },
              ]}>
              <Text style={[styles.milkText, { color: colors.textSecondary }]}>
                {coffee.is_milk_based === 'partially' ? '◓🥛' : '🥛'}
              </Text>
            </View>
          ) : null}
          <RankBadge rank={coffee.rank} />
          <RatingBadge rating={coffee.average_rating} />
        </View>
      </View>
    </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.three,
    alignItems: 'center',
  },
  gridCard: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: Radii.small,
  },
  gridThumbnail: {
    width: '100%',
    height: undefined,
    aspectRatio: 1.4,
  },
  placeholder: {
    width: 68,
    height: 68,
    borderRadius: Radii.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  gridContent: {
    width: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
    marginTop: 2,
  },
  milkTag: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  milkText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
