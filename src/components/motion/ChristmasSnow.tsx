"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const SNOWFLAKES = [
  { left: "4%", size: 4, duration: 11, delay: 0, drift: 16, gold: false },
  { left: "11%", size: 3, duration: 14, delay: 1.5, drift: -14, gold: true },
  { left: "18%", size: 5, duration: 12, delay: 0.7, drift: 12, gold: false },
  { left: "26%", size: 3, duration: 15, delay: 2.3, drift: -18, gold: false },
  { left: "34%", size: 4, duration: 10, delay: 1.1, drift: 14, gold: true },
  { left: "43%", size: 5, duration: 13, delay: 0.4, drift: -12, gold: false },
  { left: "51%", size: 3, duration: 16, delay: 2.9, drift: 15, gold: false },
  { left: "59%", size: 4, duration: 11, delay: 1.8, drift: -16, gold: true },
  { left: "67%", size: 5, duration: 13, delay: 0.9, drift: 18, gold: false },
  { left: "75%", size: 3, duration: 15, delay: 2.1, drift: -14, gold: false },
  { left: "83%", size: 4, duration: 12, delay: 0.5, drift: 12, gold: true },
  { left: "91%", size: 5, duration: 14, delay: 1.6, drift: -16, gold: false },
  { left: "96%", size: 3, duration: 11, delay: 2.6, drift: 10, gold: false },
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
            top: "-16px",
            width: flake.size,
            height: flake.size,
          }}
          animate={{
            y: ["0vh", "105vh"],
            x: [0, flake.drift, 0],
            opacity: [0, 0.55, 0.45, 0],
          }}
          transition={{
            duration: flake.duration,
            delay: flake.delay,
            repeat: Infinity,
            ease: "linear",
          }}
          className={`absolute rounded-full ${
            flake.gold
              ? "bg-[#ead09a] shadow-[0_0_8px_rgba(234,208,154,0.65)]"
              : "bg-white/75 shadow-[0_0_6px_rgba(255,255,255,0.4)]"
          }`}
        />
      ))}
    </div>
  );
}
