"use client";

import { useParams } from "next/navigation";
import { useChat } from "@/hooks/useChat";
import ChatHeader from "../ChatHeader";
import ChatReminder from "../ChatReminder";
import ChatThread from "../ChatThread";
import ChatInput from "../ChatInput";
import { getToken } from "@/services/auth";

export default function ChatPage() {
  const params = useParams();
  const id = String(params.id);

  const token =
    typeof window !== "undefined" ? getToken() || undefined : undefined;

  const { messages, loading, sending, error, onSend, bottomRef, meId } =
    useChat(id, token);

  return (
  <div className="fixed inset-0 bg-[#0b0b0d] text-white flex flex-col">
    <ChatHeader title={`chat ${id}`} presence="online" />

    <div className="flex-1 overflow-hidden flex flex-col">
      {loading ? (
        <div className="flex-1 grid place-items-center text-white/70">
          Yüklənir...
        </div>
      ) : error ? (
        <div className="flex-1 p-6 text-red-300">{error}</div>
      ) : (
        <ChatThread
          messages={messages}
          meId={meId}
          bottomRef={bottomRef}
        />
      )}
    </div>

    <ChatInput onSend={onSend} disabled={sending} />

    {/* ✅ REMINDER BELOW INPUT */}
    <div className="bg-[#0b0b0d] border-t border-white/10 px-4 py-4 max-h-[30vh] overflow-y-auto">
      <ChatReminder />
    </div>
  </div>
);


}
