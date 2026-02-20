"use client";

import { useState } from "react";

export default function ChatInput({
  onSend,
  disabled,
}: {
  onSend: (text: string) => void | Promise<void>;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");

  async function submit() {
    const t = text.trim();
    if (!t || disabled) return;
    setText("");
    await onSend(t);
  }

  return (
    <div className="px-3 pb-4 pt-2 bg-[#0b0b0d] border-t border-white/10">
      <div className="flex items-center gap-2 rounded-2xl bg-white/5 border border-white/10 px-2 py-2">
        <button
          className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center text-white/70"
          type="button"
          aria-label="Emoji"
        >
          ☺
        </button>

        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="olar"
          className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-white/40 px-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />

        <button
          className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center text-white/70"
          type="button"
          aria-label="Attach"
        >
          ✎
        </button>

        <button
          onClick={submit}
          disabled={disabled || !text.trim()}
          className="h-10 w-10 rounded-xl bg-yellow-400 grid place-items-center text-black disabled:opacity-60"
          type="button"
          aria-label="Send"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
