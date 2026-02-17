"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export default function DeskPage() {
  const router = useRouter();
  const [deskNo, setDeskNo] = useState("");

  const isValid = useMemo(() => {
    const v = deskNo.trim();
    return /^(masa\s*)?\d+$/i.test(v);
  }, [deskNo]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const value = deskNo.trim();

    // Extract digits anywhere (Masa 12 -> 12)
    const digits = value.replace(/\D/g, "");
    if (!digits) return;

    localStorage.setItem("desk_no", digits);

    router.push("/messages");
  }

  return (
    <div className="min-h-screen relative overflow-hidden text-white">
      {/* Background */}
      <div className="absolute inset-0 bg-[#0b0b0b]" />
      <div className="absolute -left-48 -top-48 h-[520px] w-[520px] rounded-full bg-yellow-500/25 blur-[90px]" />
      <div className="absolute -right-48 -bottom-48 h-[520px] w-[520px] rounded-full bg-yellow-500/15 blur-[90px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/30 to-black/50" />

      <div className="relative min-h-screen px-4">
        <div className="mx-auto max-w-[520px] min-h-screen flex flex-col justify-center">
          {/* Back icon on desktop */}
          <div className="hidden md:flex items-center mb-10">
            <button
              type="button"
              onClick={() => router.back()}
              className="p-2 rounded-full hover:bg-white/10 transition"
              aria-label="Back"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                className="opacity-90"
              >
                <path
                  d="M15 18l-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <form
            onSubmit={onSubmit}
            className="w-full flex flex-col items-center text-center"
          >
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Menim masam
            </h1>

            <div className="w-full mt-6 md:mt-7">
              <input
                value={deskNo}
                onChange={(e) => setDeskNo(e.target.value)}
                inputMode="numeric"
                placeholder="masa No:"
                className="w-full h-12 rounded-xl bg-white text-black px-4 outline-none
                           focus:ring-2 focus:ring-yellow-300/70"
              />
            </div>

            <div className="mt-6 md:mt-8 w-full flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 text-yellow-300 font-medium">
                <span className="inline-flex">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 9v4"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 17h.01"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M10.29 3.86l-8.2 14.2A2 2 0 003.82 21h16.36a2 2 0 001.73-2.94l-8.2-14.2a2 2 0 00-3.42 0z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>Qeyd</span>
              </div>

              <p className="text-xs md:text-sm text-white/70 leading-relaxed max-w-[360px]">
                Davam etdikdən sonra online tapılan şəxsin Instagram profili və
                istifadəçi adı (nickname) təqdim olunacaq
              </p>
            </div>

            <button
              type="submit"
              disabled={!isValid}
              className="mt-10 w-full h-12 rounded-full font-semibold
                         bg-yellow-400 text-black hover:bg-yellow-300 transition
                         disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Davam et
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
