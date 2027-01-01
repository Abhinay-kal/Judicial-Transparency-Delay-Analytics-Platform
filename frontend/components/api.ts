const isServer = typeof window === 'undefined';
export const API_BASE = isServer
  ? (process.env.INTERNAL_API_BASE ?? "http://backend:8000/api/v1")
  : (process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/v1");

export async function getJSON<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

/**
 * Fetches JSON with timeout and automatic retries to survive Render Free cold starts.
 */
export async function fetchJSONWithRetry<T>(
  url: string,
  {
    retries = 2,
    timeoutMs = 20000,
    headers,
  }: { retries?: number; timeoutMs?: number; headers?: HeadersInit } = {}
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
        headers,
      });
      clearTimeout(timer);
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      return (await response.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Failed to reach backend API");
}

const ADMIN_KEY_STORAGE = "pendency_admin_key";

export function getStoredAdminKey(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(ADMIN_KEY_STORAGE) ?? "";
}

export async function adminFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const buildHeaders = (key: string) => {
    const headers = new Headers(init.headers);
    if (key) {
      headers.set("X-Admin-Key", key);
    }
    return headers;
  };

  let key = getStoredAdminKey();
  let response = await fetch(url, { ...init, headers: buildHeaders(key) });

  if (response.status === 401 && typeof window !== "undefined") {
    const entered = window.prompt("Enter Admin API Key:");
    if (entered && entered.trim()) {
      key = entered.trim();
      window.sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
      response = await fetch(url, { ...init, headers: buildHeaders(key) });
      if (response.status === 401) {
        window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
      }
    }
  }

  return response;
}
