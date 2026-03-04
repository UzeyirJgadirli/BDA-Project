"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Conversation = {
    id: string;
    title: string;
    lastMessage?: string;
    unreadCount?: number;
};

/** Read stored peer names from localStorage (set when accepting requests or resolved from pending). */
function getSavedPeerNames(): Record<string, string> {
    try {
        const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
        return peers;
    } catch {
        return {};
    }
}

/** Read the pending_peer_names map (set when the sender selects a user on the match page). */
function getPendingPeerNames(): Record<string, string> {
    try {
        return JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
    } catch {
        return {};
    }
}

export default function ConversationList({ conversations }: { conversations: Conversation[] }) {
    const [peerNames, setPeerNames] = useState<Record<string, string>>({});

    useEffect(() => {
        // Merge both peer_names (set by receiver on accept) and pending_peer_names (set by sender on match)
        const saved = getSavedPeerNames();
        const pending = getPendingPeerNames();
        setPeerNames({ ...pending, ...saved }); // saved takes priority
    }, [conversations]);

    function resolveTitle(c: Conversation): string {
        if (c.title && c.title !== "Unknown") return c.title;
        // Also check the peer_names map keyed by conversationId
        if (peerNames[c.id] && peerNames[c.id] !== "Unknown") return peerNames[c.id];
        return c.title;
    }

    return (
        <div className="fixed inset-0 bg-black text-white p-6">
            <h1 className="text-2xl font-bold">Mesajlar</h1>

            <div className="mt-6 space-y-4">
                {conversations.map((c) =>
                    c.id ? (
                        <Link
                            key={c.id}
                            href={`/messages/${c.id}`}
                            className="flex items-center justify-between rounded-xl border border-white/20 p-4 hover:bg-white/5 transition"
                        >
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-white/10 grid place-items-center text-sm font-bold text-white/70 shrink-0">
                                    {resolveTitle(c).charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="font-semibold">{resolveTitle(c)}</div>
                                    {c.lastMessage && (
                                        <div className="text-sm text-white/70 truncate max-w-[220px]">
                                            {c.lastMessage}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {c.unreadCount ? (
                                <div className="h-7 min-w-7 px-2 rounded-full bg-yellow-400 text-black font-bold grid place-items-center">
                                    {c.unreadCount}
                                </div>
                            ) : null}
                        </Link>
                    ) : null,
                )}
            </div>
        </div>
    );
}
