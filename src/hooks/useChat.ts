"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Message } from "@/types/messages";
import { getMessages, sendMessage } from "@/services/messages";
import { getToken, getMyUserId } from "@/lib/token";
import { getSocket } from "@/lib/socket";

/** Fallback REST poll interval while WebSocket is disconnected. */
const POLL_INTERVAL_MS = 8_000;

/** Debounce interval for emitting typing events (don't spam the server). */
const TYPING_DEBOUNCE_MS = 2_000;

/** Maximum messages a user can send per conversation. */
const MESSAGE_LIMIT = 30;
/** Show a warning after this many sent messages. */
const MESSAGE_WARNING_THRESHOLD = 15;

function readMyIdsFromStorage(): Set<string> {
  const ids = new Set<string>();
  const primary = getMyUserId();
  if (primary) ids.add(String(primary));
  if (typeof window === "undefined") return ids;

  try {
    const raw = localStorage.getItem("userSession");
    if (!raw) return ids;
    const parsed = JSON.parse(raw);
    const u = parsed?.user ?? parsed;
    const candidates = [
      u?.id,
      u?.userId,
      u?.sessionId,
      u?.session_id,
      u?.user_id,
      u?._id,
      u?.uuid,
      parsed?.id,
      parsed?.userId,
      parsed?.sessionId,
      parsed?.session_id,
      parsed?.user_id,
      parsed?._id,
      parsed?.uuid,
    ];
    for (const candidate of candidates) {
      if (candidate !== null && candidate !== undefined && candidate !== "") {
        ids.add(String(candidate));
      }
    }
  } catch {
    // Keep best-effort IDs from getMyUserId()
  }

  // Include the server-assigned sender ID persisted from previous sends.
  // This is critical: the server may use a different ID format than what
  // is stored in userSession, causing isMine() to fail after navigation.
  try {
    const serverSenderId = localStorage.getItem("my_server_sender_id");
    if (serverSenderId) ids.add(serverSenderId);
  } catch {}

  return ids;
}

/** Storage key for persisted sent-message IDs per conversation. */
function sentIdsKey(conversationId: string): string {
  return `chat_sent_ids_${conversationId}`;
}

