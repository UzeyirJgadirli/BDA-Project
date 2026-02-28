"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Conversation } from "@/types/messages";
import { getConversations } from "@/services";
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
      // ✅ Use existing token only — never auto-create a fake session
      const token = getToken();
      if (!token) {
        // Redirect to login so the user gets a real session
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