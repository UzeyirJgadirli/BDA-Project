import { apiFetch } from "@/lib/api";
import type {
  Conversation,
  Message,
  Paginated,
  SendMessagePayload,
} from "@/types/messages";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";
/**
 * Recursively searches an object for any key that looks like a display name.
 * Last-resort fallback when the backend uses unexpected field names.
 */
function deepFindNickname(obj: unknown, depth = 0): string | null {
  if (depth > 4 || !obj || typeof obj !== "object") return null;
  const NAME_KEYS = ["nickname", "name", "username", "displayName", "display_name", "nick"];
  for (const key of NAME_KEYS) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "string" && val.trim() && val.toLowerCase() !== "unknown") {
      return val.trim();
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

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return String(value);
  return null;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function normalizeConversation(raw: any): Conversation | null {
  // Always log in dev so we can see the exact field names the backend uses
  if (process.env.NODE_ENV !== "production") {
    console.debug("[normalizeConversation] raw:", JSON.stringify(raw));
  }

  const id =
    asString(raw?.id) ??
    asString(raw?.conversationId) ??
    asString(raw?._id) ??
    asString(raw?.chatId) ??
    asString(raw?.matchId);

  if (!id) return null;

  const title =
    asString(raw?.title) ??
    asString(raw?.name) ??
    asString(raw?.nickname) ??
    asString(raw?.otherUser?.nickname) ??
    asString(raw?.otherUser?.name) ??
    asString(raw?.peer?.nickname) ??
    asString(raw?.peer?.name) ??
    asString(raw?.partner?.nickname) ??
    asString(raw?.partner?.name) ??
    asString(raw?.user?.nickname) ??
    asString(raw?.receiver?.nickname) ??
    asString(raw?.participants?.[0]?.nickname) ??
    asString(raw?.otherNickname) ??
    asString(raw?.peerNickname) ??
    pickPeerFromParticipants(raw) ??
    lookupPendingPeerName(raw) ??
    deepFindNickname(raw) ??
    "Unknown";

  const presence =
    raw?.presence === "online" ||
    raw?.online === true ||
    raw?.isOnline === true ||
    raw?.otherUser?.online === true ||
    raw?.otherUser?.presence === "online" ||
    raw?.peer?.online === true ||
    raw?.peer?.presence === "online" ||
    raw?.partner?.online === true ||
    raw?.status === "online"
      ? "online"
      : "offline";

  const lastMessage =
    asString(raw?.lastMessage) ??
    asString(raw?.last_message) ??
    asString(raw?.preview) ??
    asString(raw?.latestMessage?.text) ??
    undefined;

  const lastAt =
    asString(raw?.lastAt) ??
    asString(raw?.updatedAt) ??
    asString(raw?.lastMessageAt) ??
    asString(raw?.latestMessage?.createdAt) ??
    undefined;

  const unreadCount =
    asNumber(raw?.unreadCount) ?? asNumber(raw?.unread_count) ?? 0;

  // Extract peer's session/user ID
  const peerId = extractPeerId(raw);

  // Cache peer's profile data (instagram, bio) so the profile page can use it
  if (peerId && typeof window !== "undefined") {
    try {
      const peerSources = [raw?.otherUser, raw?.peer, raw?.partner, raw?.user, raw].filter(
        (s) => s && typeof s === "object",
      );
      for (const src of peerSources) {
        const ig = asString(src?.instagram) ?? asString(src?.ig) ?? null;
        const bio = asString(src?.bio) ?? asString(src?.about) ?? null;
        if (ig || bio) {
          const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");
          const existing = profiles[peerId] || {};
          profiles[peerId] = {
            nickname: existing.nickname || title || "",
            instagram: ig ? ig.replace(/^@/, "") : (existing.instagram || ""),
            bio: bio || existing.bio || "",
            tableNo: existing.tableNo || "",
          };
          localStorage.setItem("pending_peer_profiles", JSON.stringify(profiles));
          break;
        }
      }
    } catch {}
  }

  return {
    id,
    title,
    presence,
    lastMessage,
    lastAt,
    unreadCount,
    avatarUrl: asString(raw?.avatarUrl) ?? asString(raw?.avatar) ?? null,
    peerId,
  };
}

function normalizeMessage(raw: any, fallbackConversationId: string): Message | null {
  const id =
    asString(raw?.id) ?? asString(raw?.messageId) ?? asString(raw?._id);
  const text =
    asString(raw?.text) ?? asString(raw?.content) ?? asString(raw?.message);

  if (!id || !text) return null;

  // Debug: log the raw shape so we can confirm the senderId field name
  if (process.env.NODE_ENV !== "production") {
    console.debug("[normalizeMessage] raw:", JSON.stringify(raw));
  }

  return {
    id,
    conversationId:
      asString(raw?.conversationId) ??
      asString(raw?.conversation_id) ??
      fallbackConversationId,
    senderId:
      asString(raw?.senderId) ??
      asString(raw?.sender_id) ??
      asString(raw?.sender?.id) ??
      asString(raw?.sessionId) ??
      asString(raw?.session_id) ??
      asString(raw?.fromUserId) ??
      asString(raw?.fromSessionId) ??
      asString(raw?.userId) ??
      asString(raw?.user_id) ??
      "unknown",
    senderName:
      asString(raw?.senderName) ??
      asString(raw?.sender?.nickname) ??
      asString(raw?.fromUser?.nickname) ??
      undefined,
    text,
    createdAt:
      asString(raw?.createdAt) ??
      asString(raw?.created_at) ??
      asString(raw?.timestamp) ??
      new Date().toISOString(),
  };
}

function normalizeConversationListResponse(data: unknown): Conversation[] {
  const root = data as any;
  const list = Array.isArray(root)
    ? root
    : Array.isArray(root?.items)
      ? root.items
      : Array.isArray(root?.data)
        ? root.data
        : Array.isArray(root?.conversations)
          ? root.conversations
          : [];

  return list
    .map((item: any) => normalizeConversation(item))
    .filter((item: Conversation | null): item is Conversation => item !== null);
}

function normalizeMessagesResponse(
  data: unknown,
  conversationId: string
): Paginated<Message> {
  const root = data as any;
  const list = Array.isArray(root)
    ? root
    : Array.isArray(root?.items)
      ? root.items
      : Array.isArray(root?.data)
        ? root.data
        : Array.isArray(root?.messages)
          ? root.messages
          : [];

  const items = list
    .map((item: any) => normalizeMessage(item, conversationId))
    .filter((item: Message | null): item is Message => item !== null);

  return {
    items,
    nextCursor: asString(root?.nextCursor) ?? asString(root?.cursor) ?? null,
  };
}

const mockConversations: Conversation[] = [
  {
    id: "1",
    title: "huseyn",
    presence: "online",
    lastMessage: "Vaxtim azdir, ise gedirem. Instami versen, ordan davam edek?",
    lastAt: new Date().toISOString(),
    unreadCount: 0,
  },
  {
    id: "2",
    title: "aliss",
    presence: "online",
    lastMessage: "8-ci masadayam",
    lastAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
    unreadCount: 2,
  },
];

const mockMessages: Record<string, Message[]> = {
  "1": [
    {
      id: "m1",
      conversationId: "1",
      senderId: "other",
      senderName: "huseyn",
      text: "Salam! Tanis olaq?",
      createdAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
    },
    {
      id: "m2",
      conversationId: "1",
      senderId: "other",
      senderName: "huseyn",
      text: "8-ci masadayam",
      createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
    {
      id: "m3",
      conversationId: "1",
      senderId: "me",
      senderName: "Me",
      text: "Salam! Yazdigin ucun tesekkur edirem, tanis ola bilerik",
      createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    },
    {
      id: "m4",
      conversationId: "1",
      senderId: "other",
      senderName: "huseyn",
      text: "Vaxtim azdir, ise gedirem. Instami versen, ordan davam edek?",
      createdAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
    },
  ],
  "2": [
    {
      id: "m5",
      conversationId: "2",
      senderId: "other",
      senderName: "aliss",
      text: "Salam! Tanis olaq?",
      createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
    {
      id: "m6",
      conversationId: "2",
      senderId: "other",
      senderName: "aliss",
      text: "8-ci masadayam",
      createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
    },
    {
      id: "m7",
      conversationId: "2",
      senderId: "me",
      senderName: "Me",
      text: "Salam! Yazdigin ucun tesekkur edirem, tanis ola bilerik",
      createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    },
  ],
};

export async function getConversations(token?: string): Promise<Conversation[]> {
  if (USE_MOCK) return mockConversations;
  const data = await apiFetch<unknown>("/conversations", { token });
  return normalizeConversationListResponse(data);
}

export async function getMessages(
  conversationId: string,
  token?: string,
  cursor?: string
): Promise<Paginated<Message>> {
  if (USE_MOCK) {
    const items = mockMessages[conversationId] ?? [];
    return { items, nextCursor: null };
  }

  if (!conversationId || conversationId === "undefined" || conversationId === "null") {
    throw new Error("Invalid conversation id.");
  }

  const q = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const data = await apiFetch<unknown>(
    `/conversations/${conversationId}/messages${q}`,
    { token }
  );
  return normalizeMessagesResponse(data, conversationId);
}

export async function sendMessage(
  payload: SendMessagePayload,
  token?: string
): Promise<Message> {
  const normalizedText = payload.text.trim();

  if (USE_MOCK) {
    const msg: Message = {
      id: `mock-${Math.random().toString(16).slice(2)}`,
      conversationId: payload.conversationId,
      senderId: "me",
      senderName: "Me",
      text: normalizedText,
      createdAt: new Date().toISOString(),
    };
    mockMessages[payload.conversationId] = [
      ...(mockMessages[payload.conversationId] ?? []),
      msg,
    ];
    return msg;
  }

  if (
    !payload.conversationId ||
    payload.conversationId === "undefined" ||
    payload.conversationId === "null"
  ) {
    throw new Error("Invalid conversation id.");
  }
  if (!normalizedText) {
    throw new Error("Message cannot be empty.");
  }

  const data = await apiFetch<unknown>(
    `/conversations/${payload.conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        content: normalizedText,
      }),
      token,
    }
  );

  const normalized = normalizeMessage(data as any, payload.conversationId);

  // Backend returned 204, empty body, or a non-standard shape — synthesize a
  // local message from the request payload so the optimistic bubble can be
  // confirmed without crashing. The WebSocket will deliver the real object.
  if (!normalized) {
    return {
      id: `sent-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      conversationId: payload.conversationId,
      senderId: "me",
      text: payload.text,
      createdAt: new Date().toISOString(),
    };
  }

  return normalized;
}

function extractPeerId(raw: any): string | null {
  const meId = getMeIdFromStorage();

  // Direct "other user" ID fields
  const direct =
    asString(raw?.otherUserId) ??
    asString(raw?.otherSessionId) ??
    asString(raw?.peerSessionId) ??
    asString(raw?.peerId) ??
    asString(raw?.partnerId) ??
    asString(raw?.otherUser?.id) ??
    asString(raw?.otherUser?.sessionId) ??
    asString(raw?.peer?.id) ??
    asString(raw?.peer?.sessionId) ??
    asString(raw?.partner?.id) ??
    asString(raw?.partner?.sessionId) ??
    null;
  if (direct) return direct;

  // From participants array — find the one that isn't me
  const parts = raw?.participants ?? raw?.members ?? raw?.users;
  if (Array.isArray(parts)) {
    for (const p of parts) {
      const pid = String(p?.id ?? p?.sessionId ?? p?.userId ?? (typeof p === "string" ? p : ""));
      if (pid && pid !== String(meId)) return pid;
    }
  }
  return null;
}

function getMeIdFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    // Prefer your existing helper if available, but services.ts can read localStorage too
    const userSession = JSON.parse(localStorage.getItem("userSession") || "{}");
    return (
      String(userSession?.user?.id ?? "") ||
      String(userSession?.user?.sessionId ?? "") ||
      null
    );
  } catch {
    return null;
  }
}

