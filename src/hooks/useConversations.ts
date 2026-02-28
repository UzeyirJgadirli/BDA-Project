"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Conversation } from "@/types/messages";
// ✅ Fixed: import from messages service (which handles mock + correct types)
import { getConversations } from "@/services/messages";
import { getToken } from "@/lib/token";

export function useConversations() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const token = getToken();
      if (!token) {
        router.push("/start/0");
        return;
      }

      const data = await getConversations(token);
      setItems(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load conversations");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, loading, error, refresh };
}