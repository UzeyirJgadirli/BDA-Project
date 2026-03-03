"use client";

import type { RefObject } from "react";
import type { Message } from "@/types/messages";
import ChatMessageBubble from "./ChatMessageBubble";

/** Animated three-dot typing indicator bubble. */
function TypingBubble() {
  return (
    <div className="w-full flex justify-start">
      <div className="max-w-[78%] rounded-2xl rounded-bl-md px-4 py-3 bg-white/10 text-white">
        <div className="flex items-center gap-1 h-4">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-white/60 animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ChatThread({
  messages,
  meId,
  typingUsers,
  bottomRef,
}: {
  messages: Message[];
  meId: string;
  typingUsers?: string[];
  bottomRef: RefObject<HTMLDivElement | null>;
}) {
  const someoneTyping = (typingUsers?.length ?? 0) > 0;

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2 space-y-3">
      {messages.map((m) => (
        <ChatMessageBubble key={m.id} message={m} isMine={String(m.senderId) === String(meId)} />
      ))}

      {someoneTyping && <TypingBubble />}

      <div ref={bottomRef} />
    </div>
  );
}