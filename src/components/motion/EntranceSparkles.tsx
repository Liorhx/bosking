"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const SHIMMER_SPECKS = [
  { x: "8%", y: "82%", dx: -18, dy: -220, size: 5, delay: 0.05, dur: 2.2 },
  { x: "14%", y: "74%", dx: 24, dy: -260, size: 4, delay: 0.15, dur: 2.4 },
  { x: "20%", y: "88%", dx: -12, dy: -240, size: 6, delay: 0.08, dur: 2.1 },
  { x: "27%", y: "66%", dx: 16, dy: -210, size: 3, delay: 0.22, dur: 2.5 },
  { x: "34%", y: "85%", dx: -20, dy: -280, size: 5, delay: 0.1, dur: 2.3 },
  { x: "41%", y: "72%", dx: 22, dy: -230, size: 4, delay: 0.18, dur: 2.2 },
  { x: "48%", y: "90%", dx: -14, dy: -300, size: 7, delay: 0.02, dur: 2.5 },
  { x: "55%", y: "78%", dx: 18, dy: -250, size: 5, delay: 0.14, dur: 2.3 },
  { x: "62%", y: "84%", dx: -24, dy: -270, size: 4, delay: 0.09, dur: 2.4 },
  { x: "69%", y: "70%", dx: 14, dy: -220, size: 6, delay: 0.2, dur: 2.1 },
  { x: "76%", y: "86%", dx: -16, dy: -260, size: 5, delay: 0.06, dur: 2.3 },
  { x: "83%", y: "75%", dx: 20, dy: -240, size: 4, delay: 0.16, dur: 2.2 },
  { x: "90%", y: "88%", dx: -12, dy: -280, size: 6, delay: 0.12, dur: 2.4 },
  { x: "24%", y: "45%", dx: 28, dy: -180, size: 4, delay: 0.25, dur: 2.0 },
  { x: "52%", y: "48%", dx: -22, dy: -190, size: 5, delay: 0.22, dur: 2.1 },
  { x: "78%", y: "44%", dx: 18, dy: -175, size: 4, delay: 0.28, dur: 2.0 },
  { x: "38%", y: "58%", dx: 15, dy: -200, size: 6, delay: 0.11, dur: 2.2 },
  { x: "65%", y: "55%", dx: -19, dy: -210, size: 5, delay: 0.17, dur: 2.2 },
];

export function EntranceSparkles() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 3100);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          {/* Soft golden luxury mist flash on entry */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: [0, 0.32, 0], scale: [0.85, 1.15, 1.3] }}
            transition={{ duration: 2.6, ease: "easeOut" }}
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(234,208,154,0.22)_0%,_transparent_65%)]"
          />

          {/* Rising champagne-gold shimmer particles */}
          {SHIMMER_SPECKS.map((s, idx) => (
            <motion.span
              key={idx}
              style={{
                left: s.x,
                top: s.y,
                width: s.size,
                height: s.size,
              }}
              initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
              animate={{
                opacity: [0, 1, 0.9, 0],
                scale: [0, 1.3, 1, 0.3],
                x: s.dx,
                y: s.dy,
              }}
              transition={{
                duration: s.dur,
                delay: s.delay,
                ease: "easeOut",
              }}
              className="absolute rounded-full bg-[#fff1cc] shadow-[0_0_12px_2px_rgba(234,208,154,0.85)]"
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
