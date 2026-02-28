"use client";

import { useCallback, useEffect, useState } from "react";
import type { Conversation } from "@/types/messages";
import { getConversations, startSession } from "@/services";
import { getToken, setToken } from "@/lib/token";

const VENUE_ID = process.env.NEXT_PUBLIC_VENUE_ID || "CAFE_001";

export function useConversations() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const ensureToken = async (): Promise<string> => {
    const existing = getToken();
    if (existing) return existing;

    const session = await startSession({
      nickname: "Lamia",
      gender: "FEMALE",
      bio: "Salam",
      instagram: "lamia03",
      venueId: VENUE_ID,
      termsAccepted: true,
    });

    const token = session?.token;
    if (!token) throw new Error("Token alınmadı (startSession response boşdur).");

    // store token consistently
    setToken(token);
    return token;
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const token = await ensureToken();
      const data = await getConversations(token);
      setItems(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load conversations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, loading, error, refresh };
}