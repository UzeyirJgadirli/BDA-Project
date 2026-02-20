"use client";

import { useConversations } from "@/hooks/useConversations";
import ConversationList from "./ConversationList";

export default function MessagesClient() {
  const { items, loading, error } = useConversations();

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#0b0b0d] text-white grid place-items-center">
        Yüklənir...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[100dvh] bg-[#0b0b0d] text-white p-6">
        <p className="text-red-400 font-semibold">Xəta:</p>
        <p className="text-white/70 mt-1">{error}</p>
      </div>
    );
  }

  return <ConversationList conversations={items} />;
}
