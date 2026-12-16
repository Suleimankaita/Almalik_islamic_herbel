export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'almalik-theme-preference';

export const isThemePreference = (value: string): value is ThemePreference =>
  value === 'system' || value === 'light' || value === 'dark';

export const readThemePreference = (): ThemePreference => {
  if (typeof window === 'undefined') return 'system';

  try {
    const preference = window.localStorage.getItem(THEME_STORAGE_KEY);
    return preference && isThemePreference(preference) ? preference : 'system';
  } catch (error) {
    console.error('Unable to read the saved theme preference.', error);
    return 'system';
  }
};

export const saveThemePreference = (preference: ThemePreference): void => {
  window.localStorage.setItem(THEME_STORAGE_KEY, preference);
};

export const applyThemePreference = (preference: ThemePreference): void => {
  const isDark = preference === 'dark' ||
    (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;

  root.classList.toggle('dark', isDark);
  root.dataset.theme = isDark ? 'dark' : 'light';
  root.style.colorScheme = isDark ? 'dark' : 'light';
};
