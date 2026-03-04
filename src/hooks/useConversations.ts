"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Conversation } from "@/types/messages";
import { getConversations } from "@/services/messages";
import { getToken } from "@/lib/token";
import { getSocket } from "@/lib/socket";

/** Poll interval when WS is not connected (ms). */
const CONV_POLL_INTERVAL_MS = 6_000;

export function useConversations() {
    const [items, setItems] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [wsConnected, setWsConnected] = useState(false);
    const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
    const router = useRouter();

    const refresh = useCallback(
        async (silent = false) => {
            if (!silent) setLoading(true);
            setError(null);

            try {
                const token = getToken();
                if (!token) {
                    router.push("/");
                    return;
                }
                const data = await getConversations(token);
                setItems(data);
            } catch (e: any) {
                if (!silent) setError(e?.message || "Failed to load conversations");
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [router],
    );

    useEffect(() => {
        refresh();
    }, [refresh]);

    // ─── WebSocket realtime ───────────────────────────────────────────────────

    useEffect(() => {
        const token = getToken();
        if (!token) return;

        const socket = getSocket();
        socket.connect(token);

        function onNewMessage(data: unknown) {
            const raw = data as any;
            const msg = raw?.data ?? raw?.message ?? raw;
            const convId = String(msg?.conversationId ?? msg?.conversation_id ?? msg?.chatId ?? "");
            if (!convId) return;

            const text = String(msg?.text ?? msg?.content ?? "");
            const lastAt = msg?.createdAt ?? msg?.created_at ?? new Date().toISOString();

            setItems((prev) => {
                const exists = prev.some((c) => c.id === convId);
                if (!exists) {
                    // New conversation we don't have yet — trigger a full refresh
                    refresh(true);
                    return prev;
                }
                return prev.map((c) => (c.id === convId ? { ...c, lastMessage: text, lastAt } : c));
            });
        }

        function onConversationUpdated(data: unknown) {
            const raw = data as any;
            const conv = raw?.data ?? raw?.conversation ?? raw;
            if (!conv?.id) return;
            setItems((prev) => prev.map((c) => (c.id === String(conv.id) ? { ...c, ...conv } : c)));
        }

        function onPresence(data: unknown) {
            const raw = data as any;
            const userId = String(raw?.userId ?? raw?.user_id ?? raw?.senderId ?? "");
            const status: "online" | "offline" =
                raw?.status === "online" || raw?.online === true ? "online" : "offline";
            if (!userId) return;

            setItems((prev) => prev.map((c) => (c.id === userId ? { ...c, presence: status } : c)));
        }

        function onConnected() {
            setWsConnected(true);
            refresh(true);
        }

        function onDisconnected() {
            setWsConnected(false);
        }

        socket.on("_connected", onConnected);
        socket.on("_disconnected", onDisconnected);
        socket.on("message", onNewMessage);
        socket.on("new_message", onNewMessage);
        socket.on("chat_message", onNewMessage);
        socket.on("conversation_updated", onConversationUpdated);
        socket.on("presence", onPresence);
        // When the other party accepts a request, the backend may emit these events
        function onRequestAccepted() { refresh(true); }
        socket.on("request_accepted", onRequestAccepted);
        socket.on("match_accepted", onRequestAccepted);
        socket.on("conversation_created", onRequestAccepted);
        socket.on("new_conversation", onRequestAccepted);

        if (socket.connected) onConnected();

        return () => {
            socket.off("_connected", onConnected);
            socket.off("_disconnected", onDisconnected);
            socket.off("message", onNewMessage);
            socket.off("new_message", onNewMessage);
            socket.off("chat_message", onNewMessage);
            socket.off("conversation_updated", onConversationUpdated);
            socket.off("presence", onPresence);
            socket.off("request_accepted", onRequestAccepted);
            socket.off("match_accepted", onRequestAccepted);
            socket.off("conversation_created", onRequestAccepted);
            socket.off("new_conversation", onRequestAccepted);
        };
    }, [refresh]);

    // ─── Polling fallback when WS is not connected ────────────────────────────

    useEffect(() => {
        if (pollTimer.current) clearInterval(pollTimer.current);
        // Always poll — even when WS is connected the backend might not emit
        // a dedicated event when a new conversation is created (request accepted).
        pollTimer.current = setInterval(() => {
            refresh(true);
        }, wsConnected ? CONV_POLL_INTERVAL_MS * 2 : CONV_POLL_INTERVAL_MS);
        return () => {
            if (pollTimer.current) {
                clearInterval(pollTimer.current);
                pollTimer.current = null;
            }
        };
    }, [wsConnected, refresh]);

    return { items, loading, error, refresh: () => refresh() };
}
