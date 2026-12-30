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
  coffee: Coffee;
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

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(
  /\/$/,
  "",
);

const ACCESS_TOKEN_KEY = "coffee-ranker-admin-access";
const REFRESH_TOKEN_KEY = "coffee-ranker-admin-refresh";

export function hasSession(): boolean {
  return Boolean(sessionStorage.getItem(ACCESS_TOKEN_KEY));
}

export function saveSession(accessToken: string, refreshToken: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  window.dispatchEvent(new Event("admin-session-changed"));
}

export function clearSession(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event("admin-session-changed"));
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;

  const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) return null;
  const envelope = (await response.json()) as ApiEnvelope<{
    token: { access_token: string; refresh_token: string };
  }>;
  saveSession(envelope.data.token.access_token, envelope.data.token.refresh_token);
  return envelope.data.token.access_token;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  if (response.status === 401 && allowRefresh && !path.startsWith("/auth/")) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      headers.set("Authorization", `Bearer ${freshToken}`);
      response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
    } else {
      clearSession();
      window.dispatchEvent(new Event("admin-session-expired"));
    }
  }

  if (response.status === 204) return undefined as T;
  const envelope = (await response.json().catch(() => null)) as
    ApiEnvelope<T> | { message?: string; detail?: unknown } | null;
  if (!response.ok) {
    const message = envelope && "message" in envelope ? envelope.message : undefined;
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
