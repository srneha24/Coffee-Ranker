export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type User = {
  id: number;
  name: string;
  username: string;
  has_updated_password: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: {
    id: number;
    name: string;
    username: string;
    is_admin: boolean;
  };
};

export type Cafe = {
  id: number;
  name: string;
  branches: string[];
  created_at?: string;
  updated_at?: string;
  created_by?: {
    id: number;
    name: string;
    username: string;
    is_admin: boolean;
  };
};

export type Coffee = {
  id: number;
  name: string;
  description: string;
  is_milk_based: "yes" | "no" | "partially";
  image_url?: string | null;
  created_at?: string;
  updated_at?: string;
  created_by?: {
    id: number;
    name: string;
    username: string;
    is_admin: boolean;
  };
};

export type CafeCoffee = {
  id: number;
  name: string;
  description?: string | null;
  price?: Record<string, number> | null;
  created_at: string;
  updated_at: string;
  coffee: Pick<Coffee, "description" | "created_at" | "updated_at">;
};

export type CafeCoffeePrice = {
  size: string;
  value: number;
};

export type AddCoffeeToCafePayload = {
  coffee_id: number;
  name?: string;
  price?: CafeCoffeePrice[];
  description?: string;
};

export type UpdateCoffeeInCafePayload = {
  name?: string;
  price?: CafeCoffeePrice[];
  description?: string;
};

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");

const ACCESS_TOKEN_KEY = "coffee-ranker-admin-access";
const REFRESH_TOKEN_KEY = "coffee-ranker-admin-refresh";

const REQUEST_TIMEOUT_MS = 60_000;
const SLOW_REQUEST_THRESHOLD_MS = 3_500;
const RETRY_DELAYS_MS = [2_000, 4_000];
const TRANSIENT_GATEWAY_STATUSES = new Set([502, 503, 504]);
const SAFE_RETRY_METHODS = new Set(["GET", "HEAD"]);
const SAFE_RETRY_PATHS = new Set([
  "/health",
  "/auth/admin-login",
  "/auth/refresh",
]);

export type ServerStatus = "connected" | "waking" | "unreachable";

let serverStatus: ServerStatus = "connected";
let activeRequestCount = 0;
let slowRequestTimer: number | undefined;
let refreshPromise: Promise<RefreshOutcome> | null = null;
let warmUpPromise: Promise<void> | null = null;
const serverStatusListeners = new Set<() => void>();

type RefreshOutcome =
  | { kind: "refreshed"; accessToken: string }
  | { kind: "invalid" }
  | { kind: "unavailable"; error: Error };

function setServerStatus(nextStatus: ServerStatus): void {
  if (serverStatus === nextStatus) return;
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
  if (activeRequestCount === 1 && serverStatus !== "waking") {
    slowRequestTimer = window.setTimeout(() => {
      if (activeRequestCount > 0) {
        setServerStatus("waking");
      }
    }, SLOW_REQUEST_THRESHOLD_MS);
  }
}

function endTrackedRequest(): void {
  activeRequestCount = Math.max(0, activeRequestCount - 1);
  if (activeRequestCount === 0 && slowRequestTimer !== undefined) {
    window.clearTimeout(slowRequestTimer);
    slowRequestTimer = undefined;
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function canRetryOnNetworkFailure(path: string, method: string): boolean {
  return (
    SAFE_RETRY_METHODS.has(method.toUpperCase()) ||
    SAFE_RETRY_PATHS.has(path)
  );
}

function createUnavailableError(isTimeout: boolean): Error {
  if (isTimeout) {
    return new Error(
      "The server took too long to respond while waking up. Please try again.",
    );
  }
  return new Error(
    "The server may be waking up or unreachable. Please try again shortly.",
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function fetchWithColdStartRetry(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const url = `${apiBaseUrl}${path}`;
  const maxAttempts = RETRY_DELAYS_MS.length + 1;

  beginTrackedRequest();
  try {
    for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex += 1) {
      const hasMoreAttempts = attemptIndex < maxAttempts - 1;
      try {
        const response = await fetchWithTimeout(url, init, REQUEST_TIMEOUT_MS);
        const isTransientGateway = TRANSIENT_GATEWAY_STATUSES.has(
          response.status,
        );

        if (isTransientGateway) {
          setServerStatus("waking");
          if (hasMoreAttempts) {
            await delay(RETRY_DELAYS_MS[attemptIndex]);
            continue;
          }
          setServerStatus("unreachable");
          throw createUnavailableError(false);
        }

        setServerStatus("connected");
        return response;
      } catch (error) {
        if (error instanceof Error && (error.message.includes("waking up") || error.message.includes("Heating up"))) {
          throw error;
        }
        const isTimeout = error instanceof DOMException &&
          error.name === "AbortError";
        const shouldRetry =
          hasMoreAttempts && canRetryOnNetworkFailure(path, method);

        if (shouldRetry) {
          setServerStatus("waking");
          await delay(RETRY_DELAYS_MS[attemptIndex]);
          continue;
        }

        setServerStatus("unreachable");
        throw createUnavailableError(isTimeout);
      }
    }

    setServerStatus("unreachable");
    throw createUnavailableError(false);
  } finally {
    endTrackedRequest();
  }
}

export function warmUpBackend(): Promise<void> {
  if (!warmUpPromise) {
    warmUpPromise = fetchWithColdStartRetry("/health", { method: "GET" })
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        warmUpPromise = null;
      });
  }
  return warmUpPromise;
}

export function hasSession(): boolean {
  return Boolean(getSessionValue(ACCESS_TOKEN_KEY));
}

export function saveSession(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event("admin-session-changed"));
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event("admin-session-changed"));
}

