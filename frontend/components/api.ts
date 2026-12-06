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
