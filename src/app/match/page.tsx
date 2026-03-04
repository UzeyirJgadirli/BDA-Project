"use client";

import { getIncomingCount, getOnlineUsers, type OnlineUser } from "@/services";
import { Bell, ChevronLeft } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Match() {
    const router = useRouter();

    interface UserSession {
        token?: string;
        user?: {
            venueId?: string;
            nickname?: string;
            sessionId?: string;
        };
    }

    const [userSession, setUserSession] = useState<UserSession | null>(null);

    useEffect(() => {
        if (typeof window === "undefined") {
            return;
        }

        const storedSession = localStorage.getItem("userSession");

        if (!storedSession) {
            return;
        }

        try {
            setUserSession(JSON.parse(storedSession));
        } catch {
            setUserSession(null);
        }
    }, []);

    const [users, setUsers] = useState<OnlineUser[]>([]);

    const [reloadLoading, setReloadLoading] = useState(false);
    const [reloadCooldown, setReloadCooldown] = useState(false);

    const fetchUsers = async (triggerCooldown = false) => {
        try {
            if (!userSession?.user?.venueId || !userSession?.token) return;

            setReloadLoading(true);

            if (triggerCooldown) {
                setReloadCooldown(true);
                setTimeout(() => setReloadCooldown(false), 2000);
            }

            const res = await getOnlineUsers(userSession.user.venueId, userSession.token);

            // Filter out self from the list
            const mySessionId = userSession.user?.sessionId;
            const filtered = mySessionId ? res.filter((u) => u.sessionId !== mySessionId) : res;

            console.log("Online Users:", filtered);
            setUsers(filtered);

            // Cache ALL online users' profiles so the profile page has data
            try {
                const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");
                for (const u of filtered) {
                    if (!u.sessionId) continue;
                    const igRaw = u.instagram || "";
                    // Only overwrite if we don't already have richer data
                    if (!profiles[u.sessionId] || !profiles[u.sessionId].instagram) {
                        profiles[u.sessionId] = {
                            nickname: u.nickname || profiles[u.sessionId]?.nickname || "",
                            instagram: igRaw.replace(/^@/, ""),
                            tableNo: u.tableNo || profiles[u.sessionId]?.tableNo || "",
                            bio: u.bio || profiles[u.sessionId]?.bio || "",
                        };
                    }
                }
                localStorage.setItem("pending_peer_profiles", JSON.stringify(profiles));
            } catch {}
        } catch (error) {
            console.error(error);
            setUsers([]);
        } finally {
            setReloadLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [userSession?.token, userSession?.user?.venueId]);

    const [selectedUser, setSelectedUser] = useState<OnlineUser | null>(null);

    function handleUserSelect(user: OnlineUser) {
        if (selectedUser?.sessionId !== user.sessionId) {
            setSelectedUser(user);
        }
    }

    // match request
    const [matchRequestLoading, setMatchRequestLoading] = useState(false);

    function handleMatchRequest() {
        try {
            if (!selectedUser) {
                throw new Error("No user selected");
            }

            setMatchRequestLoading(true);

            // Save the target user's nickname so the chat can display it
            // once the receiver accepts and the conversation is created.
            try {
                const pending = JSON.parse(localStorage.getItem("pending_peer_names") || "{}");
                pending[selectedUser.sessionId] = selectedUser.nickname;
                localStorage.setItem("pending_peer_names", JSON.stringify(pending));
            } catch {}

            // Save full profile info (including instagram) for the profile page
            try {
                const profiles = JSON.parse(localStorage.getItem("pending_peer_profiles") || "{}");
                const igRaw = selectedUser.instagram || "";
                profiles[selectedUser.sessionId] = {
                    nickname: selectedUser.nickname,
                    instagram: igRaw.replace(/^@/, ""),
                    tableNo: selectedUser.tableNo || "",
                    bio: selectedUser.bio || "",
                };
                localStorage.setItem("pending_peer_profiles", JSON.stringify(profiles));
            } catch {}

            router.push(`/matching/${selectedUser.sessionId}`);
        } catch (error) {
            console.error(error);
            setMatchRequestLoading(false);
        }
    }

    // notification count
    const [notificationCount, setNotificationCount] = useState(0);
    useEffect(() => {
        const fetchNotificationCount = async () => {
            try {
                if (!userSession?.token) {
                    return;
                }

                const response = await getIncomingCount(userSession.token);

                console.log("Incoming Count: ", response);

                setNotificationCount(response.count);
            } catch (error) {
                console.error(error);
            }
        };

        fetchNotificationCount();

        // Refresh count when user navigates back to this page
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchNotificationCount();
            }
        };
        const onFocus = () => fetchNotificationCount();

        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("focus", onFocus);

        return () => {
            document.removeEventListener("visibilitychange", onVisibilityChange);
            window.removeEventListener("focus", onFocus);
        };
    }, [userSession?.token]);

    return (
        <div className="relative min-h-screen py-8 px-4">
            <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
                <div className="absolute -left-40 top-0 h-130 w-130 rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-130 w-130 rounded-full bg-emerald-400/20 blur-[160px]" />
                <div className="absolute inset-0 bg-linear-to-b from-white/10 via-transparent to-black/40" />
            </div>
            <div className="max-w-6xl mx-auto flex flex-col gap-16">
                <nav className="flex justify-between items-center">
                    <ChevronLeft onClick={() => router.back()} className="cursor-pointer" />
                    <div className="flex justify-between items-center gap-8">
                        <div className="relative">
                            <button
                                onClick={() => router.push("/notifications")}
                                className="flex items-center gap-2"
                                type="button"
                            >
                                <Bell />
                                <div className="bg-amber-400 rounded-full size-5 flex justify-center items-center">
                                    <span className="font-semibold text-sm">{notificationCount}</span>
                                </div>
                            </button>
                        </div>
                        <div
                            className="flex flex-col items-center gap-2 cursor-pointer"
                            onClick={() => router.push("/auth/account")}
                        >
                            <div className="bg-white rounded-full p-1">
                                <Image
                                    src={
                                        "https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg"
                                    }
                                    alt="profile avatar"
                                    width={40}
                                    height={40}
                                />
                            </div>
                            <p className="font-semibold">{userSession?.user?.nickname}</p>
                        </div>
                    </div>
                </nav>
                <div className="flex flex-col items-center gap-8 max-w-90 sm:max-w-110 mx-auto">
                    <div className="flex items-center gap-4">
                        <p className="text-emerald-400 font-semibold text-3xl">Onlayn</p>
                        <button
                            onClick={() => fetchUsers(true)}
                            disabled={reloadLoading || reloadCooldown}
                            className="rounded-full border border-emerald-400 px-4 py-1 text-emerald-400 transition-all hover:bg-emerald-400 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-emerald-400"
                            type="button"
                        >
                            {reloadLoading ? "Loading..." : reloadCooldown ? "Wait..." : "Reload"}
                        </button>
                    </div>

                    <div className="max-h-110 overflow-y-scroll flex flex-col gap-8 p-4">
                        {users.map((user) => (
                            <div
                                key={user.sessionId}
                                onClick={() => handleUserSelect(user)}
                                className={`
                                ${selectedUser?.sessionId === user.sessionId ? "outline-emerald-500 outline-4" : ""}
                                cursor-pointer bg-white relative px-3 py-4 rounded-lg text-black w-full sm:min-w-110 flex justify-between items-center
                            `}
                            >
                                <div className="flex gap-2">
                                    <span className="text-stone-400">Masa No: {user.tableNo}</span>
                                    <span>{user.nickname}</span>
                                </div>
                                <img className="h-8" src={"/coffee-logo.svg"} alt="logo" />
                            </div>
                        ))}
                    </div>

                    <p className="w-full">
                        ☕ Kofe ikonuna toxun — qarşı tərəfə əlaqə istəyi göndərilir Seçdiyin şəxs razılıq
                        verərsə 💬 çat açılacaq. Razılıq olmazsa ⏱️ 30 saniyədən sonra sessiya bitəcək. Xahiş
                        edirik hörmət çərçivəsində istifadə edin 🤝
                    </p>
                    <button
                        onClick={handleMatchRequest}
                        disabled={!selectedUser || matchRequestLoading}
                        className="bg-amber-400 hover:bg-amber-500 disabled:opacity-50 disabled:hover:bg-amber-400 disabled:cursor-not-allowed transition-all cursor-pointer w-full py-3 rounded-full"
                    >
                        <p className="text-black font-semibold">
                            {matchRequestLoading ? "Əlaqə Yaradılır..." : "Əlaqə Yaradın"}
                        </p>
                    </button>
                </div>
            </div>
        </div>
    );
}
