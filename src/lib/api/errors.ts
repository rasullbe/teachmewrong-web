import type { TranslationKey } from '@/i18n';
import { ApiError, NetworkError } from './client';

type Translator = (key: TranslationKey, variables?: Record<string, string | number>) => string;

/** Converts raw client errors into localized, user-safe messages. Never surfaces provider internals. */
export function apiErrorMessage(error: unknown, t: Translator): string {
  if (error instanceof NetworkError) {
    return error.message.includes('timed out') ? t('api.error.timeout') : t('api.error.network');
  }
  if (error instanceof ApiError) {
    const message = error.message.toLowerCase();
    if (message.includes('smtp is not configured')) return t('api.error.smtp');
    if (message.includes('frontendbaseurl is not configured')) return t('api.error.recoveryConfig');
    if (error.code === 'AI_QUOTA_EXCEEDED' || error.code === 'RATE_LIMIT_EXCEEDED') {
      return t('api.error.quota');
    }
    if (error.status === 401) return t('api.error.unauthorized');
    if (error.status === 403) return t('api.error.forbidden');
    if (error.status === 404) return t('api.error.notFound');
    if (error.status === 400 || error.status === 422) return t('api.error.validation');
    if (error.status === 429) return t('api.error.rateLimit');
    if (error.status === 503 || error.status === 501) return t('api.error.unavailable');
    if (error.status >= 500) return t('api.error.server');
  }
  return t('api.error.generic');
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function isUnavailableError(error: unknown): boolean {
  if (error instanceof NetworkError) return true;
  return error instanceof ApiError && [404, 501, 503].includes(error.status);
}
