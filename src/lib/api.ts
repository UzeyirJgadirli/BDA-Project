/**
 * Single unified API client.
 * Replaces both `src/lib/api.ts` (fetch-based) and `src/api/index.ts` (axios).
 * All services should import from here.
 */

export const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

type ApiOptions = RequestInit & { token?: string };
const SEND_BEARER = process.env.NEXT_PUBLIC_SEND_BEARER === "1";

export async function apiFetch<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;

  const h = new Headers(options.headers);
  const hasBody = options.body !== undefined && options.body !== null;
  if (hasBody && !h.has("Content-Type")) h.set("Content-Type", "application/json");
  if (options.token) {
    h.set("X-Session-Token", options.token);
    if (SEND_BEARER) {
      h.set("Authorization", `Bearer ${options.token}`);
    }
  }


  const { token: _token, ...rest } = options;

  const res = await fetch(url, {
    ...rest,
    headers: h,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null as unknown as T;

  return (await res.json()) as T;
}
