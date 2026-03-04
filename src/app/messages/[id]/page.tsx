"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useChat } from "@/hooks/useChat";
import { getConversations } from "@/services/messages";
import { getOnlineUsers } from "@/services/index";
import { getToken } from "@/lib/token";
import ChatHeader from "../ChatHeader";
import ChatReminder from "../ChatReminder";
import ChatThread from "../ChatThread";
import ChatInput from "../ChatInput";
import type { Conversation } from "@/types/messages";

export default function ChatPage() {
    const params = useParams();
    const id = String(params.id);

    const { messages, loading, sending, error, onSend, bottomRef, meId, peerName, peerId: chatPeerId, peerOnline, setPeerOnline, connected, mySentCount, limitReached, showWarning, remainingMessages } = useChat(id);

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

    // ─── REST-based presence polling using online-users endpoint ──────────────
    const presenceTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    // Resolve the effective peerId (from useChat messages OR from conversation metadata)
    const effectivePeerId = chatPeerId ?? conversation?.peerId ?? null;

    const pollPresence = useCallback(async () => {
        try {
            const token = getToken();
            if (!token || !effectivePeerId) return;

            // Read venueId from localStorage
            let venueId = "";
            try {
                const raw = localStorage.getItem("userSession");
                if (raw) {
                    const parsed = JSON.parse(raw);
                    venueId = parsed?.user?.venueId ?? parsed?.venueId ?? "";
                }
            } catch {}
            if (!venueId) return;

            const onlineUsers = await getOnlineUsers(venueId, token);
            const isOnline = onlineUsers.some(
                (u) => u.sessionId === effectivePeerId || u.userId === effectivePeerId
            );
            setPeerOnline(isOnline);
        } catch {
            // non-critical
        }
    }, [effectivePeerId, setPeerOnline]);

    useEffect(() => {
        if (presenceTimer.current) clearInterval(presenceTimer.current);

        // Poll immediately, then every 5 seconds
        pollPresence();
        presenceTimer.current = setInterval(pollPresence, 5_000);

        return () => {
            if (presenceTimer.current) {
                clearInterval(presenceTimer.current);
                presenceTimer.current = null;
            }
        };
    }, [pollPresence]);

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
    const headerPresence: "online" | "offline" = peerOnline ? "online" : "offline";
    const headerPeerId = chatPeerId ?? conversation?.peerId ?? null;

    // Filter out internal limit-reached error so it doesn't show as raw text
    const displayError = error && error !== "MESSAGE_LIMIT_REACHED" ? error : null;

    return (
        <div className="fixed inset-0 bg-[#0b0b0d] text-white flex flex-col">
            <ChatHeader title={headerTitle} presence={headerPresence} wsConnected={connected ?? undefined} peerId={headerPeerId} />

            {/* Message limit notifications */}
            {limitReached && (
                <div className="mx-4 mt-2 rounded-xl bg-red-500/20 border border-red-500/40 px-4 py-3 text-sm text-red-300 text-center">
                    ⚠️ You reached your limit. No more messaging is allowed in this conversation.
                </div>
            )}
            {showWarning && !limitReached && (
                <div className="mx-4 mt-2 rounded-xl bg-yellow-500/20 border border-yellow-500/40 px-4 py-3 text-sm text-yellow-300 text-center">
                    ⚠️ You have already sent {mySentCount} messages. The remaining number of messages you are allowed to send is {remainingMessages}.
                </div>
            )}

            <div className="flex-1 overflow-hidden flex flex-col">
                {loading ? (
                    <div className="flex-1 grid place-items-center text-white/70">Yüklənir...</div>
                ) : displayError ? (
                    <div className="flex-1 p-6 text-red-300">{displayError}</div>
                ) : (
                    <ChatThread messages={messages} meId={meId} bottomRef={bottomRef} />
                )}
            </div>

            <ChatInput onSend={onSend} disabled={sending || limitReached} />

            <div className="bg-[#0b0b0d] border-t border-white/10 px-4 py-4 max-h-[30vh] overflow-y-auto">
                <ChatReminder />
            </div>
        </div>
    );
}
