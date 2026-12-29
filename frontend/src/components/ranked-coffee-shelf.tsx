import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import {
  CARD_HEIGHT,
  CARD_TOP_OFFSET,
  RANK_COLUMN_WIDTH,
  RankedCoffeeShelfItem,
  SHELF_SLOT_HEIGHT,
} from '@/components/ranked-coffee-shelf-item';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { RankedCoffee } from '@/types/api';

interface ShelfSlotProps {
  index: number;
  activeIndex: SharedValue<number>;
  targetIndex: SharedValue<number>;
}

function ShelfSlot({ index, activeIndex, targetIndex }: ShelfSlotProps) {
  const colors = useTheme();
  const rankNumber = index + 1;
  const isFirstPlace = rankNumber === 1;
  const isTopThree = rankNumber <= 3;

  const badgeAnimatedStyle = useAnimatedStyle(() => {
    const isTarget =
      activeIndex.value !== -1 && targetIndex.value === index;
    return {
      borderColor: isTarget ? colors.primary : colors.border,
      backgroundColor: isTarget
        ? colors.primary
        : isFirstPlace
          ? colors.secondary
          : colors.backgroundElement,
      transform: [{ scale: withTiming(isTarget ? 1.08 : 1, { duration: 120 }) }],
    };
  });

  const labelAnimatedStyle = useAnimatedStyle(() => {
    const isTarget =
      activeIndex.value !== -1 && targetIndex.value === index;
    return {
      color: isTarget || isFirstPlace ? '#FFFFFF' : colors.text,
    };
  });

  const ledgeAnimatedStyle = useAnimatedStyle(() => {
    const isTarget =
      activeIndex.value !== -1 && targetIndex.value === index;
    return {
      backgroundColor: isTarget ? colors.primary : colors.backgroundSelected,
      borderTopColor: isTarget ? colors.accent : colors.border,
    };
  });

  const wellAnimatedStyle = useAnimatedStyle(() => {
    const isDragging = activeIndex.value !== -1;
    const isTarget = isDragging && targetIndex.value === index;
    return {
      opacity: withTiming(isTarget ? 1 : isDragging ? 0.45 : 0, {
        duration: 120,
      }),
      borderColor: isTarget ? colors.primary : colors.border,
    };
  });

  return (
    <View style={styles.shelfRow}>
      <View style={styles.rankColumn}>
        <Animated.View style={[styles.rankPlate, badgeAnimatedStyle]}>
          {isTopThree ? (
            <Ionicons
              name={isFirstPlace ? 'trophy' : 'ribbon-outline'}
              size={12}
              color={isFirstPlace ? '#FFFFFF' : colors.accent}
            />
          ) : null}
          <Animated.Text style={[styles.rankText, labelAnimatedStyle]}>
            #{rankNumber}
          </Animated.Text>
        </Animated.View>
      </View>

      <View style={styles.shelfArea}>
        <Animated.View
          style={[
            styles.dropWell,
            { backgroundColor: colors.backgroundElement },
            wellAnimatedStyle,
          ]}
        />
        <View style={styles.shelfLedgeWrapper}>
          <Animated.View style={[styles.shelfLedge, ledgeAnimatedStyle]} />
          <View
            style={[
              styles.shelfLip,
              { backgroundColor: colors.border },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

interface RankedCoffeeShelfProps {
  items: RankedCoffee[];
  isDisabled: boolean;
  onPressItem: (coffeeId: number) => void;
  onDragStateChange: (isDragging: boolean) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

export function RankedCoffeeShelf({
  items,
  isDisabled,
  onPressItem,
  onDragStateChange,
  onReorder,
}: RankedCoffeeShelfProps) {
  const activeIndex = useSharedValue(-1);
  const targetIndex = useSharedValue(-1);
  const dragTranslationY = useSharedValue(0);

  useLayoutEffect(() => {
    activeIndex.value = -1;
    targetIndex.value = -1;
    dragTranslationY.value = 0;
  }, [activeIndex, dragTranslationY, items, targetIndex]);

  const handleDragComplete = useCallback(
    (fromIndex: number, toIndex: number) => {
      onDragStateChange(false);
      if (fromIndex !== toIndex) {
        onReorder(fromIndex, toIndex);
      }
    },
    [onDragStateChange, onReorder]
  );

  const containerHeight = items.length * SHELF_SLOT_HEIGHT;

  return (
    <View style={[styles.container, { height: containerHeight }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {items.map((_, index) => (
          <ShelfSlot
            key={`shelf-${index}`}
            index={index}
            activeIndex={activeIndex}
            targetIndex={targetIndex}
          />
        ))}
      </View>

      {items.map((coffee, index) => (
        <RankedCoffeeShelfItem
          key={coffee.id}
          coffee={coffee}
          index={index}
          itemCount={items.length}
          isDisabled={isDisabled}
          activeIndex={activeIndex}
          targetIndex={targetIndex}
          dragTranslationY={dragTranslationY}
          onPress={onPressItem}
          onDragStateChange={onDragStateChange}
          onDragComplete={handleDragComplete}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: '100%',
  },
  shelfRow: {
    height: SHELF_SLOT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rankColumn: {
    width: RANK_COLUMN_WIDTH,
    height: CARD_HEIGHT + CARD_TOP_OFFSET,
    paddingTop: CARD_TOP_OFFSET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankPlate: {
    minWidth: 46,
    height: 36,
    paddingHorizontal: Spacing.one + 2,
    borderRadius: Radii.small,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  rankText: {
    fontSize: 13,
    fontWeight: '800',
  },
  shelfArea: {
    flex: 1,
    height: SHELF_SLOT_HEIGHT,
    paddingLeft: Spacing.two,
    justifyContent: 'flex-end',
    paddingBottom: 6,
  },
  dropWell: {
    position: 'absolute',
    top: CARD_TOP_OFFSET,
    left: Spacing.two,
    right: Spacing.one,
    height: CARD_HEIGHT,
    borderRadius: Radii.medium,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  shelfLedgeWrapper: {
    width: '100%',
  },
  shelfLedge: {
    height: 8,
    borderTopWidth: 1.5,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  shelfLip: {
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    opacity: 0.75,
  },
});
