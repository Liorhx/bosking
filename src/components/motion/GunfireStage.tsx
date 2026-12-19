"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface GunfireStageProps {
  accentHex: string;
  lightHex: string;
  shotTrigger: number;
}

const BURST_TIMES = [0, 0.04, 0.1, 0.15, 0.21, 0.27, 0.36, 1];
const CYCLE_DURATION = 1.9;

const TRACER_OFFSETS = [
  { id: 1, delayOffset: 0.03, angle: -18, duration: 0.33 },
  { id: 2, delayOffset: 0.24, angle: -15, duration: 0.31 },
  { id: 3, delayOffset: 0.45, angle: -21, duration: 0.34 },
];

const SHELL_OFFSETS = [
  { id: 1, delayOffset: 0.04, x: -34, y: 44, rot: -480 },
  { id: 2, delayOffset: 0.24, x: -48, y: 48, rot: -620 },
  { id: 3, delayOffset: 0.45, x: -26, y: 50, rot: -540 },
];

const SPARKS = [
  { id: 1, x: 42, y: -22, delayOffset: 0.03 },
  { id: 2, x: 64, y: 6, delayOffset: 0.24 },
  { id: 3, x: 52, y: -34, delayOffset: 0.45 },
  { id: 4, x: 72, y: 14, delayOffset: 0.04 },
];

function FiringGunRig({
  side,
  delay,
  accentHex,
  lightHex,
}: {
  side: "left" | "right";
  delay: number;
  accentHex: string;
  lightHex: string;
}) {
  const gradId = `gunMetal-${side}`;

  return (
    <div
      className={`absolute bottom-2 sm:bottom-5 ${
        side === "left" ? "left-2 sm:left-8" : "right-2 -scale-x-100 sm:right-8"
      }`}
    >
      {/* Recoiling firearm + directional muzzle blast */}
      <motion.div
        animate={{
          x: [0, -14, 3, -16, 2, -13, 0, 0],
          y: [0, 4, -1, 5, -1, 4, 0, 0],
          rotate: [-16, -26, -14, -28, -15, -25, -16, -16],
        }}
        transition={{
          duration: CYCLE_DURATION,
          delay,
          times: BURST_TIMES,
          repeat: Infinity,
          ease: "easeOut",
        }}
        className="relative origin-bottom-left"
      >
        <svg
          viewBox="0 0 260 120"
          className="h-16 w-36 drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:h-24 sm:w-56"
          fill="none"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#463f37" />
              <stop offset="50%" stopColor="#27221d" />
              <stop offset="100%" stopColor="#14110e" />
            </linearGradient>
          </defs>
          {/* Frame & barrel */}
          <path
            d="M18 38 H186 L194 26 H204 V38 H228 L234 45 L228 54 H126 L120 68 H92 L98 54 H86 L66 106 H32 L48 54 H22 L12 46 L18 38 Z"
            fill={`url(#${gradId})`}
            stroke={lightHex}
            strokeOpacity="0.9"
            strokeWidth="2.2"
          />
          {/* Slide highlight & serrations */}
          <path
            d="M28 43 H178 M194 42 H224 M44 38 L40 50 M54 38 L50 50 M64 38 L60 50"
            stroke={accentHex}
            strokeOpacity="0.85"
            strokeWidth="1.8"
          />
          {/* Grip texture */}
          <path
            d="M46 66 H66 M43 74 H63 M40 82 H60"
            stroke={lightHex}
            strokeOpacity="0.4"
            strokeWidth="1.6"
          />
          {/* Trigger guard */}
          <path
            d="M88 54 H116 L110 72 H82"
            stroke={lightHex}
            strokeOpacity="0.75"
            strokeWidth="1.8"
          />
        </svg>

        {/* Directional muzzle blast cone directly at barrel tip */}
        <motion.div
          animate={{
            scale: [0.1, 1.65, 0.15, 1.85, 0.15, 1.5, 0.1, 0.1],
            opacity: [0, 1, 0.05, 1, 0.05, 0.95, 0, 0],
          }}
          transition={{
            duration: CYCLE_DURATION,
            delay,
            times: BURST_TIMES,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute top-[10%] right-[-58px] flex h-20 w-24 origin-left items-center sm:top-[12%] sm:right-[-88px] sm:h-28 sm:w-36"
        >
          <div
            style={{
              background: `radial-gradient(circle at 20% 50%, #ffffff 0%, #fef08a 30%, ${accentHex} 60%, transparent 78%)`,
            }}
            className="absolute inset-0 rounded-full blur-[3px]"
          />
          <svg viewBox="0 0 140 100" className="relative h-full w-full">
            <polygon
              points="0,50 48,20 36,42 138,50 36,58 48,80"
              fill="#fffbeb"
            />
            <polygon
              points="10,50 28,6 32,40 84,22 44,50 84,78 32,60 28,94"
              fill={accentHex}
              opacity="0.9"
            />
          </svg>
        </motion.div>

        {/* Hot muzzle sparks */}
        {SPARKS.map((spark) => (
          <motion.span
            key={spark.id}
            style={{
              backgroundColor: "#fef08a",
              boxShadow: `0 0 8px ${accentHex}`,
            }}
            animate={{
              x: [0, spark.x],
              y: [0, spark.y],
              opacity: [0, 1, 0],
              scale: [0.5, 1.3, 0],
            }}
            transition={{
              duration: 0.24,
              delay: delay + spark.delayOffset,
              repeat: Infinity,
              repeatDelay: CYCLE_DURATION - 0.24,
              ease: "easeOut",
            }}
            className="absolute top-[34%] right-[-10px] h-1.5 w-3 rounded-full"
          />
        ))}

        {/* Gunsmoke plume */}
        <motion.div
          animate={{
            x: [0, 46],
            y: [0, -58],
            opacity: [0.45, 0],
            scale: [0.6, 2.3],
          }}
          transition={{
            duration: CYCLE_DURATION,
            delay,
            repeat: Infinity,
            ease: "easeOut",
          }}
          className="absolute top-0 right-[-12px] h-14 w-14 rounded-full bg-[#e5dccb]/25 blur-xl"
        />
      </motion.div>

      {/* Supersonic tracer rounds aligned to exact barrel tip */}
      <div className="pointer-events-none absolute bottom-[68px] left-[122px] sm:bottom-[104px] sm:left-[190px]">
        {TRACER_OFFSETS.map((round) => (
          <motion.div
            key={round.id}
            style={{
              rotate: `${round.angle}deg`,
              transformOrigin: "left center",
            }}
            animate={{
              x: [0, 1100],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: round.duration,
              delay: delay + round.delayOffset,
              repeat: Infinity,
              repeatDelay: CYCLE_DURATION - round.duration,
              ease: "easeOut",
            }}
            className="absolute top-0 left-0 flex items-center"
          >
            <span
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${accentHex} 45%, #fef08a 85%, #ffffff 100%)`,
                boxShadow: `0 0 16px ${accentHex}`,
              }}
              className="block h-[3px] w-32 rounded-full sm:w-56"
            />
            <span
              style={{
                backgroundColor: "#ffffff",
                boxShadow: `0 0 14px ${lightHex}`,
              }}
              className="h-2 w-4 rounded-r-full"
            />
          </motion.div>
        ))}
      </div>

      {/* Ejected spinning brass shell casings from ejection port */}
      <div className="pointer-events-none absolute bottom-[52px] left-[70px] sm:bottom-[78px] sm:left-[110px]">
        {SHELL_OFFSETS.map((shell) => (
          <motion.span
            key={shell.id}
            style={{
              backgroundColor: "#facc15",
              boxShadow: `0 0 8px ${accentHex}`,
            }}
            animate={{
              x: [0, shell.x * 0.5, shell.x],
              y: [0, -44, shell.y],
              rotate: [0, shell.rot],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 0.7,
              delay: delay + shell.delayOffset,
              repeat: Infinity,
              repeatDelay: CYCLE_DURATION - 0.7,
              ease: "easeOut",
            }}
            className="absolute h-1.5 w-3.5 rounded-[2px]"
          />
        ))}
      </div>
    </div>
  );
}

