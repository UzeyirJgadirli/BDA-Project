export const TOKEN_KEY = "token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  // 1) preferred: userSession.token
  const raw = localStorage.getItem("userSession");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.token) return parsed.token as string;
    } catch {}
  }

  // 2) fallback: token key (if you ever set it)
  const t = localStorage.getItem("token");
  if (t) return t;

  // 3) last fallback (avoid using mock unless you have to)
  const bda = localStorage.getItem("bda_token");
  if (bda && !bda.startsWith("mock-token-")) return bda;

  return null;
}

export function setToken(token: string) {
  localStorage.setItem("token", token); // optional
  localStorage.setItem("userSession", JSON.stringify({ token }));
}

export function clearToken() {
  localStorage.removeItem("token");
  localStorage.removeItem("userSession");
  localStorage.removeItem("bda_token");
}