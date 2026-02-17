export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "";

type ApiOptions = RequestInit & { token?: string };

export async function apiFetch<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;

  // Normalize ANY headers shape into a real Headers object
  const h = new Headers(options.headers);

  // Default content-type if not set
  if (!h.has("Content-Type")) h.set("Content-Type", "application/json");

  // Auth header
  if (options.token) h.set("Authorization", `Bearer ${options.token}`);

  const res = await fetch(url, {
    ...options,
    headers: h,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return (null as unknown) as T;

  return (await res.json()) as T;
}