export function GunfireStage({
  accentHex,
  lightHex,
  shotTrigger,
}: GunfireStageProps) {
  const [burstFlash, setBurstFlash] = useState(false);

  useEffect(() => {
    if (shotTrigger === 0) return;
    const onId = window.setTimeout(() => setBurstFlash(true), 0);
    const offId = window.setTimeout(() => setBurstFlash(false), 320);
    return () => {
      window.clearTimeout(onId);
      window.clearTimeout(offId);
    };
  }, [shotTrigger]);

  return (
    <>
      {/* Background atmospheric layer (z-0) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_45%,transparent_24%,rgba(0,0,0,0.72)_88%)]" />
        <div
          className="absolute top-1/2 right-0 left-0 h-px opacity-20"
          style={{ backgroundColor: accentHex }}
        />
        <div
          className="absolute top-0 bottom-0 left-[72%] hidden w-px opacity-20 lg:block"
          style={{ backgroundColor: accentHex }}
        />

        {/* Ambient strobe from bottom-left */}
        <motion.div
          animate={{
            opacity: [0, 0.28, 0.02, 0.34, 0.02, 0.26, 0, 0],
          }}
          transition={{
            duration: CYCLE_DURATION,
            times: BURST_TIMES,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            background: `radial-gradient(circle at 12% 88%, ${lightHex}66 0%, ${accentHex}24 38%, transparent 72%)`,
          }}
          className="absolute inset-0"
        />

        {/* Ambient strobe from bottom-right */}
        <motion.div
          animate={{
            opacity: [0, 0.28, 0.02, 0.34, 0.02, 0.26, 0, 0],
          }}
          transition={{
            duration: CYCLE_DURATION,
            delay: 0.92,
            times: BURST_TIMES,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            background: `radial-gradient(circle at 88% 88%, ${lightHex}66 0%, ${accentHex}24 38%, transparent 72%)`,
          }}
          className="absolute inset-0"
        />
      </div>

      {/* Foreground firing guns layer (z-20) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <FiringGunRig
          side="left"
          delay={0}
          accentHex={accentHex}
          lightHex={lightHex}
        />
        <FiringGunRig
          side="right"
          delay={0.92}
          accentHex={accentHex}
          lightHex={lightHex}
        />

        {/* Instant explosive muzzle shockwave when switching scents */}
        <AnimatePresence>
          {burstFlash && (
            <motion.div
              key={shotTrigger}
              initial={{ opacity: 0.95, scale: 0.5 }}
              animate={{ opacity: 0, scale: 1.9 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              style={{
                background: `radial-gradient(circle at 65% 48%, #ffffff55 0%, ${lightHex}66 22%, ${accentHex}30 45%, transparent 72%)`,
              }}
              className="absolute inset-0"
            />
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
