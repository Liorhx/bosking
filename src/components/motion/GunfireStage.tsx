"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface GunfireStageProps {
  accentHex: string;
  lightHex: string;
  shotTrigger: number;
}

const TRACERS = [
  { id: 1, top: "24%", delay: 0.15, duration: 1.05, angle: -4 },
  { id: 2, top: "48%", delay: 1.25, duration: 0.95, angle: 2 },
  { id: 3, top: "68%", delay: 2.35, duration: 1.1, angle: -2 },
];

const SHELLS = [
  { id: 1, left: "14%", top: "42%", delay: 0.2, x: -38, y: 76, rotate: -220 },
  { id: 2, left: "82%", top: "54%", delay: 1.3, x: 42, y: 82, rotate: 240 },
];

export function GunfireStage({
  accentHex,
  lightHex,
  shotTrigger,
}: GunfireStageProps) {
  const [burstFlash, setBurstFlash] = useState(false);

  useEffect(() => {
    if (shotTrigger === 0) return;
    const onId = window.setTimeout(() => setBurstFlash(true), 0);
    const offId = window.setTimeout(() => setBurstFlash(false), 380);
    return () => {
      window.clearTimeout(onId);
      window.clearTimeout(offId);
    };
  }, [shotTrigger]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle tactical rangefinder crosshair grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,transparent_28%,rgba(0,0,0,0.65)_88%)]" />
      <div
        className="absolute top-1/2 left-0 right-0 h-px opacity-15"
        style={{ backgroundColor: accentHex }}
      />
      <div
        className="absolute top-0 bottom-0 left-[72%] hidden w-px opacity-15 lg:block"
        style={{ backgroundColor: accentHex }}
      />

      {/* Left tactical pistol silhouette + muzzle flash starburst */}
      <div className="absolute bottom-5 -left-2 z-0 opacity-85 sm:bottom-10 sm:left-3">
        <svg
          viewBox="0 0 220 90"
          className="h-12 w-32 sm:h-20 sm:w-52"
          fill="none"
        >
          <path
            d="M12 42 H148 L156 32 H166 V44 H174 V52 H112 L92 78 H64 L76 54 H22 L12 42 Z"
            fill="#14110e"
            stroke={accentHex}
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          <rect
            x="40"
            y="45"
            width="62"
            height="4"
            rx="2"
            fill={accentHex}
            fillOpacity="0.4"
          />
        </svg>

        {/* Left muzzle flash starburst + core glow */}
        <motion.div
          animate={{
            scale: [0.15, 1.45, 0.15, 1.2, 0.15],
            opacity: [0, 1, 0, 0.95, 0],
          }}
          transition={{
            duration: 2.2,
            times: [0, 0.05, 0.14, 0.21, 0.32],
            repeat: Infinity,
            ease: "easeOut",
          }}
          className="absolute top-1 right-[-20px] flex h-16 w-16 items-center justify-center sm:top-2.5 sm:right-[-28px] sm:h-24 sm:w-24"
        >
          <div
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${lightHex} 34%, ${accentHex} 62%, transparent 76%)`,
            }}
            className="absolute inset-1 rounded-full blur-[2px]"
          />
          <svg viewBox="0 0 100 100" className="relative h-full w-full">
            <polygon
              points="50,2 58,38 98,50 58,62 50,98 42,62 2,50 42,38"
              fill="#fff7e2"
              opacity="0.95"
            />
            <polygon
              points="20,20 48,42 80,20 58,50 80,80 50,58 20,80 42,50"
              fill={accentHex}
              opacity="0.75"
            />
          </svg>
        </motion.div>

        {/* Rising barrel smoke wisp */}
        <motion.div
          animate={{
            y: [-4, -48],
            opacity: [0.28, 0],
            scale: [0.8, 1.9],
          }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeOut",
          }}
          className="absolute -top-2 right-0 h-11 w-11 rounded-full bg-white/15 blur-xl"
        />
      </div>

      {/* Right mirrored tactical silhouette + muzzle flash starburst */}
      <div className="absolute top-12 -right-2 z-0 opacity-75 sm:right-3">
        <svg
          viewBox="0 0 220 90"
          className="h-12 w-32 -scale-x-100 sm:h-18 sm:w-48"
          fill="none"
        >
          <path
            d="M12 42 H148 L156 32 H166 V44 H174 V52 H112 L92 78 H64 L76 54 H22 L12 42 Z"
            fill="#14110e"
            stroke={accentHex}
            strokeOpacity="0.58"
            strokeWidth="1.6"
          />
        </svg>
        <motion.div
          animate={{
            scale: [0.15, 1.4, 0.15],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 2.2,
            delay: 1.05,
            times: [0, 0.08, 0.25],
            repeat: Infinity,
            ease: "easeOut",
          }}
          className="absolute top-1 -left-5 flex h-14 w-14 items-center justify-center sm:top-2 sm:-left-7 sm:h-20 sm:w-20"
        >
          <div
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${lightHex} 35%, ${accentHex} 60%, transparent 75%)`,
            }}
            className="absolute inset-1 rounded-full blur-[2px]"
          />
          <svg viewBox="0 0 100 100" className="relative h-full w-full">
            <polygon
              points="50,2 58,38 98,50 58,62 50,98 42,62 2,50 42,38"
              fill="#fff7e2"
              opacity="0.95"
            />
          </svg>
        </motion.div>
      </div>

      {/* High-velocity bullet tracers with glowing projectile tips */}
      {TRACERS.map((tracer) => (
        <motion.div
          key={tracer.id}
          style={{
            top: tracer.top,
            rotate: `${tracer.angle}deg`,
          }}
          animate={{
            x: ["-15vw", "112vw"],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: tracer.duration,
            delay: tracer.delay,
            repeat: Infinity,
            repeatDelay: 1.5,
            ease: "easeIn",
          }}
          className="absolute left-0 flex items-center"
        >
          <span
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accentHex} 65%, ${lightHex} 100%)`,
              boxShadow: `0 0 14px ${accentHex}`,
            }}
            className="block h-[2.5px] w-28 rounded-full sm:w-48"
          />
          <span
            style={{
              backgroundColor: "#ffffff",
              boxShadow: `0 0 12px ${lightHex}`,
            }}
            className="h-1.5 w-3 rounded-r-full"
          />
        </motion.div>
      ))}

      {/* Ejected brass shell casings */}
      {SHELLS.map((shell) => (
        <motion.span
          key={shell.id}
          style={{
            left: shell.left,
            top: shell.top,
            backgroundColor: lightHex,
            boxShadow: `0 0 8px ${accentHex}`,
          }}
          animate={{
            x: [0, shell.x],
            y: [0, -24, shell.y],
            rotate: [0, shell.rotate],
            opacity: [0, 0.95, 0],
          }}
          transition={{
            duration: 1.1,
            delay: shell.delay,
            repeat: Infinity,
            repeatDelay: 1.5,
            ease: "easeOut",
          }}
          className="absolute h-1.5 w-3 rounded-[2px]"
        />
      ))}

      {/* Instant muzzle impact flash triggered when switching scents */}
      <AnimatePresence>
        {burstFlash && (
          <motion.div
            key={shotTrigger}
            initial={{ opacity: 0.85, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.7 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: "easeOut" }}
            style={{
              background: `radial-gradient(circle at 65% 50%, ${lightHex}55 0%, ${accentHex}22 35%, transparent 70%)`,
            }}
            className="absolute inset-0"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
