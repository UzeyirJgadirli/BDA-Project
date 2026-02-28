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

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

// ----- MOCK DATA -----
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

// ----- Helpers -----
function isBackendReady() {
  return !!API_BASE;
}

function authHeader(token?: string): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ----- Online people -----
export async function getOnlinePeople(): Promise<OnlineUser[]> {
  if (!isBackendReady()) return mockOnline;

  const res = await fetch(`${API_BASE}/online`, { cache: "no-store" });
  if (!res.ok) throw new Error("Online siyahısı yüklənmədi.");
  return res.json();
}

// ----- Send chat request -----
export async function sendChatRequest(
  toUserId: string,
  token?: string
): Promise<{ ok: true }> {
  if (!isBackendReady()) {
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

  const res = await fetch(`${API_BASE}/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(token) },
    body: JSON.stringify({ toUserId }),
  });
  if (!res.ok) throw new Error("Sorğu göndərilə bilmədi.");
  return { ok: true };
}

// ----- Notifications list -----
export async function getChatRequests(token?: string): Promise<ChatRequest[]> {
  if (!isBackendReady()) return mockRequests;

  const res = await fetch(`${API_BASE}/requests/inbox`, {
    cache: "no-store",
    headers: authHeader(token),
  });
  if (!res.ok) throw new Error("Bildirişlər yüklənmədi.");
  return res.json();
}

// ----- Accept / Decline -----
export async function acceptRequest(
  requestId: string,
  token?: string
): Promise<{ ok: true }> {
  if (!isBackendReady()) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "accepted" } : r
    );
    return { ok: true };
  }

  const res = await fetch(`${API_BASE}/requests/${requestId}/accept`, {
    method: "POST",
    headers: authHeader(token),
  });
  if (!res.ok) throw new Error("Qəbul etmək alınmadı.");
  return { ok: true };
}

export async function declineRequest(
  requestId: string,
  token?: string
): Promise<{ ok: true }> {
  if (!isBackendReady()) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "declined" } : r
    );
    return { ok: true };
  }

  const res = await fetch(`${API_BASE}/requests/${requestId}/decline`, {
    method: "POST",
    headers: authHeader(token),
  });
  if (!res.ok) throw new Error("Rədd etmək alınmadı.");
  return { ok: true };
}