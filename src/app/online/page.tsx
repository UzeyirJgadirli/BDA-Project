"use client";

import { Bell, ChevronLeft } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export default function Online() {
    const users = [
        { id: 1, nickname: "MELISS", table: 7 },
        { id: 2, nickname: "AMON", table: 7 },
    ];

    const [selectedUser, setSelectedUser] = useState(users[0]);

    function handleUserSelect(user: (typeof users)[0]) {
        if (selectedUser?.id !== user.id) {
            setSelectedUser(user);
        }
    }

    return (
        <div className="relative min-h-screen py-8 px-4">
            <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
                <div className="absolute -left-40 top-0 h-130 w-130 rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-130 w-130 rounded-full bg-emerald-400/20 blur-[160px]" />
                <div className="absolute inset-0 bg-linear-to-b from-white/10 via-transparent to-black/40" />
            </div>
            <div className="max-w-6xl mx-auto flex flex-col gap-16">
                <nav className="flex justify-between items-center">
                    <ChevronLeft className="cursor-pointer" />
                    <div className="flex justify-between items-center gap-8">
                        <div className="flex items-center gap-2">
                            <Bell />
                            <div className="bg-amber-400 rounded-full size-5 flex justify-center items-center">
                                <span className="font-semibold text-sm">2</span>
                            </div>
                        </div>
                        <div className="flex flex-col items-center gap-2">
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
                            <p className="font-semibold">Username</p>
                        </div>
                    </div>
                </nav>
                <div className="flex flex-col items-center gap-10 max-w-90 sm:max-w-110 mx-auto">
                    <p className="text-emerald-400 font-semibold text-3xl">Onlayn</p>

                    {users.map((user) => (
                        <div
                            onClick={() => handleUserSelect(user)}
                            className={`
                                ${selectedUser?.id === user.id ? "outline-emerald-500 outline-4" : ""}
                                cursor-pointer bg-white relative px-3 py-4 rounded-lg text-black w-full sm:min-w-110 flex justify-between items-center
                            `}
                        >
                            <div className="flex gap-2">
                                <span className="text-stone-400 font-semibold">masa No:7</span>
                                <span>{user.nickname}</span>
                            </div>
                            <img className="absolute right-3 h-10" src={"/coffee-logo.svg"} alt="logo" />
                        </div>
                    ))}

                    <p className="w-full">
                        ☕ Kofe ikonuna toxun — qarşı tərəfə əlaqə istəyi göndərilir Seçdiyin şəxs razılıq
                        verərsə 💬 çat açılacaq. Razılıq olmazsa ⏱️ 30 saniyədən sonra sessiya bitəcək. Xahiş
                        edirik hörmət çərçivəsində istifadə edin 🤝
                    </p>
                    <button className="bg-amber-400 hover:bg-amber-500 transition-all cursor-pointer w-full py-3 rounded-full">
                        <p className="text-black font-semibold">Əlaqə Yaradın</p>
                    </button>
                </div>
            </div>
        </div>
    );
}
