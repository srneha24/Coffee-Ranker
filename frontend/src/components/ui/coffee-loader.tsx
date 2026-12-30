import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

interface CoffeeLoaderProps {
  size?: number;
  color?: string;
}

interface SteamWispConfig {
  id: string;
  leftPercent: number;
  delayMs: number;
  driftDistance: number;
  waveOffset: number;
  durationMs: number;
}

const STEAM_WISPS: SteamWispConfig[] = [
  {
    id: 'left',
    leftPercent: 26,
    delayMs: 0,
    driftDistance: 0.12,
    waveOffset: 0.04,
    durationMs: 1400,
  },
  {
    id: 'center',
    leftPercent: 44,
    delayMs: 320,
    driftDistance: 0.15,
    waveOffset: -0.045,
    durationMs: 1600,
  },
  {
    id: 'right',
    leftPercent: 62,
    delayMs: 640,
    driftDistance: 0.11,
    waveOffset: 0.035,
    durationMs: 1350,
  },
];

interface SteamWispProps {
  size: number;
  color: string;
  config: SteamWispConfig;
}

function SteamWisp({ size, color, config }: SteamWispProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    const easing = Easing.inOut(Easing.sin);

    progress.value = withDelay(
      config.delayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: config.durationMs, easing }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(progress);
    };
  }, [config.delayMs, config.durationMs, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const wave = Math.sin(progress.value * Math.PI * 2);
    const translateY = -progress.value * size * config.driftDistance;
    const translateX = wave * size * config.waveOffset;
    const fadeIn = Math.min(progress.value / 0.25, 1);
    const fadeOut = Math.min((1 - progress.value) / 0.35, 1);
    const opacity = fadeIn * fadeOut * 0.9;

    return {
      opacity,
      transform: [{ translateX }, { translateY }],
    };
  });

  const wispWidth = Math.max(size * 0.14, 4);
  const wispHeight = Math.max(size * 0.26, 6);

  return (
    <Animated.View
      style={[
        styles.wisp,
        {
          left: `${config.leftPercent}%`,
          top: size * 0.12,
          width: wispWidth,
          height: wispHeight,
        },
        animatedStyle,
      ]}>
      <Svg width={wispWidth} height={wispHeight} viewBox="0 0 10 20">
        <Path
          d="M5 18 C2 14, 8 10, 5 6 C3.5 4, 4 2.5, 5 1"
          fill="none"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

export function CoffeeLoader({ size = 56, color }: CoffeeLoaderProps) {
  const colors = useTheme();
  const fillColor = color ?? colors.primary;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[styles.container, { width: size, height: size }]}>
      {STEAM_WISPS.map((wisp) => (
        <SteamWisp key={wisp.id} size={size} color={fillColor} config={wisp} />
      ))}

      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path
          d="M14 27 H44 V40 C44 48.284 37.284 55 29 55 C20.716 55 14 48.284 14 40 Z"
          fill={fillColor}
        />
        <Path
          d="M44 31 H48.5 C52.09 31 55 33.91 55 37.5 C55 41.09 52.09 44 48.5 44 H43.5"
          fill="none"
          stroke={fillColor}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x="10" y="56.5" width="38" height="3.5" rx="1.75" fill={fillColor} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wisp: {
    position: 'absolute',
  },
});
