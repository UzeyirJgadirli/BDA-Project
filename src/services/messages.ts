import { apiFetch } from "@/lib/api";
import type {
  Conversation,
  Message,
  Paginated,
  SendMessagePayload,
} from "@/types/messages";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockConversations: Conversation[] = [
  {
    id: "1",
    title: "huseyn",
    presence: "online",
    lastMessage: "Vaxtım azdır, işə gedirəm. İnstamı versən, ordan davam edək?",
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
      text: "Salam! Tanış olaq?",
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
      text: "Salam! Yazdığın üçün təşəkkür edirəm, tanış ola bilərik",
      createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    },
    {
      id: "m4",
      conversationId: "1",
      senderId: "other",
      senderName: "huseyn",
      text: "Vaxtım azdır, işə gedirəm. İnstamı versən, ordan davam edək?",
      createdAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
    },
  ],
  "2": [
    {
      id: "m5",
      conversationId: "2",
      senderId: "other",
      senderName: "aliss",
      text: "Salam! Tanış olaq?",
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
      text: "Salam! Yazdığın üçün təşəkkür edirəm, tanış ola bilərik",
      createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    },
  ],
};

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getConversations(token?: string): Promise<Conversation[]> {
  if (USE_MOCK) return mockConversations;
  return apiFetch<Conversation[]>("/conversations", { token });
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

  const q = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return apiFetch<Paginated<Message>>(
    `/conversations/${conversationId}/messages${q}`,
    { token }
  );
}

export async function sendMessage(
  payload: SendMessagePayload,
  token?: string
): Promise<Message> {
  if (USE_MOCK) {
    const msg: Message = {
      id: `mock-${Math.random().toString(16).slice(2)}`,
      conversationId: payload.conversationId,
      senderId: "me",
      senderName: "Me",
      text: payload.text,
      createdAt: new Date().toISOString(),
    };
    mockMessages[payload.conversationId] = [
      ...(mockMessages[payload.conversationId] ?? []),
      msg,
    ];
    return msg;
  }

  // ✅ Fixed: use the correct REST endpoint  POST /conversations/:id/messages
  return apiFetch<Message>(
    `/conversations/${payload.conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ text: payload.text }),
      token,
    }
  );
}