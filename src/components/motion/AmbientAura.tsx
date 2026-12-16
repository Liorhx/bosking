"use client";

import { motion } from "framer-motion";

const PARTICLES = [
  { left: "8%", top: "18%", size: 4, duration: 7, delay: 0 },
  { left: "22%", top: "68%", size: 3, duration: 9, delay: 1.2 },
  { left: "41%", top: "24%", size: 5, duration: 8, delay: 0.6 },
  { left: "58%", top: "76%", size: 3, duration: 10, delay: 2.1 },
  { left: "74%", top: "20%", size: 4, duration: 7.5, delay: 0.9 },
  { left: "89%", top: "62%", size: 5, duration: 8.5, delay: 1.7 },
  { left: "93%", top: "30%", size: 3, duration: 6.8, delay: 0.3 },
];

export function AmbientAura() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Slow breathing warm gold aura */}
      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.35, 0.55, 0.35],
        }}
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#c8a46b]/15 blur-3xl sm:h-[32rem] sm:w-[32rem]"
      />

      {/* Ambient floating scent dust particles */}
      {PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [0, -28, 0],
            x: [0, idx % 2 === 0 ? 12 : -12, 0],
            opacity: [0.12, 0.65, 0.12],
            scale: [0.85, 1.25, 0.85],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute rounded-full bg-[#ead09a] shadow-[0_0_10px_rgba(234,208,154,0.5)]"
        />
      ))}
    </div>
  );
}
