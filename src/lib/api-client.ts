import type { ApiResponse } from './format';

const TOKEN_KEY = 'shopverse_token';
const USER_KEY = 'shopverse_user';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN' | 'SUPPORT_AGENT';
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function storeSession(token: string, user: SessionUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Typed fetch wrapper. Sends the JWT (if any) and unwraps {success,data}. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !body || body.success !== true) {
    const msg =
      (body as { message?: string } | null)?.message ??
      `Request failed (${res.status}). Please try again.`;
    if (res.status === 401) clearSession();
    throw new ApiError(msg, res.status);
  }
  return body.data;
}

export function apiWithMeta<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta: ApiResponse<T>['meta'] }> {
  return (async () => {
    const token = getToken();
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
    if (!res.ok || !body || body.success !== true) {
      throw new ApiError(body?.message ?? `Request failed (${res.status})`, res.status);
    }
    return { data: body.data, meta: body.meta };
  })();
}

export type LoadFailure =
  | { kind: 'network'; message: string }
  | { kind: 'api'; message: string; status: number };

/**
 * Classifies a failed data load for honest UI states: a thrown TypeError from
 * fetch() means the server could not be reached at all (network), while an
 * ApiError means the server responded with an error (e.g. database failure).
 * Pages must NOT conflate these with a legitimately empty result set.
 */
export function classifyLoadError(error: unknown): LoadFailure {
  if (error instanceof ApiError) {
    return { kind: 'api', status: error.status, message: error.message };
  }
  return {
    kind: 'network',
    message: error instanceof Error ? error.message : 'Network request failed',
  };
}

export const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
export const patchJson = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) });
