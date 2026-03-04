"use client";

import Link from "next/link";

export default function ChatHeader({
  title,
  presence,
  wsConnected,
  peerId,
}: {
  title: string;
  presence?: "online" | "offline";
  /** Whether the realtime WebSocket is connected. */
  wsConnected?: boolean;
  /** Session / user ID of the peer — used to link to their profile. */
  peerId?: string | null;
}) {
  const isOnline = presence === "online";

  return (
    <div className="sticky top-0 z-10 bg-[#0b0b0d]/90 backdrop-blur border-b border-white/10">
      <div className="px-4 py-3 flex items-center gap-3">
        <Link
          href="/messages"
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 grid place-items-center"
          aria-label="Back"
        >
          <span className="text-lg">‹</span>
        </Link>

        <div className="flex-1 min-w-0">
          {peerId ? (
            <Link href={`/profile/${peerId}`} className="font-semibold leading-5 truncate block hover:underline">
              {title}
            </Link>
          ) : (
            <p className="font-semibold leading-5 truncate">{title}</p>
          )}

          <div className="flex items-center gap-1.5">
            {/* Presence dot */}
            <span
              className={[
                "h-1.5 w-1.5 rounded-full flex-shrink-0",
                isOnline ? "bg-green-400" : "bg-white/25",
              ].join(" ")}
            />
            <p className="text-xs text-white/50">
              {isOnline ? "Online" : "Offline"}
            </p>

            {/* Reconnecting badge */}
            {wsConnected === false && (
              <>
                <span className="text-white/25 text-xs">·</span>
                <span className="text-[10px] text-yellow-400/70 animate-pulse">
                  Yenidən qoşulur…
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
