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
  return apiFetch<ChatRequest[]>("/requests/inbox", { token });
}

// ─── Accept ───────────────────────────────────────────────────────────────────

export async function acceptRequest(
  requestId: string,
  token?: string
): Promise<{ ok: true }> {
  if (USE_MOCK) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "accepted" as const } : r
    );
    return { ok: true };
  }

  await apiFetch(`/requests/${requestId}/accept`, { method: "POST", token });
  return { ok: true };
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

  await apiFetch(`/requests/${requestId}/decline`, { method: "POST", token });
  return { ok: true };
}