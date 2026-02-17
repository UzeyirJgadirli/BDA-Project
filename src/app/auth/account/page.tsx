import { ChevronLeft } from "lucide-react";
import Image from "next/image";

export default function Account() {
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
                                width={40}
                                height={40}
                            />
                        </div>
                        <p className="font-semibold">Username</p>
                    </div>
                    <p className="font-semibold text-xl">
                        Instagram: <span>@username</span>
                    </p>
                    <input
                        type="text"
                        className="bg-transparent outline-2 outline-white focus:outline-4 rounded-2xl px-5 py-3"
                        value={"name"}
                    />
                </div>
            </div>
        </div>
    );
}
