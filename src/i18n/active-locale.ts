import { DEFAULT_LOCALE, locales, type Locale } from './types';

const STORAGE_KEY = 'tmw.locale';

/** Plain accessor for non-React modules such as the API client. */
export function getActiveLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && locales.includes(stored as Locale)) return stored as Locale;
  } catch {
    // Storage can be disabled. Fall back to the default locale.
  }
  return DEFAULT_LOCALE;
}
