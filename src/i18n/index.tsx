import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getActiveLocale } from './active-locale';
import { apiCopy } from './api';
import { appCopy } from './app';
import { authCopy } from './auth';
import { commonCopy } from './common';
import { publicCopy } from './public';
import { DEFAULT_LOCALE, type Locale, type Localized } from './types';

export { localeLabels, locales, technicalTitle, type Locale, type Localized, type TechnicalTitle } from './types';

const copy = {
  ...commonCopy,
  ...apiCopy,
  ...publicCopy,
  ...authCopy,
  ...appCopy,
};

export type TranslationKey = keyof typeof copy;
type Variables = Record<string, string | number>;

const STORAGE_KEY = 'tmw.locale';

function interpolate(text: string, variables?: Variables): string {
  if (!variables) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in variables ? String(variables[key]) : match,
  );
}

export function getTranslator(locale: Locale) {
  return (key: TranslationKey, variables?: Variables): string => {
    const entry = copy[key];
    if (!entry) return String(key);
    return interpolate(entry[locale] ?? entry[DEFAULT_LOCALE], variables);
  };
}

export function localize(value: Localized | undefined, locale: Locale, fallback = ''): string {
  if (!value) return fallback;
  return value[locale] ?? value[DEFAULT_LOCALE] ?? fallback;
}

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, variables?: Variables) => string;
  localize: (value: Localized | undefined, fallback?: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getActiveLocale);
  const queryClient = useQueryClient();
  const firstRender = useRef(true);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage failures; language still works for this session.
    }

    // Server data carries locale-specific labels and AI output. Refresh active
    // queries on an explicit language switch; progress stays tied to topic ids.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    queryClient.invalidateQueries();
  }, [locale, queryClient]);

  const setLocale = useCallback((next: Locale) => setLocaleState(next), []);

  const value = useMemo<I18nValue>(() => {
    const translate = getTranslator(locale);
    return {
      locale,
      setLocale,
      t: translate,
      localize: (text, fallback) => localize(text, locale, fallback),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
