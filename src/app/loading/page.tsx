"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function Loading() {
    const [loadingDots, setLoadingDots] = useState("...");

    useEffect(() => {
        const interval = setInterval(() => {
            setLoadingDots((prev) => {
                if (prev === "") return ".";
                if (prev === ".") return "..";
                if (prev === "..") return "...";
                if (prev === "...") return "";
                return "...";
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#0b0b0b] text-white">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-[520px] w-[520px] rounded-full bg-emerald-400/10 blur-[160px]" />
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-black/40" />
            </div>

            <div className="animate-pulse absolute inset-0 w-full h-full flex flex-col justify-center items-center p-8 gap-16">
                <Image src={"/loading-image.png"} alt={"loading page"} width={500} height={500} />
                <p className="text-[#A9A9A9] font-semibold text-2xl">
                    Yaxınlıqdakı insanlar tapılır{loadingDots}
                </p>
            </div>
        </div>
    );
}
