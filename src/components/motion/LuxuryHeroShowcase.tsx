"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Crosshair } from "lucide-react";
import { AmbientAura } from "@/components/motion/AmbientAura";
import { GunfireStage } from "@/components/motion/GunfireStage";
import {
  LUXURY_EASE,
  LivingShimmerPill,
  Tilt3DCard,
} from "@/components/motion/MotionPrimitives";
import { getScentTheme, resolveVariantImageUrl } from "@/lib/scent-themes";
import type { Product } from "@/types";

interface HeroSlide {
  key: string;
  product: Product;
  sizeMl: string;
  imageUrl: string;
}

export function LuxuryHeroShowcase({ products }: { products: Product[] }) {
  const slides = useMemo(() => {
    const base = products
      .filter((p) => p.slug !== "boskin-trio-collection")
      .slice(0, 4);

    const list30: HeroSlide[] = [];
    const list50: HeroSlide[] = [];

    for (const p of base) {
      const v30 = p.variants?.find((v) => v.size_ml.toLowerCase() === "30ml");
      if (v30) {
        list30.push({
          key: `${p.id}-30ml`,
          product: p,
          sizeMl: v30.size_ml,
          imageUrl: resolveVariantImageUrl(
            p.slug,
            v30.size_ml,
            p.image_url,
            v30.image_url
          ),
        });
      }

      const v50 =
        p.variants?.find((v) => v.size_ml.toLowerCase() === "50ml") ||
        p.variants?.[0];
      if (v50) {
        list50.push({
          key: `${p.id}-${v50.size_ml}`,
          product: p,
          sizeMl: v50.size_ml,
          imageUrl: resolveVariantImageUrl(
            p.slug,
            v50.size_ml,
            p.image_url,
            v50.image_url
          ),
        });
      }
    }

    return [...list30, ...list50];
  }, [products]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [shotTrigger, setShotTrigger] = useState(0);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
      setShotTrigger((c) => c + 1);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  const activeSlide = slides[activeIdx] || slides[0];
  if (!activeSlide) return null;

  const active = activeSlide.product;
  const theme = getScentTheme(active.slug);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-[#2a241d] transition-colors duration-700"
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

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-3 pb-18 sm:px-6 sm:pt-6 sm:pb-22 lg:pt-8 lg:pb-24">
        <div className="grid items-center gap-4 lg:grid-cols-12 lg:gap-8">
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

                <h1 className="mt-2.5 font-display text-3xl leading-[1.02] font-bold uppercase tracking-tight text-[#f5efe6] sm:mt-3.5 sm:text-5xl lg:text-6xl">
                  {active.name}
                </h1>

                <p
                  className="mt-2 max-w-md text-sm font-medium tracking-wide sm:mt-3 sm:text-lg"
                  style={{ color: theme.lightHex }}
                >
                  {theme.auraLine}
                </p>

                {/* Minimal CTAs */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <Link
                      href="/#collection"
                      style={{
                        backgroundColor: theme.accentHex,
                      }}
                      className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#0b0a09] shadow-lg transition hover:brightness-110 sm:px-6 sm:py-3 sm:text-xs"
                    >
                      <span>Explore Collection</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
                      className="inline-flex items-center gap-2 rounded-full border bg-[#0b0a09]/70 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:bg-white/5 sm:px-6 sm:py-3 sm:text-xs"
                    >
                      <span>Build Trio</span>
                    </Link>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Tactical Crosshair + 3D Bottle */}
          <div className="order-1 mx-auto w-full max-w-[205px] sm:max-w-[260px] lg:order-2 lg:col-span-6 lg:max-w-[360px]">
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
                  key={activeSlide.key}
                  initial={{ scale: 0.94, x: 10 }}
                  animate={{
                    scale: [0.97, 1.025, 0.99, 1.01, 1],
                    x: [8, -4, 3, -1, 0],
                  }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.36, ease: LUXURY_EASE }}
                >
                  <Tilt3DCard intensity={10} floatIdle className="rounded-2xl">
                    <Link
                      href={`/products/${active.slug}?size=${encodeURIComponent(activeSlide.sizeMl)}`}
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
                        src={activeSlide.imageUrl}
                        alt={`${active.name} ${activeSlide.sizeMl}`}
                        width={720}
                        height={720}
                        sizes="(max-width: 640px) 205px, (max-width: 1024px) 260px, 360px"
                        priority={activeIdx === 0}
                        fetchPriority={activeIdx === 0 ? "high" : "auto"}
                        className="aspect-square w-full object-cover transition duration-700 group-hover:scale-105"
                      />

                      <div className="flex items-center justify-between border-t border-[#2a241d] bg-[#110e0b]/95 px-4 py-2.5">
                        <p
                          className="font-display text-sm font-bold uppercase tracking-wider sm:text-base"
                          style={{ color: theme.lightHex }}
                        >
                          {active.name}
                        </p>
                        <span
                          style={{
                            backgroundColor: theme.badgeBg,
                            color: theme.lightHex,
                          }}
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                        >
                          {activeSlide.sizeMl} · 30%–40% OIL
                        </span>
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
