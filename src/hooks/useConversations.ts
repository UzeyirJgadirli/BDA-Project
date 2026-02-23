"use client";

import { useCallback, useEffect, useState } from "react";
import type { Conversation } from "@/types/messages";
import { getConversations } from "@/services";

export function useConversations(token?: string) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return; // wait until token exists
    setLoading(true);
    setError(null);
    try {
      const data = await getConversations(token);
      setItems(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load conversations");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, loading, error, refresh };
}