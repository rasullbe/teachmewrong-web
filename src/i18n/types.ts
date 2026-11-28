export const locales = ['ru', 'uz', 'en'] as const;

export type Locale = (typeof locales)[number];

export type Localized = Record<Locale, string>;

export const localeLabels: Localized = {
  ru: 'Русский',
  uz: 'Oʻzbekcha',
  en: 'English',
};

export const DEFAULT_LOCALE: Locale = 'ru';

/** Technical titles stay in English, including in the Uzbek interface. */
export interface TechnicalTitle {
  kind: 'technical';
  value: string;
}

export function technicalTitle(value: string): TechnicalTitle {
  return { kind: 'technical', value };
}
