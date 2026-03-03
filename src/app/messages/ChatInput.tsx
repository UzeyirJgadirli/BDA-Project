"use client";

import { useEffect, useRef, useState } from "react";

const EMOJIS = [
  "😀","😁","😂","🤣","😊","😍","😘","😎","🤔","😴",
  "😢","😭","😡","🤯","👍","👎","👏","🙏","💪","🔥",
  "❤️","💛","💚","💙","💜","✨","🎉","✅","❌","💬",
];

export default function ChatInput({
  onSend,
  onTyping,
  disabled,
}: {
  onSend: (text: string) => void | Promise<void>;
  /** Called when the user is typing (debounced upstream). */
  onTyping?: () => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [openEmoji, setOpenEmoji] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function submit() {
    const t = text.trim();
    if (!t || disabled) return;
    setText("");
    setOpenEmoji(false);
    try {
      await onSend(t);
    } catch {
      // onSend handles its own errors internally; this catches any unexpected throw
      // so it never becomes an unhandled promise rejection that crashes the page
    }
  }

  function addEmoji(e: string) {
    setText((prev) => prev + e);
    // keep focus so user can continue typing
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  // close emoji picker when clicking outside
  useEffect(() => {
    function onDocMouseDown(ev: MouseEvent) {
      if (!openEmoji) return;
      const el = wrapperRef.current;
      if (!el) return;
      if (ev.target instanceof Node && !el.contains(ev.target)) {
        setOpenEmoji(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [openEmoji]);

  return (
    <div className="px-3 pb-4 pt-2 bg-[#0b0b0d] border-t border-white/10">
      <div
        ref={wrapperRef}
        className="relative flex items-center gap-2 rounded-2xl bg-white/5 border border-white/10 px-2 py-2"
      >
        {/* Emoji button */}
        <button
          className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center text-white/70 hover:bg-white/10"
          type="button"
          aria-label="Emoji"
          onClick={() => setOpenEmoji((v) => !v)}
        >
          ☺
        </button>

        {/* Emoji picker popover */}
        {openEmoji && (
          <div className="absolute bottom-14 left-2 z-50 w-64 rounded-2xl border border-white/10 bg-[#121217] shadow-xl p-3">
            <div className="text-xs text-white/60 mb-2">Emojilər</div>
            <div className="grid grid-cols-10 gap-1">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 grid place-items-center text-lg"
                  onClick={() => addEmoji(e)}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onTyping?.();
          }}
          placeholder="Mesaj yaz..."
          className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-white/40 px-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />

        {/* Attach (still placeholder) */}
        <button
          className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center text-white/70 hover:bg-white/10"
          type="button"
          aria-label="Attach"
        >
          ✎
        </button>

        {/* Send */}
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