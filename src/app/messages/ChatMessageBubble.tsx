"use client";

import type { Message } from "@/types/messages";

export default function ChatMessageBubble({
  message,
  isMine,
}: {
  message: Message;
  isMine: boolean;
}) {
  return (
    <div className={`w-full flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isMine
            ? "bg-[#2fd36f] text-black rounded-br-md"
            : "bg-white/10 text-white rounded-bl-md",
        ].join(" ")}
      >
        {message.text}
      </div>
    </div>
  );
}
