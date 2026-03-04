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

    const { messages, loading, sending, error, onSend, bottomRef, meId, peerName, peerId: chatPeerId } = useChat(id);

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
            // Check peer_names first (set by receiver on accept or resolved from pending)
            const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
            if (peers[id]) {
                setSavedPeerName(peers[id]);
                return;
            }
            // Fallback: check pending_peer_names (set by sender when selecting a user)
            // and try to match via conversation participants from the API response
            // (normalizeConversation should have already copied to peer_names, but just in case)
            const pending = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
            const pendingNames = Object.values(pending) as string[];
            if (pendingNames.length === 1) {
                // If there's only one pending peer, it's very likely the one for this conversation
                setSavedPeerName(pendingNames[0]);
            }
        } catch {}
    }, [id]);

    const headerTitle =
        peerName ??
        savedPeerName ??
        (conversation?.title !== "Unknown" ? conversation?.title : null) ??
        "Söhbət";
    const headerPresence: "online" | "offline" = conversation?.presence ?? "offline";
    const headerPeerId = chatPeerId ?? conversation?.peerId ?? null;

    return (
        <div className="fixed inset-0 bg-[#0b0b0d] text-white flex flex-col">
            <ChatHeader title={headerTitle} presence={headerPresence} wsConnected={undefined} peerId={headerPeerId} />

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
