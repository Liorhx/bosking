"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Sparkles, Timer } from "lucide-react";

const CYCLE_SECONDS = 15 * 60;

function formatMinutesSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}M : ${String(secs).padStart(2, "0")}S`;
}

export function OfferCountdownBar() {
  const [secondsLeft, setSecondsLeft] = useState(CYCLE_SECONDS);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? CYCLE_SECONDS : prev - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  function handleCopyCode() {
    navigator.clipboard?.writeText("AVICHAL100").catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="border-b border-[#2a2115] bg-gradient-to-r from-[#1a140d] via-[#261c10] to-[#1a140d] px-3 py-1.5 text-center">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] font-semibold tracking-[0.1em] text-[#ead09a] uppercase sm:gap-x-2.5 sm:text-[11px] sm:tracking-[0.12em]">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#c8a46b]" />
          <span>Brand Launch Offer: ₹100 OFF · Use Code</span>
        </span>

        <button
          type="button"
          onClick={handleCopyCode}
          title="Copy coupon code AVICHAL100"
          className="inline-flex items-center gap-1 rounded-full border border-[#c8a46b] bg-[#c8a46b]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-widest text-[#fff2d4] transition hover:bg-[#c8a46b] hover:text-[#0b0a09] sm:text-[11px]"
        >
          <span>AVICHAL100</span>
          {copied ? (
            <Check className="h-3 w-3" />
          ) : (
            <Copy className="h-3 w-3 opacity-80" />
          )}
        </button>

        <span className="text-[#d6cbb8]">Limited Offer · Grab Fast</span>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a46b]/50 bg-[#0b0a09]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#fff2d4] sm:text-[11px]">
          <Timer className="h-3 w-3 text-[#c8a46b]" />
          {formatMinutesSeconds(secondsLeft)}
        </span>

        <Link
          href="/#trio-collection"
          className="hidden underline decoration-[#c8a46b] underline-offset-4 hover:text-white sm:inline"
        >
          Shop 3-Pack
        </Link>
      </div>
    </div>
  );
}
