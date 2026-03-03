"use client";

import type { Message } from "@/types/messages";

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("az", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function ChatMessageBubble({
  message,
  isMine,
}: {
  message: Message;
  isMine: boolean;
}) {
  const isFailed = message.status === "failed";
  const isSending = message.status === "sending";

  return (
    <div className={`w-full flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isMine
            ? isFailed
              ? "bg-red-500/80 text-white rounded-br-md"
              : "bg-yellow-400 text-black rounded-br-md"
            : "bg-white/10 text-white rounded-bl-md",
          isSending ? "opacity-60" : "",
        ].join(" ")}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>

        {/* Timestamp + delivery tick */}
        <div
          className={`mt-1 flex items-center gap-1 ${
            isMine ? "justify-end text-black/50" : "justify-end text-white/40"
          } text-[10px] select-none`}
        >
          <span>{formatTime(message.createdAt)}</span>
          {isMine && (
            <span aria-label={isFailed ? "Failed" : isSending ? "Sending" : "Sent"}>
              {isFailed ? "✕" : isSending ? "○" : "✓"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
