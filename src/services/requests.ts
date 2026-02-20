export type OnlineUser = {
  id: string;
  nickname: string;
  deskNo?: string;
  lastActiveAt?: string; // ISO or display string later
};

export type ChatRequestStatus = "pending" | "accepted" | "declined";

export type ChatRequest = {
  id: string;
  fromUser: OnlineUser;
  createdAt: string; // display string for now
  status: ChatRequestStatus;
};

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

// ----- MOCK DATA (replace with backend later) -----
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

// ----- Online people -----
export async function getOnlinePeople(): Promise<OnlineUser[]> {
  if (!isBackendReady()) return mockOnline;

  // Later: GET `${API_BASE}/online`
  const res = await fetch(`${API_BASE}/online`, { cache: "no-store" });
  if (!res.ok) throw new Error("Online siyahısı yüklənmədi.");
  return res.json();
}

// ----- Send chat request -----
export async function sendChatRequest(toUserId: string): Promise<{ ok: true }> {
  if (!isBackendReady()) {
    // mock: add to receiver's notifications list (simulate)
    mockRequests = [
      { id: `r${Date.now()}`, fromUser: { id: toUserId, nickname: `user-${toUserId}` }, createdAt: "indi", status: "pending" },
      ...mockRequests,
    ];
    return { ok: true };
  }

  // Later: POST `${API_BASE}/requests`
  const res = await fetch(`${API_BASE}/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toUserId }),
  });
  if (!res.ok) throw new Error("Sorğu göndərilə bilmədi.");
  return { ok: true };
}

// ----- Notifications list -----
export async function getChatRequests(): Promise<ChatRequest[]> {
  if (!isBackendReady()) return mockRequests;

  // Later: GET `${API_BASE}/requests/inbox`
  const res = await fetch(`${API_BASE}/requests/inbox`, { cache: "no-store" });
  if (!res.ok) throw new Error("Bildirişlər yüklənmədi.");
  return res.json();
}

// ----- Accept / Decline -----
export async function acceptRequest(requestId: string): Promise<{ ok: true }> {
  if (!isBackendReady()) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "accepted" } : r
    );
    return { ok: true };
  }

  // Later: POST `${API_BASE}/requests/${requestId}/accept`
  const res = await fetch(`${API_BASE}/requests/${requestId}/accept`, { method: "POST" });
  if (!res.ok) throw new Error("Qəbul etmək alınmadı.");
  return { ok: true };
}

export async function declineRequest(requestId: string): Promise<{ ok: true }> {
  if (!isBackendReady()) {
    mockRequests = mockRequests.map((r) =>
      r.id === requestId ? { ...r, status: "declined" } : r
    );
    return { ok: true };
  }

  // Later: POST `${API_BASE}/requests/${requestId}/decline`
  const res = await fetch(`${API_BASE}/requests/${requestId}/decline`, { method: "POST" });
  if (!res.ok) throw new Error("Rədd etmək alınmadı.");
  return { ok: true };
}
