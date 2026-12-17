"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = "bosking_offer_deadline_v1";

interface RemainingTime {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function formatRemaining(ms: number): RemainingTime {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

export function OfferCountdownBar() {
  const [remaining, setRemaining] = useState<RemainingTime | null>(null);

  useEffect(() => {
    let deadline = Date.now() + FIFTEEN_DAYS_MS;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > Date.now()) {
          deadline = parsed;
        } else {
          localStorage.setItem(STORAGE_KEY, String(deadline));
        }
      } else {
        localStorage.setItem(STORAGE_KEY, String(deadline));
      }
    } catch {
      // ignore storage errors
    }

    const tick = () => {
      setRemaining(formatRemaining(deadline - Date.now()));
    };

    const initId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 1000);

    return () => {
      window.clearTimeout(initId);
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="border-b border-[#2a2115] bg-gradient-to-r from-[#1a140d] via-[#261c10] to-[#1a140d] px-3 py-1.5 text-center">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] font-semibold tracking-[0.12em] text-[#ead09a] uppercase sm:text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <Timer className="h-3.5 w-3.5 text-[#c8a46b]" />
          <span>
            15-Day Launch: Any 100ML ₹699{" "}
            <span className="line-through opacity-70">₹4,999</span> · Any 3
            Collection ₹1,499{" "}
            <span className="line-through opacity-70">₹15,999</span>
          </span>
        </span>
        <span className="rounded-full border border-[#c8a46b]/50 bg-[#0b0a09]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#fff2d4] sm:text-[11px]">
          {remaining
            ? `${remaining.days}D : ${remaining.hours}H : ${remaining.minutes}M : ${remaining.seconds}S`
            : "15D : 00H : 00M : 00S"}
        </span>
        <Link
          href="/#trio-collection"
          className="hidden underline decoration-[#c8a46b] underline-offset-4 hover:text-white sm:inline"
        >
          Build 3-Pack
        </Link>
      </div>
    </div>
  );
}
