"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import { getToken } from "@/lib/token";
import { getOnlineUsers, getUserProfile } from "@/services";

/** Strip leading @ from instagram handles for display. */
function cleanIg(v: string): string {
    return v.replace(/^@+/, "").trim();
}

interface ProfileData {
    nickname: string;
    instagram: string;
    bio: string;
    tableNo: string;
}

export default function ProfilePage() {
    const params = useParams();
    const userId = String(params.id);
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<ProfileData>({
        nickname: "",
        instagram: "",
        bio: "",
        tableNo: "",
    });

    /** Merge new data into profile. Non-empty incoming values always win. */
    function mergeProfile(update: Partial<ProfileData>) {
        setProfile((prev) => ({
            nickname: update.nickname || prev.nickname || "",
            instagram: (update.instagram ? cleanIg(update.instagram) : "") || prev.instagram || "",
            bio: update.bio || prev.bio || "",
            tableNo: update.tableNo || prev.tableNo || "",
        }));
    }

    useEffect(() => {
        // ── Step 1: Read from localStorage caches (instant) ──
        let cachedNickname = "";

        // 1-self) Check if this is the current user's own profile
        try {
            const session = JSON.parse(localStorage.getItem("userSession") || "{}");
            const myId = session?.user?.sessionId ?? session?.user?.userId ?? session?.sessionId ?? "";
            if (myId && myId === userId && session?.user) {
                const u = session.user;
                mergeProfile({
                    nickname: u.nickname || "",
                    instagram: u.instagram || "",
                    bio: u.bio || "",
                    tableNo: u.tableNo ? String(u.tableNo) : "",
                });
                cachedNickname = u.nickname || "";
            }
        } catch {}

        try {
            const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");

            // 1a) Direct ID lookup
            if (profiles[userId]) {
                const c = profiles[userId];
                mergeProfile({
                    nickname: c.nickname,
                    instagram: c.instagram,
                    bio: c.bio,
                    tableNo: c.tableNo ? String(c.tableNo) : "",
                });
                cachedNickname = c.nickname || "";
            }

            // 1b) If direct lookup found no instagram, scan ALL entries by nickname
            // The profile page URL uses peerId (from message.senderId) which may differ
            // from the sessionId used as key in pending_peer_profiles.
            if (!profiles[userId]?.instagram) {
                // First, resolve the nickname from pending_peer_names
                const pendingNames = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
                const nameToFind = cachedNickname || pendingNames[userId] || "";

                if (nameToFind) {
                    for (const [key, val] of Object.entries(profiles)) {
                        const p = val as any;
                        if (p?.nickname === nameToFind && p?.instagram) {
                            mergeProfile({ instagram: p.instagram, bio: p.bio, tableNo: p.tableNo ? String(p.tableNo) : "" });
                            console.debug("[ProfilePage] found instagram via nickname fallback:", p.instagram);
                            break;
                        }
                    }
                }
            }

            const pending = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
            if (pending[userId]) {
                mergeProfile({ nickname: pending[userId] });
                if (!cachedNickname) cachedNickname = pending[userId];
            }
        } catch {}

        // ── Step 2: Fetch from APIs ──
        async function load() {
            const token = getToken();
            if (!token) { setLoading(false); return; }

            // 2a) Dedicated user profile endpoint (most reliable)
            try {
                const data = await getUserProfile(userId, token);
                if (data) {
                    mergeProfile({
                        nickname: data.nickname || "",
                        instagram: data.instagram ? cleanIg(data.instagram) : "",
                        bio: data.bio || "",
                    });
                    // If we got what we need, skip further lookups
                    if (data.nickname && data.instagram) {
                        setLoading(false);
                        return;
                    }
                }
            } catch (e) {
                console.debug("[ProfilePage] /users/:id fetch failed, falling back:", e);
            }

            // 2b) Online users list — fallback
            try {
                let venueId = "";
                try {
                    const s = JSON.parse(localStorage.getItem("userSession") || "{}");
                    venueId = s?.user?.venueId ?? s?.venueId ?? "";
                } catch {}

                if (venueId) {
                    const onlineUsers = await getOnlineUsers(venueId, token);
                    console.debug("[ProfilePage] online users:", JSON.stringify(onlineUsers));

                    // Try matching by sessionId first
                    let match = onlineUsers.find((u) => u.sessionId === userId);

                    // Fallback: match by nickname if ID-based match fails
                    if (!match && cachedNickname) {
                        match = onlineUsers.find((u) => u.nickname === cachedNickname);
                        if (match) {
                            console.debug("[ProfilePage] matched via nickname fallback:", match.nickname);
                        }
                    }

                    if (match) {
                        console.debug("[ProfilePage] matched online user:", JSON.stringify(match));
                        mergeProfile({
                            nickname: match.nickname,
                            instagram: match.instagram || "",
                            bio: match.bio || "",
                            tableNo: match.tableNo ? String(match.tableNo) : "",
                        });

                        // Also cache in pending_peer_profiles for future visits
                        try {
                            const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");
                            const ig = (match.instagram || "").replace(/^@/, "");
                            if (ig) {
                                profiles[userId] = {
                                    nickname: match.nickname,
                                    instagram: ig,
                                    bio: match.bio || "",
                                    tableNo: match.tableNo ? String(match.tableNo) : "",
                                };
                                // Also save under the online user's sessionId in case it differs
                                if (match.sessionId && match.sessionId !== userId) {
                                    profiles[match.sessionId] = profiles[userId];
                                }
                                localStorage.setItem("pending_peer_profiles", JSON.stringify(profiles));
                            }
                        } catch {}
                    }
                }
            } catch (e) {
                console.debug("[ProfilePage] online-users fetch failed:", e);
            }

            setLoading(false);
        }

        load();
    }, [userId]);

    return (
        <div className="relative min-h-screen py-8 px-4">
            <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
                <div className="absolute -left-40 top-0 h-130 w-130 rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-130 w-130 rounded-full bg-emerald-400/20 blur-[160px]" />
                <div className="absolute inset-0 bg-linear-to-b from-white/10 via-transparent to-black/40" />
            </div>
            <div className="max-w-6xl mx-auto flex flex-col gap-16">
                <nav className="flex justify-between items-center">
                    <ChevronLeft className="cursor-pointer" onClick={() => router.back()} />
                </nav>
                <div className="flex flex-col items-center gap-10 max-w-90 sm:max-w-110 mx-auto">
                    <p className="text-stone-400 font-semibold text-3xl">Profil</p>

                    {loading ? (
                        <div className="text-white/70">Yüklənir...</div>
                    ) : (
                        <>
                            <div className="flex flex-col items-center gap-2">
                                <div className="bg-white rounded-full p-1">
                                    <Image
                                        src="https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg"
                                        alt="profile avatar"
                                        width={80}
                                        height={80}
                                    />
                                </div>
                            </div>
                            {/* Nickname */}
                            <div className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                                <p className="text-xs text-white/40 mb-1">Ad</p>
                                <p className="text-white text-lg font-semibold">{profile.nickname || "—"}</p>
                            </div>

                            {/* Instagram */}
                            <div className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                                <p className="text-xs text-white/40 mb-1">Instagram</p>
                                {profile.instagram ? (
                                    <a
                                        href={`https://instagram.com/${profile.instagram}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 text-lg font-semibold hover:underline"
                                    >
                                        <img
                                            className="size-6"
                                            src="https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Instagram_logo_2022.svg/960px-Instagram_logo_2022.svg.png"
                                            alt="instagram"
                                        />
                                        <span>@{profile.instagram}</span>
                                    </a>
                                ) : (
                                    <p className="text-white/50">Göstərilməyib</p>
                                )}
                            </div>

                            {/* Bio */}
                            <div className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                                <p className="text-xs text-white/40 mb-1">Bio</p>
                                <p className="text-white/90 whitespace-pre-wrap">{profile.bio || "—"}</p>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
