"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useChat } from "@/hooks/useChat";
import { getConversations } from "@/services/messages";
import { getToken } from "@/lib/token";
import ChatHeader from "../ChatHeader";
import ChatReminder from "../ChatReminder";
import ChatThread from "../ChatThread";
import ChatInput from "../ChatInput";
import type { Conversation } from "@/types/messages";

export default function ChatPage() {
    const params = useParams();
    const id = String(params.id);

    const { messages, loading, sending, error, onSend, bottomRef, meId, peerName } = useChat(id);

    // Fetch conversation list to get title/presence
    const [conversation, setConversation] = useState<Conversation | null>(null);

    useEffect(() => {
        async function fetchTitle() {
            try {
                const token = getToken();
                if (!token) return;
                const all = await getConversations(token);
                const match = all.find((c) => c.id === id);
                if (match) setConversation(match);
            } catch {
                // non-critical — header will fall back gracefully
            }
        }
        fetchTitle();
    }, [id]);

    // Name saved at accept-time in notifications page — most reliable before any messages arrive
    const [savedPeerName, setSavedPeerName] = useState<string | null>(null);
    useEffect(() => {
        try {
            const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
            setSavedPeerName(peers[id] ?? null);
        } catch {}
    }, [id]);

    const headerTitle =
        peerName ??
        savedPeerName ??
        (conversation?.title !== "Unknown" ? conversation?.title : null) ??
        "Söhbət";
    const headerPresence: "online" | "offline" = conversation?.presence ?? "offline";

    return (
        <div className="fixed inset-0 bg-[#0b0b0d] text-white flex flex-col">
            <ChatHeader title={headerTitle} presence={headerPresence} wsConnected={undefined} />

            <div className="flex-1 overflow-hidden flex flex-col">
                {loading ? (
                    <div className="flex-1 grid place-items-center text-white/70">Yüklənir...</div>
                ) : error ? (
                    <div className="flex-1 p-6 text-red-300">{error}</div>
                ) : (
                    <ChatThread messages={messages} meId={meId} bottomRef={bottomRef} />
                )}
            </div>

            <ChatInput onSend={onSend} disabled={sending} />

            <div className="bg-[#0b0b0d] border-t border-white/10 px-4 py-4 max-h-[30vh] overflow-y-auto">
                <ChatReminder />
            </div>
        </div>
    );
}
