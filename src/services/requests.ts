import { apiFetch } from "@/lib/api";

export type OnlineUser = {
    id: string;
    nickname: string;
    deskNo?: string;
    lastActiveAt?: string;
    instagram?: string;
    bio?: string;
};

export type ChatRequestStatus = "pending" | "accepted" | "declined";

export type ChatRequest = {
    id: string;
    fromUser: OnlineUser;
    createdAt: string;
    status: ChatRequestStatus;
};

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";

async function apiFetchWithAuthFallback<T>(
    path: string,
    options: RequestInit & { token?: string } = {},
): Promise<T> {
    try {
        return await apiFetch<T>(path, options);
    } catch (e: any) {
        const msg = String(e?.message || "");
        const token = options.token;
        if (!token || !msg.startsWith("API 403")) throw e;

        return apiFetch<T>(path, {
            ...options,
            token,
            headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${token}`,
                "X-Session-Token": token,
            },
        });
    }
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockOnline: OnlineUser[] = [
    { id: "u1", nickname: "essmi", deskNo: "Masa 7", lastActiveAt: "indi" },
    { id: "u2", nickname: "aliko", deskNo: "Masa 3", lastActiveAt: "1 dəq əvvəl" },
    { id: "u3", nickname: "alissa", deskNo: "Masa 1", lastActiveAt: "online" },
];

let mockRequests: ChatRequest[] = [
    {
        id: "r1",
        fromUser: { id: "u1", nickname: "essmi" },
        createdAt: "21.11.2025 12:33",
        status: "pending",
    },
];

// ─── Online people ────────────────────────────────────────────────────────────

export async function getOnlinePeople(token?: string): Promise<OnlineUser[]> {
    if (USE_MOCK) return mockOnline;
    // Read venueId from stored session
    let venueId = "";
    try {
        const raw = localStorage.getItem("userSession");
        if (raw) {
            const parsed = JSON.parse(raw);
            venueId = parsed?.user?.venueId ?? parsed?.venueId ?? "";
        }
    } catch {}
    if (!venueId) return [];
    const raw = await apiFetch<unknown>(`/venue/${venueId}/online-users`, { token });
    return normalizeOnlinePeople(raw);
}

// ─── Send chat request ────────────────────────────────────────────────────────

export async function sendChatRequest(toUserId: string, token?: string): Promise<{ ok: true }> {
    if (USE_MOCK) {
        mockRequests = [
            {
                id: `r${Date.now()}`,
                fromUser: { id: toUserId, nickname: `user-${toUserId}` },
                createdAt: "indi",
                status: "pending",
            },
            ...mockRequests,
        ];
        return { ok: true };
    }

    await apiFetch("/requests/send", {
        method: "POST",
        body: JSON.stringify({ toSessionId: toUserId }),
        token,
    });
    return { ok: true };
}

// ─── Notifications list ───────────────────────────────────────────────────────

export async function getChatRequests(token?: string): Promise<ChatRequest[]> {
    if (USE_MOCK) return mockRequests;
    const raw = await apiFetchWithAuthFallback<unknown[]>("/requests/incoming", {
        method: "GET",
        token,
    });
    const normalized = normalizeChatRequests(raw);
    if (!token) return normalized;
    return enrichUnknownRequestNames(normalized, token);
}

function normalizeChatRequests(raw: unknown[]): ChatRequest[] {
    return (Array.isArray(raw) ? raw : []).map((item, index) => {
        const rec = (item ?? {}) as Record<string, unknown>;

        if (process.env.NODE_ENV !== "production") {
            console.debug("[normalizeChatRequests] item:", JSON.stringify(rec));
        }

        // The backend may nest sender info under various keys, or return user fields flat on the root.
        const nestedUser = (rec.fromUser ??
            rec.from ??
            rec.sender ??
            rec.requester ??
            rec.fromSession ??
            rec.session ??
            rec.user ??
            rec.senderUser ??
            rec.requestedBy ??
            rec.initiator) as Record<string, unknown> | undefined;

        // If no nested user object exists, the request item itself IS the user object (flat structure).
        const fromUserRaw = (nestedUser ?? rec) as Record<string, unknown>;

        const fromUserId =
            asString(fromUserRaw.id) ||
            asString(fromUserRaw.userId) ||
            asString(fromUserRaw.sessionId) ||
            asString(fromUserRaw._id) ||
            asString(rec.fromUserId) ||
            asString(rec.senderId) ||
            asString(rec.userId) ||
            asString(rec.senderSessionId) ||
            asString(rec.fromSessionId) ||
            asString(rec.sessionId) ||
            asString(rec.requesterId) ||
            asString(rec.requesterUserId) ||
            asString(rec.initiatorId) ||
            `u-${index}`;

        const fromUserNickname = pickDisplayName(
            asString(fromUserRaw.nickname),
            asString(fromUserRaw.name),
            asString(fromUserRaw.username),
            asString(fromUserRaw.displayName),
            asString(fromUserRaw.display_name),
            asString(fromUserRaw.nick),
            asString(fromUserRaw.fullName),
            // top-level fields the backend might set directly
            asString(rec.fromNickname),
            asString(rec.senderNickname),
            asString(rec.nickname),
            asString(rec.fromUserNickname),
            asString(rec.fromName),
            asString(rec.senderName),
            asString(rec.fullName),
            // last resort: recursively search the entire object
            deepFindNickname(rec),
        );

        const createdAt = pickTimestamp(
            rec.createdAt,
            rec.created_at,
            rec.createdOn,
            rec.created_on,
            rec.updatedAt,
            rec.updated_at,
            rec.sentAt,
            rec.sent_at,
            rec.requestedAt,
            rec.requested_at,
            rec.expiresAt,
            rec.expires_at,
            rec.requestTime,
            rec.request_time,
            rec.time,
            rec.timestamp,
        );

        const statusRaw = asString(rec.status).toLowerCase();
        const status: ChatRequestStatus =
            statusRaw === "accepted" || statusRaw === "declined" ? statusRaw : "pending";

        const id =
            asString(rec.id) ||
            asString(rec.requestId) ||
            asString(rec.request_id) ||
            `${fromUserId}-${createdAt}-${index}`;

        return {
            id,
            createdAt,
            status,
            fromUser: {
                id: fromUserId,
                nickname: fromUserNickname,
                deskNo: asString(fromUserRaw.deskNo) || asString(fromUserRaw.desk_no),
                lastActiveAt: asString(fromUserRaw.lastActiveAt) || asString(fromUserRaw.last_active_at),
                instagram:
                    asString(fromUserRaw.instagram) ||
                    asString(fromUserRaw.ig) ||
                    asString(rec.instagram) ||
                    asString(rec.senderInstagram) ||
                    asString(rec.fromInstagram) ||
                    "",
                bio:
                    asString(fromUserRaw.bio) ||
                    asString(fromUserRaw.about) ||
                    asString(fromUserRaw.description) ||
                    asString(rec.bio) ||
                    asString(rec.senderBio) ||
                    asString(rec.fromBio) ||
                    "",
            },
        };
    });
}

function asString(value: unknown): string {
    if (typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

function normalizeOnlinePeople(raw: unknown): OnlineUser[] {
    const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as Record<string, unknown>)?.items)
          ? ((raw as Record<string, unknown>).items as unknown[])
          : Array.isArray((raw as Record<string, unknown>)?.data)
            ? ((raw as Record<string, unknown>).data as unknown[])
            : [];

    return list
        .map((item, index) => {
            const rec = (item ?? {}) as Record<string, unknown>;
            const id =
                asString(rec.id) ||
                asString(rec.userId) ||
                asString(rec._id) ||
                asString(rec.sessionId) ||
                `u-${index}`;
            const nickname =
                asString(rec.nickname) ||
                asString(rec.name) ||
                asString(rec.username) ||
                asString(rec.displayName) ||
                asString(rec.fullName) ||
                "Unknown";

            return {
                id,
                nickname,
                deskNo: asString(rec.deskNo) || asString(rec.tableNo) || asString(rec.table),
                lastActiveAt: asString(rec.lastActiveAt) || asString(rec.updatedAt),
            };
        })
        .filter((u) => !!u.id);
}

async function enrichUnknownRequestNames(requests: ChatRequest[], token: string): Promise<ChatRequest[]> {
    const hasUnknown = requests.some((r) => (r.fromUser.nickname || "").toLowerCase() === "unknown");
    if (!hasUnknown) return requests;

    let onlineResolved = requests;

    try {
        const online = await getOnlinePeople(token);
        const byId = new Map(online.map((u) => [u.id, u.nickname]));

        onlineResolved = requests.map((r) => {
            if ((r.fromUser.nickname || "").toLowerCase() !== "unknown") return r;
            const resolved = byId.get(r.fromUser.id);
            if (!resolved) return r;
            return {
                ...r,
                fromUser: {
                    ...r.fromUser,
                    nickname: resolved,
                },
            };
        });
    } catch {
        // Continue with direct lookup fallback even when /online fails.
    }

    const unresolvedIds = Array.from(
        new Set(
            onlineResolved
                .filter((r) => (r.fromUser.nickname || "").toLowerCase() === "unknown")
                .map((r) => r.fromUser.id)
                .filter((id) => !!id && UUID_RE.test(id)),
        ),
    );

    if (unresolvedIds.length === 0) return onlineResolved;

    const pairs = await Promise.all(
        unresolvedIds.map(async (id) => [id, await fetchNicknameByUserId(id, token)] as const),
    );
    const byUserLookup = new Map(pairs.filter(([, name]) => !!name) as Array<readonly [string, string]>);

    return onlineResolved.map((r) => {
        if ((r.fromUser.nickname || "").toLowerCase() !== "unknown") return r;
        const resolved = byUserLookup.get(r.fromUser.id);
        if (!resolved) return r;
        return {
            ...r,
            fromUser: {
                ...r.fromUser,
                nickname: resolved,
            },
        };
    });
}

function pickDisplayName(...candidates: Array<string | null | undefined>): string {
    for (const c of candidates) {
        if (c && c.trim() && c.toLowerCase() !== "unknown" && !UUID_RE.test(c.trim())) {
            return c.trim();
        }
    }
    return "Unknown";
}

function pickTimestamp(...candidates: unknown[]): string {
    for (const c of candidates) {
        const iso = toIsoTimestamp(c);
        if (iso) return iso;
    }
    return new Date().toISOString();
}

function toIsoTimestamp(value: unknown): string | null {
    if (typeof value === "string" && value.trim()) {
        const s = value.trim();
        const d = new Date(s);
        if (!Number.isNaN(d.getTime())) return d.toISOString();
        return null;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
        const ms = value < 10_000_000_000 ? value * 1000 : value;
        const d = new Date(ms);
        if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
    return null;
}

async function fetchNicknameByUserId(userId: string, token: string): Promise<string | null> {
    const paths = [
        `/sessions/${userId}/user`,
        `/sessions/${userId}/profile`,
        `/users/${userId}`,
        `/user/${userId}`,
        `/profiles/${userId}`,
        `/sessions/${userId}`,
        `/public/users/${userId}`,
    ];

    for (const path of paths) {
        try {
            const raw = await apiFetchWithAuthFallback<unknown>(path, { method: "GET", token });
            const rec = (raw ?? {}) as Record<string, unknown>;
            const name = pickDisplayName(
                asString(rec.nickname),
                asString(rec.name),
                asString(rec.username),
                asString(rec.displayName),
                asString(rec.display_name),
                asString(rec.fullName),
                deepFindNickname(rec),
            );
            if (name !== "Unknown") return name;
        } catch {
            // Try next endpoint variant
        }
    }
    return null;
}

/**
 * Recursively searches an object for any key that looks like a display name.
 * Used as a last-resort fallback when the backend uses unexpected field names.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function deepFindNickname(obj: unknown, depth = 0): string | null {
    if (depth > 4 || !obj || typeof obj !== "object") return null;
    const NAME_KEYS = ["nickname", "name", "username", "displayName", "display_name", "nick"];
    for (const key of NAME_KEYS) {
        const val = (obj as Record<string, unknown>)[key];
        if (typeof val === "string" && val.trim()) {
            const trimmed = val.trim();
            if (trimmed.toLowerCase() === "unknown") continue;
            if (UUID_RE.test(trimmed)) continue;
            return trimmed;
        }
    }
    for (const val of Object.values(obj as Record<string, unknown>)) {
        if (val && typeof val === "object" && !Array.isArray(val)) {
            const found = deepFindNickname(val, depth + 1);
            if (found) return found;
        }
    }
    return null;
}

// ─── Accept ───────────────────────────────────────────────────────────────────

export async function acceptRequest(
    requestId: string,
    token?: string,
): Promise<{ ok: true; conversationId?: string }> {
    if (USE_MOCK) {
        mockRequests = mockRequests.map((r) =>
            r.id === requestId ? { ...r, status: "accepted" as const } : r,
        );
        return { ok: true };
    }

    const res = await apiFetchWithAuthFallback<any>(`/requests/${requestId}/accept`, {
        method: "POST",
        token,
    });

    return {
        ok: true,
        conversationId: res?.conversationId ?? res?.conversation?.id ?? res?.conversation?.conversationId,
    };
}

// ─── Decline ──────────────────────────────────────────────────────────────────

export async function declineRequest(requestId: string, token?: string): Promise<{ ok: true }> {
    if (USE_MOCK) {
        mockRequests = mockRequests.map((r) =>
            r.id === requestId ? { ...r, status: "declined" as const } : r,
        );
        return { ok: true };
    }

    await apiFetchWithAuthFallback(`/requests/${requestId}/decline`, {
        method: "POST",
        token,
    });
    return { ok: true };
}
