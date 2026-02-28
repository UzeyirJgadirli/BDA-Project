"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Message } from "@/types/messages";
import { getMessages, sendMessage } from "@/services/messages";
import { getToken } from "@/lib/token";

export function useChat(conversationId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const meId = useMemo(() => "me", []);

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const token = getToken();
      if (!token) throw new Error("Token tapılmadı. Yenidən giriş edin.");

      const data = await getMessages(conversationId, token);
      setMessages(data.items ?? data);
    } catch (e: any) {
      setError(e?.message || "Failed to load messages");
    } finally {
      setLoading(false);
    }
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
    };

    setMessages((prev) => [...prev, optimistic]);

    try {
      const saved = await sendMessage({ conversationId, text }, token);
      setMessages((prev) =>
        prev.map((m) => (m.id === optimistic.id ? saved : m))
      );
    } catch (e: any) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setError(e?.message || "Failed to send");
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    load();
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return { messages, loading, sending, error, onSend, bottomRef, meId };
}