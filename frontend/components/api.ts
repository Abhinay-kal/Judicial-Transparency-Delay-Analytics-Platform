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
  { retries = 2, timeoutMs = 20000 }: { retries?: number; timeoutMs?: number } = {}
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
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
