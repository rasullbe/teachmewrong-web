import { create } from 'zustand';
import { ApiError } from '@/lib/api/client';
import { authApi } from '@/lib/api/services';
import { clearToken, setToken } from '@/lib/api/token';
import type { UserGetDto } from '@/types/api';

export interface AuthUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface Session {
  token: string;
  user: AuthUser;
}

export type AuthVerification = 'anonymous' | 'checking' | 'verified' | 'unverified';

interface AuthState {
  session: Session | null;
  verification: AuthVerification;
  setSession: (session: Session) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  clearSession: () => void;
  hydrateSession: () => Promise<void>;
}

const SESSION_KEY = 'tmw.session';
const HYDRATION_TIMEOUT_MS = 1500;

let hydrationPromise: Promise<void> | null = null;

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Session> & { demo?: unknown };
  if (candidate.demo !== undefined) return false;
  const user = candidate.user as Partial<AuthUser> | undefined;
  return (
    typeof candidate.token === 'string' &&
    Boolean(user) &&
    typeof user?.userId === 'number' &&
    typeof user?.email === 'string' &&
    typeof user?.firstName === 'string' &&
    typeof user?.lastName === 'string' &&
    typeof user?.role === 'string'
  );
}

function readSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function persist(session: Session | null): void {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage failures.
  }
}

function hasUsableToken(token: unknown): token is string {
  return typeof token === 'string' && token.trim().length > 0;
}

function toAuthUser(user: UserGetDto): AuthUser {
  return {
    userId: user.UserId,
    email: user.Email,
    firstName: user.FirstName,
    lastName: user.LastName,
    role: user.Role,
  };
}

function initialVerification(session: Session | null): AuthVerification {
  if (!session) return 'anonymous';
  if (!hasUsableToken(session.token)) return 'unverified';
  return 'checking';
}

const initialSession = readSession();

export const useAuthStore = create<AuthState>((set, get) => ({
  session: initialSession,
  verification: initialVerification(initialSession),
  setSession: (session) => {
    setToken(session.token);
    persist(session);
    set({ session, verification: 'verified' });
  },
  updateUser: (patch) => {
    const current = get().session;
    if (!current) return;
    const next = { ...current, user: { ...current.user, ...patch } };
    persist(next);
    set({ session: next });
  },
  clearSession: () => {
    clearToken();
    persist(null);
    set({ session: null, verification: 'anonymous' });
  },
  hydrateSession: () => {
    if (hydrationPromise) return hydrationPromise;

    const session = get().session;
    if (!session) {
      set({ verification: 'anonymous' });
      return Promise.resolve();
    }
    if (!hasUsableToken(session.token)) {
      get().clearSession();
      return Promise.resolve();
    }

    const token = session.token;
    setToken(token);
    set({ verification: 'checking' });

    let timer: number | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error('Session check timed out')), HYDRATION_TIMEOUT_MS);
    });

    hydrationPromise = Promise.race([authApi.me(), timeout])
      .then((user) => {
        const current = get().session;
        if (!current || current.token !== token) return;
        if (!user.IsActive) {
          get().clearSession();
          return;
        }
        get().updateUser(toAuthUser(user));
        set({ verification: 'verified' });
      })
      .catch((error: unknown) => {
        const current = get().session;
        if (!current || current.token !== token) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          get().clearSession();
          return;
        }
        set({ verification: 'unverified' });
      })
      .finally(() => {
        if (timer !== undefined) window.clearTimeout(timer);
        hydrationPromise = null;
      });

    return hydrationPromise;
  },
}));
