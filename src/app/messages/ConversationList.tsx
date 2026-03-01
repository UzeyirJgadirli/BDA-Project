"use client";

import Link from "next/link";

type Conversation = {
  id: string;
  title: string;
  lastMessage?: string;
  unreadCount?: number;
};

export default function ConversationList({
  conversations,
}: {
  conversations: Conversation[];
}) {
  return (
    <div className="fixed inset-0 bg-black text-white p-6">
      <h1 className="text-2xl font-bold">Mesajlar</h1>

      <div className="mt-6 space-y-4">
        {conversations.map((c) => (
          c.id ? (
            <Link
              key={c.id}
              href={`/messages/${c.id}`}
              className="flex items-center justify-between rounded-xl border border-white/20 p-4 hover:bg-white/5 transition"
            >
              <div>
                <div className="font-semibold">{c.title}</div>
                <div className="text-sm text-white/70">{c.lastMessage}</div>
              </div>

              {c.unreadCount ? (
                <div className="h-7 min-w-7 px-2 rounded-full bg-yellow-400 text-black font-bold grid place-items-center">
                  {c.unreadCount}
                </div>
              ) : null}
            </Link>
          ) : null
        ))}
      </div>
    </div>
  );
}
