export const TOKEN_KEY = "token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem("userSession");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.token) return parsed.token as string;
      } catch {}
    }

    const t = localStorage.getItem("token");
    if (t) return t;

    const bda = localStorage.getItem("bda_token");
    if (bda && !bda.startsWith("mock-token-")) return bda;
  } catch {
    // localStorage can be blocked (private mode, iframe policies, iOS Safari)
    return null;
  }

  return null;
}

/** Returns the current userId stored in userSession, or null. */
export function getMyUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("userSession");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Merges the new token into the existing userSession so that user data
 * (nickname, venueId, etc.) is never overwritten.
 */
export function setToken(token: string) {
  localStorage.setItem("token", token);

  try {
    const raw = localStorage.getItem("userSession");
    const existing = raw ? JSON.parse(raw) : {};
    localStorage.setItem(
      "userSession",
      JSON.stringify({ ...existing, token })
    );
  } catch {
    localStorage.setItem("userSession", JSON.stringify({ token }));
  }
}

export function clearToken() {
  localStorage.removeItem("token");
  localStorage.removeItem("userSession");
  localStorage.removeItem("bda_token");
}