import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'coffee_ranker_access_token';
const REFRESH_TOKEN_KEY = 'coffee_ranker_refresh_token';
const PASSWORD_UPDATED_KEY = 'coffee_ranker_password_updated';
const THEME_PREFERENCE_KEY = 'coffee_ranker_theme_preference';

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveAuthSession(
  accessToken: string,
  refreshToken: string,
  hasUpdatedPassword: boolean
): Promise<void> {
  await Promise.all([
    setItem(ACCESS_TOKEN_KEY, accessToken),
    setItem(REFRESH_TOKEN_KEY, refreshToken),
    setItem(PASSWORD_UPDATED_KEY, String(hasUpdatedPassword)),
  ]);
}

export async function saveTokens(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  await Promise.all([
    setItem(ACCESS_TOKEN_KEY, accessToken),
    setItem(REFRESH_TOKEN_KEY, refreshToken),
  ]);
}

export async function setPasswordUpdatedFlag(updated: boolean): Promise<void> {
  await setItem(PASSWORD_UPDATED_KEY, String(updated));
}

export async function loadAuthSession(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  hasUpdatedPassword: boolean;
}> {
  const [accessToken, refreshToken, passwordFlag] = await Promise.all([
    getItem(ACCESS_TOKEN_KEY),
    getItem(REFRESH_TOKEN_KEY),
    getItem(PASSWORD_UPDATED_KEY),
  ]);
  return {
    accessToken,
    refreshToken,
    hasUpdatedPassword: passwordFlag === 'true',
  };
}

export async function clearAuthSession(): Promise<void> {
  await Promise.all([
    deleteItem(ACCESS_TOKEN_KEY),
    deleteItem(REFRESH_TOKEN_KEY),
    deleteItem(PASSWORD_UPDATED_KEY),
  ]);
}

export type ThemePreference = 'system' | 'light' | 'dark';

export async function loadThemePreference(): Promise<ThemePreference> {
  const preference = await getItem(THEME_PREFERENCE_KEY);
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return 'system';
}

export async function saveThemePreference(
  preference: ThemePreference
): Promise<void> {
  await setItem(THEME_PREFERENCE_KEY, preference);
}
