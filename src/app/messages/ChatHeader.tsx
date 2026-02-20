"use client";

import Link from "next/link";

export default function ChatHeader({
  title,
  presence,
}: {
  title: string;
  presence?: "online" | "offline";
}) {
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

        <div className="flex-1">
          <p className="font-semibold leading-5">{title}</p>
          <p className="text-xs text-white/50">{presence === "online" ? "Online" : "Offline"}</p>
        </div>
      </div>
    </div>
  );
}
