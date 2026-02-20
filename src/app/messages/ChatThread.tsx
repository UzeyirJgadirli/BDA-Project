"use client";

import type { Message } from "../../types/messages";
import ChatMessageBubble from "./ChatMessageBubble";
import ChatReminder from "./ChatReminder";

export default function ChatThread({
  messages,
  meId,
  bottomRef,
}: {
  messages: Message[];
  meId: string;
  bottomRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    // pb-28 = space so last content is not hidden behind the input
    <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2 space-y-3">
      {messages.map((m) => (
        <ChatMessageBubble key={m.id} message={m} isMine={m.senderId === meId} />
      ))}

      {/* Reminder at the VERY bottom (scroll down to read) */}
      <div className="pt-6">
      </div>

      <div ref={bottomRef} />
    </div>
  );
}
