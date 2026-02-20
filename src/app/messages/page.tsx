"use client";

import ConversationList from "./ConversationList";

export default function Page() {
  const conversations = [
    { id: "1", title: "huseyn", lastMessage: "Salam! Tanış olaq?", unreadCount: 0 },
    { id: "2", title: "aliss", lastMessage: "8-ci masadayam", unreadCount: 2 },
  ];

  return <ConversationList conversations={conversations as any} />;
}
