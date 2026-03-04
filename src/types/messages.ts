export type UserPresence = "online" | "offline";

/** Optimistic send state attached to locally-created messages. */
export type MessageStatus = "sending" | "sent" | "failed";

export type Conversation = {
  id: string;
  title: string;          // e.g. "huseyn"
  presence?: UserPresence;
  lastMessage?: string;
  lastAt?: string;        // ISO
  unreadCount?: number;
  avatarUrl?: string | null;
  /** Session / user ID of the other person in the conversation. */
  peerId?: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  text: string;
  createdAt: string;      // ISO
  /** Optimistic status – only present on locally-created messages. */
  status?: MessageStatus;
};

export type Paginated<T> = {
  items: T[];
  nextCursor?: string | null;
};

export type SendMessagePayload = {
  conversationId: string;
  text: string;
};
