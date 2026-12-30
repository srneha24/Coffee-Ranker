import type { ApiResponse, RefreshResponse } from '@/types/api';
import {
  clearAuthSession,
  loadAuthSession,
  saveTokens,
} from '@/utils/storage';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

const REQUEST_TIMEOUT_MS = 60_000;
const SLOW_REQUEST_THRESHOLD_MS = 3_500;
const RETRY_DELAYS_MS = [2_000, 4_000];
const TRANSIENT_GATEWAY_STATUSES = new Set([502, 503, 504]);
const SAFE_RETRY_METHODS = new Set(['GET', 'HEAD']);
const SAFE_RETRY_PATHS = new Set([
  '/health',
  '/auth/login',
  '/auth/refresh',
]);

export type ServerStatus = 'connected' | 'waking' | 'unreachable';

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
type RefreshOutcome =
  | { kind: 'refreshed'; accessToken: string }
  | { kind: 'invalid' }
  | { kind: 'unavailable'; error: ApiError };

let sessionExpiredListener: SessionExpiredListener | null = null;
let refreshPromise: Promise<RefreshOutcome> | null = null;
let warmUpPromise: Promise<void> | null = null;
let serverStatus: ServerStatus = 'connected';
let activeRequestCount = 0;
let slowRequestTimer: ReturnType<typeof setTimeout> | null = null;
const serverStatusListeners = new Set<() => void>();

export function setSessionExpiredListener(
  listener: SessionExpiredListener | null
): void {
  sessionExpiredListener = listener;
}

function setServerStatus(nextStatus: ServerStatus): void {
  if (serverStatus === nextStatus) {
    return;
  }
  serverStatus = nextStatus;
  serverStatusListeners.forEach((listener) => listener());
}

export function getServerStatus(): ServerStatus {
  return serverStatus;
}

export function subscribeServerStatus(onChange: () => void): () => void {
  serverStatusListeners.add(onChange);
  return () => {
    serverStatusListeners.delete(onChange);
  };
}

function beginTrackedRequest(): void {
  activeRequestCount += 1;
  if (activeRequestCount === 1 && serverStatus !== 'waking') {
    slowRequestTimer = setTimeout(() => {
      if (activeRequestCount > 0) {
        setServerStatus('waking');
      }
    }, SLOW_REQUEST_THRESHOLD_MS);
  }
}

function endTrackedRequest(): void {
  activeRequestCount = Math.max(0, activeRequestCount - 1);
  if (activeRequestCount === 0 && slowRequestTimer !== null) {
    clearTimeout(slowRequestTimer);
    slowRequestTimer = null;
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function canRetryOnNetworkFailure(path: string, method: string): boolean {
  return (
    SAFE_RETRY_METHODS.has(method.toUpperCase()) ||
    SAFE_RETRY_PATHS.has(path)
  );
}

function createUnavailableError(
  isTimeout: boolean,
  status = 0
): ApiError {
  if (isTimeout) {
    return new ApiError(
      'The server took too long to respond while waking up. Please try again.',
      status
    );
  }
  return new ApiError(
    'The server may be waking up or unreachable. Please try again shortly.',
    status
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchWithColdStartRetry(
  path: string,
  init: RequestInit
): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const url = `${BASE_URL}${path}`;
  const maxAttempts = RETRY_DELAYS_MS.length + 1;

  beginTrackedRequest();
  try {
    for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex += 1) {
      const hasMoreAttempts = attemptIndex < maxAttempts - 1;
      try {
        const response = await fetchWithTimeout(url, init, REQUEST_TIMEOUT_MS);
        const isTransientGateway = TRANSIENT_GATEWAY_STATUSES.has(
          response.status
        );

        if (isTransientGateway) {
          setServerStatus('waking');
          if (hasMoreAttempts) {
            await delay(RETRY_DELAYS_MS[attemptIndex]);
            continue;
          }
          setServerStatus('unreachable');
          throw createUnavailableError(false, response.status);
        }

        setServerStatus('connected');
        return response;
      } catch (error) {
        if (error instanceof ApiError) {
          throw error;
        }
        const isTimeout =
          error instanceof Error && error.name === 'AbortError';
        const shouldRetry =
          hasMoreAttempts && canRetryOnNetworkFailure(path, method);

        if (__DEV__) {
          console.warn(`[API Network Error] ${method} ${url}`, error);
        }

        if (shouldRetry) {
          setServerStatus('waking');
          await delay(RETRY_DELAYS_MS[attemptIndex]);
          continue;
        }

        setServerStatus('unreachable');
        throw createUnavailableError(isTimeout);
      }
    }

    setServerStatus('unreachable');
    throw createUnavailableError(false);
  } finally {
    endTrackedRequest();
  }
}

export function warmUpBackend(): Promise<void> {
  if (!warmUpPromise) {
    warmUpPromise = fetchWithColdStartRetry('/health', { method: 'GET' })
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        warmUpPromise = null;
      });
  }
  return warmUpPromise;
}

async function performTokenRefresh(): Promise<RefreshOutcome> {
  const { refreshToken } = await loadAuthSession();
  if (!refreshToken) {
    return { kind: 'invalid' };
  }

  try {
    const response = await fetchWithColdStartRetry('/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (response.status === 401 || response.status === 403) {
      return { kind: 'invalid' };
    }

    if (!response.ok) {
      return {
        kind: 'unavailable',
        error: new ApiError(
          `Session refresh failed (${response.status})`,
          response.status
        ),
      };
    }

    const parsed = (await response.json()) as ApiResponse<RefreshResponse>;
    const tokens = parsed.data.token;
    await saveTokens(tokens.access_token, tokens.refresh_token);
    return { kind: 'refreshed', accessToken: tokens.access_token };
  } catch (error) {
    const apiError =
      error instanceof ApiError ? error : createUnavailableError(false);
    return { kind: 'unavailable', error: apiError };
  }
}

async function refreshAccessTokenSingleFlight(): Promise<RefreshOutcome> {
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

  let response = await fetchWithColdStartRetry(path, requestInit);

  if (response.status === 401 && !skipAuth) {
    const refreshOutcome = await refreshAccessTokenSingleFlight();
    if (refreshOutcome.kind === 'refreshed') {
      headers.Authorization = `Bearer ${refreshOutcome.accessToken}`;
      response = await fetchWithColdStartRetry(path, {
        ...requestInit,
        headers,
      });
    } else if (refreshOutcome.kind === 'invalid') {
      await clearAuthSession();
      sessionExpiredListener?.();
    } else {
      throw refreshOutcome.error;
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