function pickPeerFromParticipants(raw: any): string | null {
  const meId = getMeIdFromStorage();
  const parts = raw?.participants ?? raw?.members ?? raw?.users;

  if (!Array.isArray(parts) || !parts.length) return null;

  // participants may be objects or ids
  const peer =
    parts.find((p: any) => {
      const pid = String(p?.id ?? p?.sessionId ?? p?.userId ?? p);
      return pid && pid !== String(meId);
    }) ?? parts[0];

  // Try common name fields
  return (
    asString(peer?.nickname) ??
    asString(peer?.name) ??
    asString(peer?.username) ??
    asString(peer?.displayName) ??
    asString(peer?.display_name) ??
    null
  );
}

/**
 * Tries to resolve a peer name from the `pending_peer_names` localStorage map.
 * This map is populated by the match page when the sender selects a user.
 * If found, also copies the resolved name into `peer_names[conversationId]`
 * so downstream components (ConversationList, ChatPage) can use it directly.
 */
function lookupPendingPeerName(raw: any): string | null {
  if (typeof window === "undefined") return null;
  try {
    const pending = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
    if (!Object.keys(pending).length) return null;

    const meId = getMeIdFromStorage();
    const convId =
      asString(raw?.id) ??
      asString(raw?.conversationId) ??
      asString(raw?._id) ??
      asString(raw?.chatId);

    // Helper: when we find a match, also persist to peer_names for future use
    const persistAndReturn = (name: string): string => {
      if (convId) {
        try {
          const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
          peers[convId] = name;
          localStorage.setItem("peer_names", JSON.stringify(peers));
        } catch {}
      }
      return name;
    };

    // 1) Check participants array
    const parts = raw?.participants ?? raw?.members ?? raw?.users;
    if (Array.isArray(parts)) {
      for (const p of parts) {
        const pid = String(p?.id ?? p?.sessionId ?? p?.userId ?? p);
        if (pid && pid !== String(meId) && pending[pid]) {
          return persistAndReturn(pending[pid]);
        }
      }
    }

    // 2) Check direct "other user" ID fields
    const candidateIds = [
      raw?.otherUserId, raw?.otherSessionId, raw?.peerSessionId,
      raw?.partnerId, raw?.partnerSessionId,
      raw?.otherUser?.id, raw?.otherUser?.sessionId,
      raw?.peer?.id, raw?.peer?.sessionId,
      raw?.partner?.id, raw?.partner?.sessionId,
      raw?.toSessionId, raw?.toUserId,
      raw?.receiverId, raw?.receiverSessionId,
    ];
    for (const cid of candidateIds) {
      const id = asString(cid);
      if (id && pending[id]) {
        return persistAndReturn(pending[id]);
      }
    }
  } catch {}
  return null;
}

