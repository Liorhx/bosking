"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Crosshair } from "lucide-react";
import { AmbientAura } from "@/components/motion/AmbientAura";
import { GunfireStage } from "@/components/motion/GunfireStage";
import {
  LUXURY_EASE,
  LivingShimmerPill,
  Tilt3DCard,
} from "@/components/motion/MotionPrimitives";
import { getScentTheme } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function LuxuryHeroShowcase({ products }: { products: Product[] }) {
  const showcaseList = products
    .filter((p) => p.slug !== "boskin-trio-collection")
    .slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [shotTrigger, setShotTrigger] = useState(0);

  useEffect(() => {
    if (paused || showcaseList.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % showcaseList.length);
      setShotTrigger((c) => c + 1);
    }, 6500);
    return () => window.clearInterval(id);
  }, [paused, showcaseList.length]);

  const active = showcaseList[activeIdx] || showcaseList[0];
  if (!active) return null;

  const theme = getScentTheme(active.slug);
  const primaryVariant = active.variants[0];

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-[#2a241d] transition-colors duration-700 lg:flex lg:min-h-[calc(100svh-108px)] lg:items-center"
      style={{ background: theme.heroBg }}
    >
      <AmbientAura />
      <GunfireStage
        accentHex={theme.accentHex}
        lightHex={theme.lightHex}
        shotTrigger={shotTrigger}
      />

      {/* Dynamic radial theme glow behind active bottle */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[8%] h-80 w-80 -translate-y-1/2 rounded-full blur-[110px] transition-all duration-700"
        style={{ background: theme.glowBg }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
        {/* 4-Perfume Interactive Switcher */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 sm:mb-7">
          {showcaseList.map((item, idx) => {
            const isSelected = idx === activeIdx;
            const itemTheme = getScentTheme(item.slug);
            const shortName = item.name.replace(/^Boskin\s+/i, "");
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setPaused(true);
                  setShotTrigger((c) => c + 1);
                }}
                style={{
                  borderColor: isSelected ? itemTheme.accentHex : undefined,
                  backgroundColor: isSelected ? itemTheme.badgeBg : undefined,
                  color: isSelected ? itemTheme.lightHex : undefined,
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                  isSelected
                    ? "shadow-[0_0_20px_rgba(0,0,0,0.45)]"
                    : "border-[#2a241d] bg-[#12100e]/80 text-[#a69984] hover:border-[#4b4032] hover:text-[#f5efe6]"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: itemTheme.accentHex }}
                />
                <span>0{idx + 1}</span>
                <span>{shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Minimal Vibe Copy */}
          <div className="order-2 lg:order-1 lg:col-span-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ y: 12, x: -6 }}
                animate={{ y: 0, x: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: LUXURY_EASE }}
              >
                <LivingShimmerPill className="rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] sm:text-[11px]">
                  <span style={{ color: theme.lightHex }}>
                    {theme.auraTag}
                  </span>
                </LivingShimmerPill>

                <h1 className="mt-4 font-display text-4xl leading-[1.02] font-bold uppercase tracking-tight text-[#f5efe6] sm:text-6xl lg:text-7xl">
                  {active.name}
                </h1>

                <p
                  className="mt-3 max-w-md text-base font-medium tracking-wide sm:text-xl"
                  style={{ color: theme.lightHex }}
                >
                  {theme.auraLine}
                </p>

                {/* Minimal CTAs */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <Link
                      href="/#collection"
                      style={{
                        backgroundColor: theme.accentHex,
                      }}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] shadow-lg transition hover:brightness-110"
                    >
                      <span>Explore Collection</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <Link
                      href="/#trio-collection"
                      style={{
                        borderColor: theme.borderHex,
                        color: theme.lightHex,
                      }}
                      className="inline-flex items-center gap-2 rounded-full border bg-[#0b0a09]/70 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition hover:bg-white/5"
                    >
                      <span>Build Trio</span>
                    </Link>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Tactical Crosshair + 3D Bottle */}
          <div className="order-1 mx-auto w-full max-w-xs sm:max-w-sm lg:order-2 lg:col-span-6 lg:max-w-md">
            <div className="relative">
              {/* Rotating sniper reticle ring around bottle */}
              <motion.div
                aria-hidden
                animate={{ rotate: 360 }}
                transition={{
                  duration: 28,
                  repeat: Infinity,
                  ease: "linear",
                }}
                style={{ borderColor: theme.borderHex }}
                className="pointer-events-none absolute -inset-4 rounded-full border border-dashed opacity-35"
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ scale: 0.94, x: 8 }}
                  animate={{ scale: [0.97, 1.015, 1], x: [6, -3, 0] }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.42, ease: LUXURY_EASE }}
                >
                  <Tilt3DCard intensity={10} floatIdle className="rounded-2xl">
                    <Link
                      href={`/products/${active.slug}`}
                      style={{ borderColor: theme.borderHex }}
                      className="group relative block overflow-hidden rounded-2xl border bg-[#141210] shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
                    >
                      {/* Tactical target lock-on corners */}
                      <Crosshair
                        className="pointer-events-none absolute top-3 right-3 z-20 h-5 w-5 opacity-75 transition group-hover:rotate-90"
                        style={{ color: theme.accentHex }}
                      />

                      <motion.div
                        aria-hidden
                        animate={{ x: ["-130%", "230%"] }}
                        transition={{
                          duration: 4.5,
                          repeat: Infinity,
                          repeatDelay: 3,
                          ease: "easeInOut",
                        }}
                        className="pointer-events-none absolute inset-y-0 z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                      />

                      <Image
                        src={active.image_url}
                        alt={active.name}
                        width={800}
                        height={800}
                        priority
                        className="aspect-square w-full object-cover transition duration-700 group-hover:scale-105"
                      />

                      <div className="flex items-center justify-between border-t border-[#2a241d] bg-[#110e0b]/95 px-4 py-2.5">
                        <p
                          className="font-display text-sm font-bold uppercase tracking-wider sm:text-base"
                          style={{ color: theme.lightHex }}
                        >
                          {active.name}
                        </p>
                        {primaryVariant && (
                          <span
                            style={{
                              backgroundColor: theme.badgeBg,
                              color: theme.lightHex,
                            }}
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          >
                            {primaryVariant.size_ml} · 30%–40% OIL
                          </span>
                        )}
                      </div>
                    </Link>
                  </Tilt3DCard>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
