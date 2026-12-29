import type { ApiResponse, RefreshResponse } from '@/types/api';
import {
  clearAuthSession,
  loadAuthSession,
  saveTokens,
} from '@/utils/storage';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

type SessionExpiredListener = () => void;

let sessionExpiredListener: SessionExpiredListener | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setSessionExpiredListener(
  listener: SessionExpiredListener | null
): void {
  sessionExpiredListener = listener;
}

async function performTokenRefresh(): Promise<string | null> {
  const { refreshToken } = await loadAuthSession();
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) {
      return null;
    }

    const parsed = (await response.json()) as ApiResponse<RefreshResponse>;
    const tokens = parsed.data.token;
    await saveTokens(tokens.access_token, tokens.refresh_token);
    return tokens.access_token;
  } catch {
    return null;
  }
}

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  isMultipart?: boolean;
  skipAuth?: boolean;
}

async function parseErrorResponse(
  response: Response,
  url: string
): Promise<ApiError> {
  try {
    const json = (await response.json()) as Partial<ApiResponse<unknown>>;
    if (__DEV__) {
      console.warn(`[API Error] ${response.status} ${url}`, json);
    }
    const message = json.message || `Request failed (${response.status})`;
    return new ApiError(message, response.status, json.data);
  } catch {
    return new ApiError(
      `Request failed (${response.status})`,
      response.status
    );
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, isMultipart = false, skipAuth = false } = options;
  const session = skipAuth ? null : await loadAuthSession();
  const headers: Record<string, string> = {};

  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  if (session?.accessToken) {
    headers.Authorization = `Bearer ${session.accessToken}`;
  }

  const requestInit: RequestInit = {
    method,
    headers,
    body: isMultipart
      ? (body as FormData)
      : body !== undefined
        ? JSON.stringify(body)
        : undefined,
  };

  const url = `${BASE_URL}${path}`;
  if (__DEV__) {
    console.log(`[API] ${method} ${url}`);
  }

  let response: Response;
  try {
    response = await fetch(url, requestInit);
  } catch (error) {
    if (__DEV__) {
      console.warn(`[API Network Error] ${method} ${url}`, error);
    }
    throw error;
  }

  if (response.status === 401 && !skipAuth) {
    const newAccessToken = await refreshAccessTokenSingleFlight();
    if (newAccessToken) {
      headers.Authorization = `Bearer ${newAccessToken}`;
      response = await fetch(`${BASE_URL}${path}`, {
        ...requestInit,
        headers,
      });
    } else {
      await clearAuthSession();
      sessionExpiredListener?.();
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    throw await parseErrorResponse(response, url);
  }

  const parsed = (await response.json()) as ApiResponse<T>;
  return parsed.data;
}
