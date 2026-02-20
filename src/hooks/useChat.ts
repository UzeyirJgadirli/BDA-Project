"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Message } from "@/types/messages";
import { getMessages, sendMessage } from "@/services/messages";

export function useChat(conversationId: string, token?: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const meId = useMemo(() => "me", []); // replace with real auth user id

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await getMessages(conversationId, token);
      setMessages(data.items);
    } catch (e: any) {
      setError(e?.message || "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }

  async function onSend(text: string) {
    if (!text.trim()) return;
    setSending(true);
    setError(null);

    // optimistic UI
    const optimistic: Message = {
      id: `optimistic-${Date.now()}`,
      conversationId,
      senderId: meId,
      senderName: "Me",
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const saved = await sendMessage({ conversationId, text }, token);
      setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? saved : m)));
    } catch (e: any) {
      // rollback optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setError(e?.message || "Failed to send");
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return { messages, loading, sending, error, onSend, bottomRef, meId, reload: load };
}
