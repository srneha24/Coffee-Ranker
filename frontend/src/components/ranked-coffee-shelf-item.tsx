import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { RatingBadge } from '@/components/ui/badges';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RankedCoffee } from '@/types/api';

export const SHELF_SLOT_HEIGHT = 96;
export const RANK_COLUMN_WIDTH = 56;
export const CARD_HEIGHT = 72;
export const CARD_TOP_OFFSET = 8;

const SHIFT_SPRING_CONFIG = {
  damping: 22,
  stiffness: 260,
  mass: 0.7,
};

const SNAP_SPRING_CONFIG = {
  damping: 24,
  stiffness: 300,
  mass: 0.7,
};

interface RankedCoffeeShelfItemProps {
  coffee: RankedCoffee;
  index: number;
  itemCount: number;
  isDisabled: boolean;
  activeIndex: SharedValue<number>;
  targetIndex: SharedValue<number>;
  dragTranslationY: SharedValue<number>;
  onPress: (coffeeId: number) => void;
  onDragStateChange: (isDragging: boolean) => void;
  onDragComplete: (fromIndex: number, toIndex: number) => void;
}

export function RankedCoffeeShelfItem({
  coffee,
  index,
  itemCount,
  isDisabled,
  activeIndex,
  targetIndex,
  dragTranslationY,
  onPress,
  onDragStateChange,
  onDragComplete,
}: RankedCoffeeShelfItemProps) {
  const colors = useTheme();

  const panGesture = useMemo(() => {
    return Gesture.Pan()
      .minDistance(2)
      .enabled(!isDisabled)
      .onStart(() => {
        activeIndex.set(index);
        targetIndex.set(index);
        dragTranslationY.set(0);
        runOnJS(onDragStateChange)(true);
      })
      .onUpdate((event) => {
        if (activeIndex.get() !== index) {
          return;
        }

        const minY = -index * SHELF_SLOT_HEIGHT;
        const maxY = (itemCount - 1 - index) * SHELF_SLOT_HEIGHT;
        const clampedY = Math.max(
          minY - 12,
          Math.min(maxY + 12, event.translationY)
        );
        dragTranslationY.set(clampedY);

        const rawTarget = Math.round(
          (index * SHELF_SLOT_HEIGHT + event.translationY) / SHELF_SLOT_HEIGHT
        );
        const clampedTarget = Math.max(0, Math.min(itemCount - 1, rawTarget));
        if (clampedTarget !== targetIndex.get()) {
          targetIndex.set(clampedTarget);
        }
      })
      .onFinalize(() => {
        if (activeIndex.get() !== index) {
          return;
        }

        const fromIndex = activeIndex.get();
        const toIndex = targetIndex.get();
        const snapOffset = (toIndex - fromIndex) * SHELF_SLOT_HEIGHT;

        dragTranslationY.set(
          withSpring(snapOffset, SNAP_SPRING_CONFIG, (finished) => {
            if (!finished) {
              return;
            }
            if (fromIndex === toIndex) {
              activeIndex.set(-1);
              targetIndex.set(-1);
              dragTranslationY.set(0);
              runOnJS(onDragStateChange)(false);
              return;
            }
            runOnJS(onDragComplete)(fromIndex, toIndex);
          })
        );
      });
  }, [
    activeIndex,
    dragTranslationY,
    index,
    isDisabled,
    itemCount,
    onDragComplete,
    onDragStateChange,
    targetIndex,
  ]);

  const animatedCardStyle = useAnimatedStyle(() => {
    const currentActive = activeIndex.value;
    const currentTarget = targetIndex.value;
    const isThisActive = currentActive === index;

    if (isThisActive) {
      return {
        zIndex: 50,
        elevation: 10,
        borderColor: colors.primary,
        shadowOpacity: 0.28,
        transform: [
          { translateY: dragTranslationY.value },
          { scale: withTiming(1.03, { duration: 120 }) },
        ],
      };
    }

    let shiftOffset = 0;
    if (currentActive !== -1 && currentTarget !== -1) {
      if (currentActive < currentTarget) {
        if (index > currentActive && index <= currentTarget) {
          shiftOffset = -SHELF_SLOT_HEIGHT;
        }
      } else if (currentActive > currentTarget) {
        if (index >= currentTarget && index < currentActive) {
          shiftOffset = SHELF_SLOT_HEIGHT;
        }
      }
    }

    return {
      zIndex: 1,
      elevation: 2,
      borderColor: colors.border,
      shadowOpacity: 0.1,
      transform: [
        { translateY: withSpring(shiftOffset, SHIFT_SPRING_CONFIG) },
        { scale: withTiming(1, { duration: 120 }) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          top: index * SHELF_SLOT_HEIGHT + CARD_TOP_OFFSET,
          backgroundColor: colors.card,
        },
        animatedCardStyle,
      ]}>
      <Pressable
        disabled={isDisabled}
        onPress={() => onPress(coffee.id)}
        style={({ pressed }) => [
          styles.cardContent,
          { opacity: pressed ? 0.78 : 1 },
        ]}>
        <Text
          numberOfLines={1}
          style={[styles.title, { color: colors.text }]}>
          {coffee.name}
        </Text>
        <View style={styles.metaRow}>
          <RatingBadge rating={coffee.average_rating} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            Best: #{coffee.rank.highest_rank}
          </Text>
        </View>
      </Pressable>

      <GestureDetector gesture={panGesture}>
        <View
          accessibilityRole="button"
          accessibilityLabel={`Drag to reorder ${coffee.name}`}
          style={styles.dragHandle}>
          <Ionicons
            name="reorder-three-outline"
            size={26}
            color={colors.textSecondary}
          />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: RANK_COLUMN_WIDTH + Spacing.two,
    right: Spacing.one,
    height: CARD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.two,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dragHandle: {
    width: 44,
    height: CARD_HEIGHT - 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
