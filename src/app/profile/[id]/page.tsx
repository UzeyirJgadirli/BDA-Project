"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import { apiFetch } from "@/lib/api";
import { getToken, getMyUserId } from "@/lib/token";

/** Try several API paths to fetch a user / session profile. */
async function fetchProfile(
    userId: string,
    token: string,
): Promise<Record<string, unknown> | null> {
    const paths = [
        `/sessions/${userId}/user`,
        `/sessions/${userId}/profile`,
        `/sessions/${userId}`,
        `/users/${userId}`,
        `/user/${userId}`,
        `/profiles/${userId}`,
        `/public/users/${userId}`,
    ];

    for (const path of paths) {
        try {
            const raw = await apiFetch<unknown>(path, {
                method: "GET",
                token,
                headers: {
                    Authorization: `Bearer ${token}`,
                    "X-Session-Token": token,
                },
            });
            if (raw && typeof raw === "object") return raw as Record<string, unknown>;
        } catch {
            // Try next endpoint variant
        }
    }
    return null;
}

function str(v: unknown): string {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
    return "";
}

/** Recursively search for a key in a nested object. */
function deepFind(obj: unknown, keys: string[], depth = 0): string {
    if (depth > 4 || !obj || typeof obj !== "object") return "";
    for (const key of keys) {
        const val = (obj as Record<string, unknown>)[key];
        if (typeof val === "string" && val.trim()) return val.trim();
    }
    for (const val of Object.values(obj as Record<string, unknown>)) {
        if (val && typeof val === "object" && !Array.isArray(val)) {
            const found = deepFind(val, keys, depth + 1);
            if (found) return found;
        }
    }
    return "";
}

export default function ProfilePage() {
    const params = useParams();
    const userId = String(params.id);
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [nickname, setNickname] = useState<string>("");
    const [instagram, setInstagram] = useState<string>("");
    const [bio, setBio] = useState<string>("");
    const [tableNo, setTableNo] = useState<string>("");

    useEffect(() => {
        // 1) Try to resolve basic info from localStorage caches first
        try {
            const peers = JSON.parse(localStorage.getItem("peer_names") || "{}");
            // peer_names is keyed by conversationId, not userId — check values
            for (const name of Object.values(peers)) {
                if (typeof name === "string" && name !== "Unknown") {
                    // We can't be 100% sure this is the right user, but set as fallback
                    // The API call below will overwrite with accurate data
                }
            }
            const pending = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
            if (pending[userId]) {
                setNickname(pending[userId]);
            }
        } catch {}

        // 2) Fetch full profile from the API
        async function load() {
            try {
                const token = getToken();
                if (!token) {
                    setLoading(false);
                    return;
                }

                const data = await fetchProfile(userId, token);
                if (!data) {
                    setLoading(false);
                    return;
                }

                const user = (data.user ?? data.session ?? data.profile ?? data) as Record<string, unknown>;

                const resolvedNickname =
                    str(user.nickname) ||
                    str(user.name) ||
                    str(user.username) ||
                    str(user.displayName) ||
                    str(user.display_name) ||
                    deepFind(data, ["nickname", "name", "username", "displayName"]) ||
                    "";

                const resolvedInstagram =
                    str(user.instagram) ||
                    str(user.ig) ||
                    str(user.instagramHandle) ||
                    str(user.instagram_handle) ||
                    deepFind(data, ["instagram", "ig", "instagramHandle"]) ||
                    "";

                const resolvedBio =
                    str(user.bio) ||
                    str(user.about) ||
                    str(user.description) ||
                    deepFind(data, ["bio", "about", "description"]) ||
                    "";

                const resolvedTable =
                    str(user.tableNo) ||
                    str(user.table_no) ||
                    str(user.deskNo) ||
                    str(user.table) ||
                    deepFind(data, ["tableNo", "table_no", "deskNo", "table"]) ||
                    "";

                if (resolvedNickname) setNickname(resolvedNickname);
                if (resolvedInstagram) setInstagram(resolvedInstagram);
                if (resolvedBio) setBio(resolvedBio);
                if (resolvedTable) setTableNo(resolvedTable);
            } catch {
                // Profile fetch failed — we'll show whatever we have
            } finally {
                setLoading(false);
            }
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
                            <a
                                href={`https://instagram.com/${instagram}`}
                                target="_blank"
                                className="font-semibold text-xl flex items-center gap-2"
                            >
                                <img
                                    className="size-8"
                                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Instagram_logo_2022.svg/960px-Instagram_logo_2022.svg.png"
                                    alt="instagram"
                                />
                                Instagram: <span>@{instagram}</span>
                            </a>
                            <input
                                type="text"
                                className="bg-transparent outline-2 outline-white focus:outline-4 rounded-2xl px-5 py-3"
                                value={nickname}
                                disabled
                            />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
