"use client";

import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Account() {
    const [userSession, setUserSession] = useState<Record<string, any>>({});

    useEffect(() => {
        try {
            setUserSession(JSON.parse(localStorage.getItem("userSession") || "{}"));
        } catch {
            setUserSession({});
        }
    }, []);

    const router = useRouter();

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
                    <div className="flex flex-col items-center gap-2">
                        <div className="bg-white rounded-full p-1">
                            <Image
                                src={
                                    "https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg"
                                }
                                alt="profile avatar"
                                width={80}
                                height={80}
                            />
                        </div>
                        <p className="font-semibold">{userSession?.user?.username}</p>
                    </div>
                    <a
                        href={`https://instagram.com/${userSession?.user?.instagram}`}
                        target="_blank"
                        className="font-semibold text-xl flex items-center gap-2"
                    >
                        <img
                            className="size-8"
                            src="https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Instagram_logo_2022.svg/960px-Instagram_logo_2022.svg.png"
                            alt="instagram"
                        />
                        Instagram: <span>@{userSession?.user?.instagram}</span>
                    </a>
                    <input
                        type="text"
                        className="bg-transparent outline-2 outline-white focus:outline-4 rounded-2xl px-5 py-3"
                        value={userSession?.user?.nickname}
                        disabled
                    />
                </div>
            </div>
        </div>
    );
}
