"use client";

import type { RefObject } from "react";
import type { Message } from "@/types/messages";
import ChatMessageBubble from "./ChatMessageBubble";

export default function ChatThread({
  messages,
  meId,
  bottomRef,
}: {
  messages: Message[];
  meId: string;
  bottomRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2 space-y-3">
      {messages.map((m) => (
        <ChatMessageBubble key={m.id} message={m} isMine={m.senderId === meId} />
      ))}

      <div ref={bottomRef} />
    </div>
  );
}