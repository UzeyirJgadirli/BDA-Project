"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { sendMatchRequest } from "@/services";

export default function Connecting() {
    const [timeLeft, setTimeLeft] = useState(30);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev > 0) return prev - 1;
                return 0;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const router = useRouter();
    const params = useParams<{ userId?: string }>();

    const userSession = typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("userSession") || "{}")
      : {};

    // Guard against React Strict Mode (or re-renders) firing the effect twice
    const sentRef = useRef(false);

    useEffect(() => {
        if (sentRef.current) return;
        sentRef.current = true;

        (async () => {
            try {
                if (!params.userId) {
                    throw new Error("User ID is required");
                }

                const response = await sendMatchRequest(params.userId, userSession.token);

                console.log("Match Request Response: ", response);
            } catch (error) {
                console.error(error);
            }
            router.replace(`/messages`);
        })();
    }, []);

    useEffect(() => {
        if (timeLeft <= 0) {
            router.replace("/messages");
        }
    }, [timeLeft]);

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#0b0b0b] text-white">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-[520px] w-[520px] rounded-full bg-emerald-400/10 blur-[160px]" />
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-black/40" />
            </div>

            <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                <div className="relative">
                    <p className="absolute w-full h-full inset-0 flex justify-center items-center text-3xl font-semibold">
                        {timeLeft}
                    </p>
                    <div className="h-32 w-32 rounded-full border-12 border-[#FFD200] border-b-transparent animate-spin" />
                </div>
            </div>
        </div>
    );
}
