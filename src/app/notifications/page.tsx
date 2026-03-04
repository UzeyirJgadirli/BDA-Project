"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getChatRequests,
  acceptRequest,
  declineRequest,
  type ChatRequest,
} from "@/services/requests";
import { getToken } from "@/lib/token";

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ChatRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadCooldown, setReloadCooldown] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load(triggerCooldown = false) {
    setLoading(true);
    setErr(null);

    if (triggerCooldown) {
      setReloadCooldown(true);
      setTimeout(() => setReloadCooldown(false), 2000);
    }

    try {
      const token = getToken();
      if (!token) {
        setErr("Token tapilmadi. Yeniden giris edin.");
        setItems([]);
        return;
      }

      const data = await getChatRequests(token);

      // Deduplicate: if the same sender has multiple pending requests,
      // keep only the most recent one to avoid showing duplicates.
      const seen = new Map<string, ChatRequest>();
      const sorted = data.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      for (const req of sorted) {
        const dedupeKey = `${req.fromUser.id}-${req.status}`;
        if (!seen.has(dedupeKey)) {
          seen.set(dedupeKey, req);
        }
      }
      setItems(Array.from(seen.values()));
    } catch (e: any) {
      setErr(e?.message || "Bildirisler yuklenmedi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onAccept(id: string, peerNickname: string, peerUserId: string, peerInstagram?: string, peerBio?: string) {
    setActingId(id);
    try {
      const token = getToken();
      if (!token) throw new Error("Token tapilmadi. Yeniden giris edin.");

      const res = await acceptRequest(id, token);
      await load();

      if (res?.conversationId) {
        // Save the peer's name so the chat page can display it immediately
        // (before any messages arrive from the other person).
        // Only store if we actually have a real name (not the fallback "Unknown").
        if (peerNickname && peerNickname !== "Unknown") {
          try {
            const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
            peers[res.conversationId] = peerNickname;
            localStorage.setItem("peer_names", JSON.stringify(peers));
          } catch {}
        }

        // Save the peer's full profile info so their profile page works
        if (peerUserId) {
          try {
            const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");
            profiles[peerUserId] = {
              nickname: peerNickname || "",
              instagram: (peerInstagram || "").replace(/^@/, ""),
              bio: peerBio || "",
            };
            localStorage.setItem("pending_peer_profiles", JSON.stringify(profiles));
          } catch {}
        }

        router.push(`/messages/${res.conversationId}`);
        return;
      }

      router.push("/messages");
    } catch (e: any) {
      alert(e?.message || "Qebul etmek alinmadi.");
    } finally {
      setActingId(null);
    }
  }

  async function onDecline(id: string) {
    setActingId(id);
    try {
      const token = getToken();
      if (!token) throw new Error("Token tapilmadi. Yeniden giris edin.");

      await declineRequest(id, token);
      await load();
    } catch (e: any) {
      alert(e?.message || "Redd etmek alinmadi.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden text-white">
      <div className="absolute inset-0 bg-[#0b0b0b]" />
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-yellow-500/25 blur-[110px]" />
      <div className="absolute -right-44 -bottom-44 h-[520px] w-[520px] rounded-full bg-emerald-400/10 blur-[130px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-black/40" />

      <main className="relative min-h-screen px-4 py-10">
        <div className="mx-auto max-w-[1100px]">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-full hover:bg-white/10 transition"
            aria-label="Back"
            type="button"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="mt-6 flex flex-col items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl md:text-3xl font-semibold text-white/75">Bildirisler</h1>
              <button
                onClick={() => load(true)}
                disabled={loading || reloadCooldown}
                className="rounded-full border border-emerald-400 px-4 py-1 text-sm text-emerald-400 transition-all hover:bg-emerald-400 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-emerald-400 h-8 flex items-center justify-center shrink-0"
                type="button"
              >
                {loading ? "Loading..." : reloadCooldown ? "Wait..." : "Reload"}
              </button>
            </div>
            <div className="mx-auto mt-4 h-px w-[260px] bg-white/15" />
          </div>

          <div className="mt-10 flex justify-center">
            <div className="w-full max-w-[520px] space-y-3">
              {loading ? (
                <div className="text-white/70 text-center">Yuklenir...</div>
              ) : err ? (
                <div className="text-red-300 text-center">{err}</div>
              ) : items.length === 0 ? (
                <div className="text-white/60 text-center">Hec bir bildiris yoxdur.</div>
              ) : (
                items.map((n, i) => (
                  <NotificationCard
                    key={`${n.id}-${i}`}
                    item={n}
                    acting={actingId === n.id}
                    onAccept={() => onAccept(n.id, n.fromUser.nickname, n.fromUser.id, n.fromUser.instagram, n.fromUser.bio)}
                    onDecline={() => onDecline(n.id)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function NotificationCard({
  item,
  acting,
  onAccept,
  onDecline,
}: {
  item: ChatRequest;
  acting: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const isPending = item.status === "pending";

  return (
    <div className="bg-white rounded-xl px-4 py-3 text-black shadow-md">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-slate-300 shrink-0" />

        <div className="flex-1">
          <div className="text-sm font-semibold">mesaj atmaq isteyir</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs font-semibold">{item.fromUser.nickname}</span>
            <span className="text-xs text-slate-500">{item.createdAt}</span>
          </div>

          {!isPending && (
            <div className="mt-1 text-xs">
              Status:{" "}
              <span className={item.status === "accepted" ? "text-emerald-600" : "text-red-600"}>
                {item.status === "accepted" ? "Qebul edildi" : "Redd edildi"}
              </span>
            </div>
          )}
        </div>

        {isPending ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDecline}
              disabled={acting}
              className="h-8 w-8 rounded-full border border-red-500 flex items-center justify-center bg-white disabled:opacity-60"
              aria-label="Decline"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="#ef4444"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={onAccept}
              disabled={acting}
              className="h-8 w-8 rounded-full border border-emerald-500 flex items-center justify-center bg-white disabled:opacity-60"
              aria-label="Accept"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M20 6L9 17l-5-5"
                  stroke="#16a34a"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
