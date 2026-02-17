"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getOnlinePeople, sendChatRequest, type OnlineUser } from "@/services/requests";

export default function HomePage() {
  const router = useRouter();
  const [people, setPeople] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getOnlinePeople();
        setPeople(data);
      } catch (e: any) {
        setErr(e?.message || "Xəta baş verdi.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function onSendRequest(userId: string) {
    setSendingId(userId);
    try {
      await sendChatRequest(userId);
      // optional: show toast later; for now simple alert
      alert("Sorğu göndərildi.");
    } catch (e: any) {
      alert(e?.message || "Sorğu göndərilə bilmədi.");
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden text-white">
      {/* Background */}
      <div className="absolute inset-0 bg-[#0b0b0b]" />
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-yellow-500/25 blur-[110px]" />
      <div className="absolute -right-44 -bottom-44 h-[520px] w-[520px] rounded-full bg-emerald-400/10 blur-[130px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-black/40" />

      <main className="relative min-h-screen px-4 py-8">
        <div className="mx-auto max-w-[1100px]">
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <h1 className="text-xl md:text-2xl font-semibold text-white/85">
              Online insanlar
            </h1>

            <button
              onClick={() => router.push("/notifications")}
              className="rounded-full px-4 py-2 bg-white/10 hover:bg-white/15 transition text-sm"
              type="button"
            >
              Bildirişlər
            </button>
          </div>

          <div className="mt-6">
            {loading ? (
              <div className="text-white/70">Yüklənir...</div>
            ) : err ? (
              <div className="text-red-300">{err}</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {people.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-white/15 bg-black/30 p-4 backdrop-blur"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-white/20" />
                      <div className="flex-1">
                        <div className="font-semibold">{p.nickname}</div>
                        <div className="text-xs text-white/60">
                          {p.deskNo ? p.deskNo : "Masa bilinmir"} • {p.lastActiveAt || "online"}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSendRequest(p.id)}
                      disabled={sendingId === p.id}
                      className="mt-4 w-full rounded-full bg-[#F2C200] py-2.5 text-sm font-semibold text-black
                                 hover:bg-yellow-300 disabled:opacity-60"
                    >
                      {sendingId === p.id ? "Göndərilir..." : "Əlaqə yarat"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