/** Persist a confirmed message ID so it survives component remount. */
function persistSentId(conversationId: string, id: string): void {
  if (!id || id.startsWith("optimistic-")) return;
  try {
    const key = sentIdsKey(conversationId);
    const raw = localStorage.getItem(key);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    if (!ids.includes(id)) {
      ids.push(id);
      if (ids.length > 200) ids.splice(0, ids.length - 200);
      localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {}
}

/** Load persisted sent-message IDs for a conversation. */
function loadSentIds(conversationId: string): Set<string> {
  try {
    const key = sentIdsKey(conversationId);
    const raw = typeof window !== "undefined" ? localStorage.getItem(key) : null;
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {}
  return new Set();
}

export function useChat(conversationId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  /** Becomes true once WS has connected at least once — used to show reconnecting badge. */
  const wasEverConnected = useRef(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  /** Name of the other person, derived from their messages' senderName. */
  const [peerName, setPeerName] = useState<string | null>(null);
  /** Session / user ID of the other person, derived from their messages' senderId. */
  const [peerId, setPeerId] = useState<string | null>(null);
  /** Online status of the other person, tracked via WS presence events or set externally. */
  const [peerOnline, setPeerOnline] = useState<boolean>(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Set to true on any server error — stops all further silent retries. */
  const pollDisabled = useRef(false);
  /**
   * Real server-assigned IDs of messages the current user sent.
   * Used to re-stamp senderId after load() replaces the message list,
   * since the server's senderId format may differ from meId in localStorage.
   */
  const myMessageIds = useRef<Set<string>>(new Set());
  /** True after we've restored persisted sent IDs into myMessageIds. */
  const sentIdsRestored = useRef(false);

  // Read the real user ID from localStorage – falls back to "me" in mock mode.
  const myIds = useMemo(() => readMyIdsFromStorage(), []);
  const meId = useMemo(() => Array.from(myIds)[0] ?? "me", [myIds]);
  const isMine = useCallback(
    (id: unknown) => id !== null && id !== undefined && myIds.has(String(id)),
    [myIds],
  );

  // ─── Helpers ────────────────────────────────────────────────────────────────

  /** Upsert a message: replace optimistic duplicates or existing ids. */
  const upsertMessage = useCallback((incoming: Message) => {
    setMessages((prev) => {
      // Exact id match → update in place
      const byId = prev.findIndex((m) => m.id === incoming.id);
      if (byId !== -1) {
        const next = [...prev];
        next[byId] = incoming;
        return next;
      }
      // Optimistic placeholder match (same sender + text, not yet confirmed)
      const byOptimistic = prev.findIndex(
        (m) =>
          m.id.startsWith("optimistic-") &&
          m.text === incoming.text &&
          m.senderId === incoming.senderId,
      );
      if (byOptimistic !== -1) {
        const next = [...prev];
        next[byOptimistic] = incoming;
        return next;
      }
      return [...prev, incoming];
    });
  }, []);

  // ─── Initial load + silent refresh ──────────────────────────────────────────

  const load = useCallback(
    async (silent = false) => {
      // Never retry if a server error already occurred
      if (silent && pollDisabled.current) return;

      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const token = getToken();
        if (!token) throw new Error("Token tapılmadı. Yenidən giriş edin.");
        const { items } = await getMessages(conversationId, token);
        pollDisabled.current = false; // reset on success
        // Re-stamp senderId for messages we know we sent, so they always
        // appear on the right even if the server uses a different ID format.
        const stamped = items.map((m) =>
          myMessageIds.current.has(m.id) || isMine(m.senderId)
            ? { ...m, senderId: meId }
            : m,
        );
        setMessages(stamped);
        // Derive peer name and ID from the first message that isn't ours
        const peerMsg = stamped.find((m) => !isMine(m.senderId));
        if (peerMsg?.senderName) setPeerName(peerMsg.senderName);
        if (peerMsg?.senderId && !isMine(peerMsg.senderId)) {
          setPeerId(peerMsg.senderId);
        }
      } catch (e: any) {
        // Disable all future silent polls on any error (5xx, 4xx, network, etc.)
        if (silent) {
          pollDisabled.current = true;
          return;
        }
        setError(e?.message || "Failed to load messages");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [conversationId, isMine, meId],
  );

  // Debug: log meId so we can confirm it matches message senderIds
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.debug("[useChat] meId:", meId);
    }
  }, [meId]);

  // Restore persisted sent-message IDs before the initial load so that
  // load() can correctly re-stamp our own messages on the right side.
  useEffect(() => {
    if (!sentIdsRestored.current) {
      const restored = loadSentIds(conversationId);
      restored.forEach((id) => myMessageIds.current.add(id));
      sentIdsRestored.current = true;
    }
  }, [conversationId]);

  // Initial fetch
  useEffect(() => {
    load();
  }, [load]);

  // ─── WebSocket realtime ──────────────────────────────────────────────────────

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const socket = getSocket();
    socket.connect(token);

    function onConnected() {
      setConnected(true);
      wasEverConnected.current = true;
      socket.send({ type: "join", conversationId });
      // Re-fetch to catch any messages missed during reconnect
      load(true);
    }

    function onDisconnected() {
      // Only mark as disconnected if we were connected before
      // (avoids showing "reconnecting" badge on initial load when WS isn't configured)
      if (wasEverConnected.current) setConnected(false);
    }

    function onNewMessage(data: unknown) {
      const raw = data as any;
      // Server may nest the message under .data or .message
      const msg = raw?.data ?? raw?.message ?? raw;
      if (!msg?.id) return;

      const convId =
        msg.conversationId ?? msg.conversation_id ?? msg.chatId ?? "";
      if (convId && convId !== conversationId) return;

      const incomingSenderId = String(
        msg.senderId ??
          msg.sender_id ??
          msg.sender?.id ??
          msg.fromUserId ??
          "unknown",
      );
      const incomingSenderName: string | undefined =
        msg.senderName ??
        msg.senderNickname ?? // backend may use this
        msg.nickname ?? // backend may send top-level nickname (like your screenshot)
        msg.sender?.nickname ??
        msg.sender?.name ??
        msg.fromUser?.nickname ??
        msg.fromUser?.name ??
        undefined;

      // If this message is from the other person, capture their name and ID
      if (!isMine(incomingSenderId)) {
        setPeerId(incomingSenderId);
        if (incomingSenderName) {
          setPeerName(incomingSenderName);
        }
        setPeerOnline(true); // they just sent a message — they're clearly online
      }

      upsertMessage({
        id: String(msg.id),
        conversationId,
        senderId: isMine(incomingSenderId) ? meId : incomingSenderId,
        senderName: incomingSenderName,
        text: String(msg.text ?? msg.content ?? ""),
        createdAt:
          msg.createdAt ??
          msg.created_at ??
          msg.timestamp ??
          new Date().toISOString(),
        status: "sent",
      });
    }

    function onPresence(data: unknown) {
      const raw = data as any;
      // Some backends scope presence to a conversation, others are global
      const convId =
        raw?.conversationId ?? raw?.conversation_id ?? raw?.chatId ?? "";
      if (convId && convId !== conversationId) return;

      // Ignore presence events about ourselves
      const eventUserId = String(raw?.userId ?? raw?.user_id ?? raw?.senderId ?? raw?.sender_id ?? "");
      if (eventUserId && isMine(eventUserId)) return;

      const eventType: string = raw?.type ?? raw?.event ?? raw?.action ?? "";

      const isOnline =
        raw?.status === "online" ||
        raw?.online === true ||
        raw?.presence === "online" ||
        raw?.isOnline === true ||
        eventType === "user_joined" ||
        eventType === "user_online";
      const isOffline =
        raw?.status === "offline" ||
        raw?.online === false ||
        raw?.presence === "offline" ||
        raw?.isOnline === false ||
        eventType === "user_left" ||
        eventType === "user_offline";
      if (isOnline) setPeerOnline(true);
      else if (isOffline) setPeerOnline(false);
    }

    function onTyping(data: unknown) {
      const raw = data as any;
      const convId =
        raw?.conversationId ?? raw?.conversation_id ?? raw?.chatId ?? "";
      if (convId && convId !== conversationId) return;

      const userId = String(raw?.userId ?? raw?.senderId ?? raw?.user_id ?? "");
      if (!userId || isMine(userId)) return;

      setTypingUsers((prev) =>
        prev.includes(userId) ? prev : [...prev, userId],
      );

      // Auto-clear after 3 seconds of silence
      setTimeout(() => {
        setTypingUsers((prev) => prev.filter((id) => id !== userId));
      }, 3_000);
    }

    socket.on("_connected", onConnected);
    socket.on("_disconnected", onDisconnected);
    // Handle common server event names
    socket.on("message", onNewMessage);
    socket.on("new_message", onNewMessage);
    socket.on("chat_message", onNewMessage);
    socket.on("typing", onTyping);
    socket.on("presence", onPresence);
    socket.on("user_joined", onPresence);
    socket.on("user_left", onPresence);
    socket.on("user_online", onPresence);
    socket.on("user_offline", onPresence);

    // If socket was already open when this hook mounted, join immediately
    if (socket.connected) onConnected();

    return () => {
      socket.off("_connected", onConnected);
      socket.off("_disconnected", onDisconnected);
      socket.off("message", onNewMessage);
      socket.off("new_message", onNewMessage);
      socket.off("chat_message", onNewMessage);
      socket.off("typing", onTyping);
      socket.off("presence", onPresence);
      socket.off("user_joined", onPresence);
      socket.off("user_left", onPresence);
      socket.off("user_online", onPresence);
      socket.off("user_offline", onPresence);
      socket.send({ type: "leave", conversationId });
    };
  }, [conversationId, isMine, load, meId, upsertMessage]);

  // ─── Fallback polling (while WS is disconnected) ─────────────────────────────

  useEffect(() => {
    // Prevent StrictMode from creating two intervals simultaneously
    if (pollTimer.current) clearInterval(pollTimer.current);

    pollTimer.current = setInterval(() => {
      if (!connected) load(true);
    }, POLL_INTERVAL_MS);
    return () => {
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };
  }, [connected, load]);

  // Reset disabled flag when conversation changes
  useEffect(() => {
    pollDisabled.current = false;
  }, [conversationId]);

  // ─── Scroll to bottom ────────────────────────────────────────────────────────

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typingUsers.length]);

  // ─── Public actions ──────────────────────────────────────────────────────────

  /** Emit a typing event (debounced). */
  function emitTyping() {
    if (typingDebounce.current) return; // already sent recently
    const socket = getSocket();
    if (!socket.connected) return;
    socket.send({ type: "typing", conversationId });
    typingDebounce.current = setTimeout(() => {
      typingDebounce.current = null;
    }, TYPING_DEBOUNCE_MS);
  }

  async function onSend(text: string) {
    if (!text.trim()) return;
    const token = getToken();
    if (!token) {
      setError("Token tapılmadı. Yenidən giriş edin.");
      return;
    }

    setSending(true);
    setError(null);

    const optimistic: Message = {
      id: `optimistic-${Date.now()}`,
      conversationId,
      senderId: meId,
      senderName: "Me",
      text,
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const saved = await sendMessage({ conversationId, text }, token);
      // Record the real server ID so load() can restamp it after a refresh.
      if (saved.id) {
        myMessageIds.current.add(saved.id);
        persistSentId(conversationId, saved.id);
      }
      // Persist the server-assigned senderId so isMine() keeps working
      // after the user navigates away from this chat and comes back.
      const sId = saved.senderId;
      if (sId && sId !== "unknown" && !sId.startsWith("optimistic-") && !sId.startsWith("sent-")) {
        try { localStorage.setItem("my_server_sender_id", sId); } catch {}
        myIds.add(sId); // update the live Set so in-flight WS echoes are recognised
      }
      // Keep senderId as meId — the server may return a different ID format
      // than what is stored in localStorage, which would push the bubble to the left.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimistic.id
            ? { ...saved, senderId: meId, status: "sent" }
            : m,
        ),
      );
    } catch (e: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimistic.id ? { ...m, status: "failed" } : m,
        ),
      );
      // Handle 409 message-limit error gracefully
      const msg = e?.message || "";
      if (msg.includes("409") || msg.toLowerCase().includes("message limit")) {
        setError("MESSAGE_LIMIT_REACHED");
      } else {
        setError(msg || "Failed to send");
      }
    } finally {
      setSending(false);
    }
  }

  // ─── Message limit tracking ───────────────────────────────────────────────

  const mySentCount = useMemo(
    () => messages.filter((m) => isMine(m.senderId) && !m.id.startsWith("optimistic-")).length,
    [isMine, messages],
  );
  const limitReached = mySentCount >= MESSAGE_LIMIT || error === "MESSAGE_LIMIT_REACHED";
  const showWarning = mySentCount >= MESSAGE_WARNING_THRESHOLD && mySentCount < MESSAGE_LIMIT;
  const remainingMessages = Math.max(0, MESSAGE_LIMIT - mySentCount);

  return {
    messages,
    loading,
    sending,
    error,
    /** null = WS never attempted yet, true = connected, false = reconnecting */
    connected,
    typingUsers,
    onSend,
    emitTyping,
    bottomRef,
    meId,
    /** Name of the other person in this conversation (from their messages). */
    peerName,
    /** Session / user ID of the other person. */
    peerId,
    /** Whether the other person is currently online (from WS presence or externally set). */
    peerOnline,
    /** Allow external code (e.g. chat page) to update peer online status. */
    setPeerOnline,
    /** Number of messages the current user has sent in this conversation. */
    mySentCount,
    /** True when the user has reached the 30-message limit. */
    limitReached,
    /** True when the user should see a warning (sent >= 15 but < 30). */
    showWarning,
    /** How many messages the user can still send. */
    remainingMessages,
  };
}
