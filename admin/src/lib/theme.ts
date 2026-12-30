export type ThemeMode = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "coffee-ranker-theme";
const THEME_CHANGE_EVENT = "coffee-ranker-theme-change";

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

export function getThemeMode(): ThemeMode {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  return isThemeMode(storedTheme) ? storedTheme : "system";
}

export function subscribeToTheme(onChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setThemeMode(themeMode: ThemeMode): void {
  localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function persistDefaultTheme(themeMode: ThemeMode): void {
  if (localStorage.getItem(THEME_STORAGE_KEY) === null) {
    setThemeMode(themeMode);
  }
}

export function applyThemeMode(themeMode: ThemeMode): void {
  const followsDarkSystemTheme = window.matchMedia(
    "(prefers-color-scheme: dark)",
  ).matches;
  const effectiveTheme =
    themeMode === "system" ? (followsDarkSystemTheme ? "dark" : "light") : themeMode;

  document.documentElement.dataset.theme = effectiveTheme;
  document.documentElement.dataset.themeMode = themeMode;
}
