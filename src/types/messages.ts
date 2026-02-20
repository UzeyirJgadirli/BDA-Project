export type UserPresence = "online" | "offline";

export type Conversation = {
  id: string;
  title: string;          // e.g. "huseyn"
  presence?: UserPresence;
  lastMessage?: string;
  lastAt?: string;        // ISO
  unreadCount?: number;
  avatarUrl?: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  text: string;
  createdAt: string;      // ISO
};

export type Paginated<T> = {
  items: T[];
  nextCursor?: string | null;
};

export type SendMessagePayload = {
  conversationId: string;
  text: string;
};