function getSessionValue(key: string): string | null {
  const storedValue = localStorage.getItem(key);
  const legacyValue = sessionStorage.getItem(key);
  if (storedValue) {
    if (legacyValue) sessionStorage.removeItem(key);
    return storedValue;
  }

  if (legacyValue) {
    localStorage.setItem(key, legacyValue);
    sessionStorage.removeItem(key);
  }
  return legacyValue;
}

async function performTokenRefresh(): Promise<RefreshOutcome> {
  const refreshToken = getSessionValue(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    return { kind: "invalid" };
  }

  try {
    const response = await fetchWithColdStartRetry("/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (response.status === 401 || response.status === 403) {
      return { kind: "invalid" };
    }

    if (!response.ok) {
      return {
        kind: "unavailable",
        error: new Error(`Session refresh failed (${response.status})`),
      };
    }

    const envelope = (await response.json()) as ApiEnvelope<{
      token: { access_token: string; refresh_token: string };
    }>;
    saveSession(
      envelope.data.token.access_token,
      envelope.data.token.refresh_token,
    );
    return { kind: "refreshed", accessToken: envelope.data.token.access_token };
  } catch (error) {
    const failure =
      error instanceof Error ? error : createUnavailableError(false);
    return { kind: "unavailable", error: failure };
  }
}

function refreshAccessToken(): Promise<RefreshOutcome> {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const accessToken = getSessionValue(ACCESS_TOKEN_KEY);
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const needsJsonContentType =
    init.body && !(init.body instanceof FormData) && !headers.has("Content-Type");
  if (needsJsonContentType) {
    headers.set("Content-Type", "application/json");
  }

  let response = await fetchWithColdStartRetry(path, { ...init, headers });
  if (response.status === 401 && allowRefresh && !path.startsWith("/auth/")) {
    const refreshOutcome = await refreshAccessToken();
    if (refreshOutcome.kind === "refreshed") {
      headers.set("Authorization", `Bearer ${refreshOutcome.accessToken}`);
      response = await fetchWithColdStartRetry(path, { ...init, headers });
    } else if (refreshOutcome.kind === "invalid") {
      clearSession();
      window.dispatchEvent(new Event("admin-session-expired"));
    } else {
      throw refreshOutcome.error;
    }
  }

  if (response.status === 204) return undefined as T;
  const envelope = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | { message?: string; detail?: unknown }
    | null;
  if (!response.ok) {
    const message =
      envelope && "message" in envelope ? envelope.message : undefined;
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (envelope && "data" in envelope) return envelope.data;
  return envelope as T;
}

export async function adminLogin(username: string, password: string) {
  const payload = await apiRequest<{
    token: { access_token: string; refresh_token: string };
  }>(
    "/auth/admin-login",
    { method: "POST", body: JSON.stringify({ username, password }) },
    false,
  );
  saveSession(payload.token.access_token, payload.token.refresh_token);
}

export async function uploadCoffeeImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const payload = await apiRequest<{ image_id: string }>(
    "/cafes/upload?image_for=coffee",
    { method: "POST", body: formData },
  );
  return payload.image_id;
}
