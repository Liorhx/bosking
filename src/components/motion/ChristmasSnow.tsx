"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const SNOWFLAKES = [
  { left: "3%", size: 12, duration: 9.5, delay: 0, drift: 18, gold: false },
  { left: "7%", size: 10, duration: 12, delay: 2.4, drift: -14, gold: true },
  { left: "11%", size: 14, duration: 11, delay: 0.9, drift: 16, gold: false },
  { left: "15%", size: 11, duration: 13.5, delay: 4.1, drift: -18, gold: true },
  { left: "19%", size: 13, duration: 10.5, delay: 1.7, drift: 14, gold: false },
  { left: "23%", size: 9, duration: 14, delay: 5.5, drift: -12, gold: false },
  { left: "27%", size: 14, duration: 11.5, delay: 0.4, drift: 20, gold: true },
  { left: "31%", size: 11, duration: 12.5, delay: 3.2, drift: -16, gold: false },
  { left: "35%", size: 15, duration: 10, delay: 6.1, drift: 15, gold: false },
  { left: "39%", size: 10, duration: 13, delay: 1.4, drift: -15, gold: true },
  { left: "43%", size: 13, duration: 11, delay: 4.8, drift: 18, gold: false },
  { left: "47%", size: 12, duration: 9.8, delay: 2.1, drift: -14, gold: false },
  { left: "51%", size: 15, duration: 12.8, delay: 0.6, drift: 16, gold: true },
  { left: "55%", size: 10, duration: 14.2, delay: 3.9, drift: -20, gold: false },
  { left: "59%", size: 13, duration: 10.8, delay: 5.2, drift: 14, gold: true },
  { left: "63%", size: 11, duration: 12.2, delay: 1.2, drift: -12, gold: false },
  { left: "67%", size: 14, duration: 11.4, delay: 6.7, drift: 18, gold: false },
  { left: "71%", size: 10, duration: 13.6, delay: 2.8, drift: -16, gold: true },
  { left: "75%", size: 15, duration: 10.2, delay: 0.3, drift: 15, gold: false },
  { left: "79%", size: 11, duration: 12.6, delay: 4.4, drift: -14, gold: false },
  { left: "83%", size: 13, duration: 11.8, delay: 1.9, drift: 17, gold: true },
  { left: "87%", size: 10, duration: 14, delay: 5.8, drift: -18, gold: false },
  { left: "91%", size: 14, duration: 10.6, delay: 2.6, drift: 14, gold: false },
  { left: "95%", size: 12, duration: 12.4, delay: 0.8, drift: -15, gold: true },
  { left: "14%", size: 12, duration: 11.2, delay: 7.1, drift: 12, gold: false },
  { left: "49%", size: 11, duration: 10.9, delay: 7.8, drift: -13, gold: true },
  { left: "73%", size: 13, duration: 11.6, delay: 6.9, drift: 15, gold: false },
  { left: "89%", size: 11, duration: 13.1, delay: 7.4, drift: -12, gold: true },
];

export function ChristmasSnow() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 450);
    return () => window.clearTimeout(id);
  }, []);

  if (!ready) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {SNOWFLAKES.map((flake, idx) => (
        <motion.span
          key={idx}
          style={{
            left: flake.left,
            top: "-22px",
            width: flake.size,
            height: flake.size,
          }}
          animate={{
            y: ["0vh", "106vh"],
            x: [0, flake.drift, 0],
            rotate: [0, idx % 2 === 0 ? 180 : -180],
            opacity: [0, 0.72, 0.62, 0],
          }}
          transition={{
            duration: flake.duration,
            delay: flake.delay,
            repeat: Infinity,
            ease: "linear",
          }}
          className={`absolute will-change-transform ${
            flake.gold
              ? "text-[#ead09a] drop-shadow-[0_0_6px_rgba(234,208,154,0.65)]"
              : "text-white/85 drop-shadow-[0_0_5px_rgba(255,255,255,0.45)]"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-full w-full"
          >
            <line x1="12" y1="2" x2="12" y2="22" />
            <line x1="3.34" y1="7" x2="20.66" y2="17" />
            <line x1="20.66" y1="7" x2="3.34" y2="17" />
            <path d="M9.5 4.5 12 7l2.5-2.5" />
            <path d="M9.5 19.5 12 17l2.5 2.5" />
            <path d="M4.3 10.4 7.7 9.5 6.8 6.1" />
            <path d="M17.2 17.9 16.3 14.5 19.7 13.6" />
            <path d="M19.7 10.4 16.3 9.5 17.2 6.1" />
            <path d="M6.8 17.9 7.7 14.5 4.3 13.6" />
          </svg>
        </motion.span>
      ))}
    </div>
  );
}
