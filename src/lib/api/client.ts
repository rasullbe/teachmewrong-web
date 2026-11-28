import { getActiveLocale } from '@/i18n/active-locale';
import type { ApiEnvelope, ApiErrorBody, ApiFieldError } from '@/types/api';
import { getToken } from './token';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const apiConfigured = BASE_URL.length > 0;

export class NetworkError extends Error {
  constructor(message = 'API is unavailable') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string | null;
  readonly fieldErrors: ApiFieldError[];
  readonly traceId?: string | null;
  readonly retryAfter?: string | null;

  constructor(
    status: number,
    message: string,
    options: {
      code?: string | null;
      fieldErrors?: ApiFieldError[];
      traceId?: string | null;
      retryAfter?: string | null;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors ?? [];
    this.traceId = options.traceId;
    this.retryAfter = options.retryAfter;
  }
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Set false for public endpoints even when a token exists. */
  auth?: boolean;
  /** Raw string bodies are passed through, e.g. AI Teacher explain takes a JSON string. */
  rawBody?: string;
  /** AI generation and assessment can take much longer than ordinary reads. */
  timeoutMs?: number;
}

function readError(payload: unknown, status: number, retryAfter?: string | null): ApiError {
  const body = (payload ?? {}) as Partial<ApiErrorBody> & {
    message?: string;
    code?: string | null;
    errors?: ApiFieldError[];
    traceId?: string | null;
  };
  return new ApiError(
    status,
    body.Message ?? body.message ?? `Request failed with status ${status}`,
    {
      code: body.Code ?? body.code ?? null,
      fieldErrors: body.Errors ?? body.errors ?? [],
      traceId: body.TraceId ?? body.traceId ?? null,
      retryAfter,
    },
  );
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!apiConfigured) throw new NetworkError('API base URL is not configured');

  const { body, auth = true, rawBody, timeoutMs = 8000, headers: optionHeaders, ...rest } = options;
  const headers = new Headers(optionHeaders);
  headers.set('Accept', 'application/json');
  if (!headers.has('Accept-Language')) headers.set('Accept-Language', getActiveLocale());

  const hasBody = rawBody !== undefined || body !== undefined;
  if (hasBody && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const token = getToken();
  if (auth && token) headers.set('Authorization', `Bearer ${token}`);

  const payload = rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      headers,
      body: payload,
      signal: rest.signal ?? AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)) {
      throw new NetworkError('API request timed out');
    }
    throw new NetworkError('API is unreachable');
  }

  const parsed = await parseBody(response);

  if (!response.ok) {
    throw readError(parsed, response.status, response.headers.get('Retry-After'));
  }

  if (parsed && typeof parsed === 'object' && 'Success' in parsed) {
    const envelope = parsed as ApiEnvelope<T>;
    if (!envelope.Success) {
      throw new ApiError(response.status, envelope.Message || 'Request failed');
    }
    return envelope.Data;
  }

  return parsed as T;
}

