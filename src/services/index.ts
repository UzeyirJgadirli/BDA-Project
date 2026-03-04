/**
 * services/index.ts
 * All calls now use the unified `apiFetch` client (no more axios dependency).
 */
import { apiFetch } from "@/lib/api";

const auth = (token: string) => ({ token });

// ─── Online users ─────────────────────────────────────────────────────────────

export interface OnlineUser {
    sessionId: string;
    userId?: string;
    nickname: string;
    tableNo: number | string;
    gender?: string;
    bio?: string;
    instagram?: string;
    online?: boolean;
}

export async function getOnlineUsers(venueId: string, token: string): Promise<OnlineUser[]> {
    const data = await apiFetch<unknown>(`/venue/${venueId}/online-users`, auth(token));
    if (!data) throw new Error("Online siyahısı yüklənmədi.");

    const list = Array.isArray(data)
        ? data
        : Array.isArray((data as any)?.items)
          ? (data as any).items
          : Array.isArray((data as any)?.data)
            ? (data as any).data
            : Array.isArray((data as any)?.users)
              ? (data as any).users
              : [];

    return list.map((item: any) => ({
        sessionId: item.sessionId ?? item.id ?? item.userId ?? item._id ?? item.uuid ?? "",
        userId: item.userId ?? item.user_id ?? item.id ?? "",
        nickname: item.nickname ?? item.name ?? item.username ?? item.displayName ?? "Unknown",
        tableNo: item.tableNo ?? item.table_no ?? item.deskNo ?? item.table ?? "",
        gender: item.gender,
        bio: item.bio,
        instagram: item.instagram,
        online: item.online,
    }));
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export interface StartSessionResponse {
    token: string;
    venueId: string;
    tableNo: number;
    sessionId?: string;
    [key: string]: unknown;
}

export async function startSession(data: {
    nickname: string;
    gender: string;
    bio: string;
    instagram?: string;
    venueId: string;
    tableSlug: string;
    termsAccepted: boolean;
}) {
    const res = await apiFetch<StartSessionResponse>("/sessions/start", {
        method: "POST",
        body: JSON.stringify(data),
    });
    if (!res) throw new Error("Sessiya başlatıla bilmədi.");
    return res;
}

// ─── Match / requests ─────────────────────────────────────────────────────────

export async function sendMatchRequest(toSessionId: string, token: string) {
    const res = await apiFetch<unknown>("/requests/send", {
        method: "POST",
        body: JSON.stringify({ toSessionId }),
        ...auth(token),
    });
    if (!res) throw new Error("Sorğu göndərilə bilmədi.");
    return res;
}

export async function getIncomingCount(token: string) {
    const res = await apiFetch<{ count: number }>("/requests/incoming/count", auth(token));
    if (!res) throw new Error("Sorğu sayı alınmadı.");
    return res;
}

export async function getIncomingRequests(token: string) {
    const res = await apiFetch<unknown>("/requests/incoming", auth(token));
    if (!res) throw new Error("Gələn sorğular yüklənmədi.");
    return res;
}

export async function acceptRequest(requestId: string, token: string) {
    const res = await apiFetch<unknown>(`/requests/${requestId}/accept`, {
        method: "POST",
        ...auth(token),
    });
    if (!res) throw new Error("Sorğu qəbul edilə bilmədi.");
    return res;
}

// ─── Conversations / messages ─────────────────────────────────────────────────

export async function getConversations(token: string) {
    const res = await apiFetch<unknown[]>("/conversations", auth(token));
    if (!res) throw new Error("Söhbətlər yüklənmədi.");
    return res;
}

export async function getConversationMessages(conversationId: string, token: string) {
    const res = await apiFetch<unknown>(`/conversations/${conversationId}/messages`, auth(token));
    if (!res) throw new Error("Mesajlar yüklənmədi.");
    return res;
}

export async function sendMessage(conversationId: string, text: string, token: string) {
    const normalizedText = text.trim();
    if (!normalizedText) throw new Error("Mesaj boÅŸ ola bilmÉ™z.");

    const res = await apiFetch<unknown>(`/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: normalizedText, text: normalizedText, message: normalizedText }),
        ...auth(token),
    });
    if (!res) throw new Error("Mesaj göndərilə bilmədi.");
    return res;
}

// ─── User Profile ─────────────────────────────────────────────────────────────

export interface UserProfile {
    userId: string;
    nickname: string;
    bio: string;
    instagram: string;
    online: boolean;
}

/**
 * Fetch a user's public profile via the venue-scoped endpoint.
 * Correct endpoint: GET /venue/{venueId}/sessions/{userId}/profile
 */
export async function getUserProfile(userId: string, venueId: string, token: string): Promise<UserProfile> {
    const raw = await apiFetch<any>(`/venue/${venueId}/sessions/${userId}/profile`, auth(token));
    if (!raw || typeof raw !== "object") throw new Error("İstifadəçi profili tapılmadı.");

    const obj = raw.user ?? raw.session ?? raw.profile ?? raw.data ?? raw;

    return {
        userId: obj.userId || obj.id || obj.sessionId || userId,
        nickname: obj.nickname || obj.name || obj.username || obj.displayName || "",
        instagram: (obj.instagram || obj.ig || "").replace(/^@+/, "").trim(),
        bio: obj.bio || obj.about || obj.description || "",
        online: obj.online ?? false,
    };
}

// ─── QR / Public ─────────────────────────────────────────────────

export interface ResolvedTable {
    tableId: string;
    venueId: string;
    tableNo: number;
}

export async function resolveTable(tableSlug: string) {
    const res = await apiFetch<ResolvedTable>(`/public/qr/resolve?t=${tableSlug}`, {
        method: "GET",
    });
    if (!res) throw new Error("Masa məlumatları alınamadı.");
    return res;
}
