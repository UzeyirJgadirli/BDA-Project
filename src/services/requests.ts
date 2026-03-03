import { apiFetch } from "@/lib/api";

export type OnlineUser = {
  id: string;
  nickname: string;
  deskNo?: string;
  lastActiveAt?: string;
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
  options: RequestInit & { token?: string } = {}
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
  return apiFetch<OnlineUser[]>("/online", { token });
}

// ─── Send chat request ────────────────────────────────────────────────────────

export async function sendChatRequest(
  toUserId: string,
  token?: string
): Promise<{ ok: true }> {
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

  await apiFetch("/requests", {
    method: "POST",
    body: JSON.stringify({ toUserId }),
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
  return normalizeChatRequests(raw);
}

function normalizeChatRequests(raw: unknown[]): ChatRequest[] {
  return (Array.isArray(raw) ? raw : []).map((item, index) => {
    const rec = (item ?? {}) as Record<string, unknown>;

    const fromUserRaw = (rec.fromUser ?? rec.from ?? rec.user ?? {}) as Record<string, unknown>;
    const fromUserId = asString(fromUserRaw.id) || `u-${index}`;
    const fromUserNickname = asString(fromUserRaw.nickname) || asString(fromUserRaw.name) || "unknown";

    const createdAt =
      asString(rec.createdAt) || asString(rec.created_at) || new Date(0).toISOString();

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
      },
    };
  });
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

// ─── Accept ───────────────────────────────────────────────────────────────────

export async function acceptRequest(
  requestId: string,
  token?: string
): Promise<{ ok: true; conversationId?: string }> {
  if (USE_MOCK) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "accepted" as const } : r
    );
    return { ok: true };
  }

  const res = await apiFetchWithAuthFallback<any>(`/requests/${requestId}/accept`, {
    method: "POST",
    token,
  });

  return {
    ok: true,
    conversationId:
      res?.conversationId ??
      res?.conversation?.id ??
      res?.conversation?.conversationId,
  };
}

// ─── Decline ──────────────────────────────────────────────────────────────────

export async function declineRequest(
  requestId: string,
  token?: string
): Promise<{ ok: true }> {
  if (USE_MOCK) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "declined" as const } : r
    );
    return { ok: true };
  }

  await apiFetchWithAuthFallback(`/requests/${requestId}/decline`, {
    method: "POST",
    token,
  });
  return { ok: true };
}
