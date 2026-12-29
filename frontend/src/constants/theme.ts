import { Platform } from 'react-native';

export const BrandColors = {
  coffeeBrown: '#6F4E37',
  darkEspresso: '#4A342A',
  roastedAmber: '#6A3005',
  mutedBurgundy: '#7F4545',
  softRoseBrown: '#965353',
  creamWhite: '#FAF6F2',
  warmSand: '#F2EAE2',
  parchmentBorder: '#E2D5C8',
  espressoBlack: '#1E1410',
  darkRoastSurface: '#2A1E19',
  darkRoastElevated: '#362721',
  darkRoastBorder: '#4E3A31',
} as const;

export const Colors = {
  light: {
    text: BrandColors.darkEspresso,
    background: BrandColors.creamWhite,
    backgroundElement: BrandColors.warmSand,
    backgroundSelected: '#E7D9CB',
    card: '#FFFFFF',
    border: BrandColors.parchmentBorder,
    textSecondary: '#735C50',
    primary: BrandColors.coffeeBrown,
    primaryDark: BrandColors.darkEspresso,
    secondary: BrandColors.roastedAmber,
    accent: BrandColors.softRoseBrown,
    danger: BrandColors.mutedBurgundy,
    onPrimary: '#FFFFFF',
    tabBarBackground: '#FFFFFF',
    tabBarActive: BrandColors.coffeeBrown,
    tabBarInactive: '#9B8578',
  },
  dark: {
    text: '#F7EFE8',
    background: BrandColors.espressoBlack,
    backgroundElement: BrandColors.darkRoastSurface,
    backgroundSelected: BrandColors.darkRoastElevated,
    card: BrandColors.darkRoastSurface,
    border: BrandColors.darkRoastBorder,
    textSecondary: '#C8B8AD',
    primary: BrandColors.coffeeBrown,
    primaryDark: BrandColors.darkEspresso,
    secondary: BrandColors.roastedAmber,
    accent: BrandColors.softRoseBrown,
    danger: BrandColors.mutedBurgundy,
    onPrimary: '#FFFFFF',
    tabBarBackground: BrandColors.darkEspresso,
    tabBarActive: '#F7EFE8',
    tabBarInactive: '#B8A396',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  small: 8,
  medium: 12,
  large: 16,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
