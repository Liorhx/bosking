"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Crown, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { AmbientAura } from "@/components/motion/AmbientAura";
import {
  LUXURY_EASE,
  LivingShimmerPill,
  Tilt3DCard,
} from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function LuxuryHeroShowcase({ products }: { products: Product[] }) {
  const { addItem } = useCart();
  const showcaseList = products
    .filter((p) => p.slug !== "boskin-trio-collection")
    .slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || showcaseList.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % showcaseList.length);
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
      className="relative overflow-hidden border-b border-[#2a241d] transition-colors duration-700"
      style={{ background: theme.heroBg }}
    >
      <AmbientAura />

      {/* Dynamic radial theme glow behind active bottle */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[8%] h-80 w-80 -translate-y-1/2 rounded-full blur-[110px] transition-all duration-700"
        style={{ background: theme.glowBg }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:py-11">
        {/* 4-Perfume Interactive Theme Switcher Bar */}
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
          {/* Left Copy & Notes */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ y: 10 }}
                animate={{ y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: LUXURY_EASE }}
              >
                <LivingShimmerPill
                  className="rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] sm:text-[11px]"
                >
                  <span style={{ color: theme.lightHex }}>
                    {theme.moodLabel} · Launch ₹699
                  </span>
                </LivingShimmerPill>

                <h1 className="mt-3 font-display text-3xl leading-[1.08] font-bold uppercase tracking-tight text-[#f5efe6] sm:text-5xl lg:text-6xl">
                  {active.name}.
                  <span
                    className="mt-1 block text-xl font-semibold tracking-normal normal-case sm:text-3xl"
                    style={{ color: theme.lightHex }}
                  >
                    {active.subtitle}
                  </span>
                </h1>

                <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#cfc3af] sm:text-sm">
                  {active.description}
                </p>

                {/* Key Notes & Longevity */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {[...active.top_notes.slice(0, 2), ...active.base_notes.slice(0, 2)].map(
                    (note) => (
                      <span
                        key={note}
                        style={{ borderColor: theme.borderHex }}
                        className="rounded-full border bg-[#0b0a09]/70 px-3 py-1 text-[11px] font-medium text-[#f5efe6]"
                      >
                        {note}
                      </span>
                    )
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#181512] px-3 py-1 text-[11px] text-[#cbb896]">
                    <Clock className="h-3 w-3" style={{ color: theme.accentHex }} />
                    {active.longevity}
                  </span>
                </div>

                {/* CTAs */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {primaryVariant && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() =>
                        addItem({
                          productId: active.id,
                          variantId: primaryVariant.id,
                          slug: active.slug,
                          name: active.name,
                          sizeMl: primaryVariant.size_ml,
                          priceInr: primaryVariant.price_inr,
                          imageUrl: active.image_url,
                        })
                      }
                      style={{
                        backgroundColor: theme.accentHex,
                      }}
                      className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] shadow-lg transition hover:brightness-110 sm:px-6"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>
                        Add {primaryVariant.size_ml} ·{" "}
                        {formatINR(primaryVariant.price_inr)}
                      </span>
                      {primaryVariant.compare_at_inr && (
                        <span className="text-[10px] line-through opacity-75">
                          {formatINR(primaryVariant.compare_at_inr)}
                        </span>
                      )}
                    </motion.button>
                  )}

                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                    <Link
                      href={`/products/${active.slug}`}
                      style={{
                        borderColor: theme.borderHex,
                        color: theme.lightHex,
                      }}
                      className="inline-flex items-center gap-2 rounded-full border bg-[#0b0a09]/60 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition hover:bg-white/5"
                    >
                      <span>View Notes</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right 3D Floating Bottle + Ingredient Inset */}
          <div className="order-1 mx-auto w-full max-w-sm lg:order-2 lg:col-span-5 lg:max-w-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ scale: 0.96, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.4, ease: LUXURY_EASE }}
              >
                <Tilt3DCard intensity={9} floatIdle className="rounded-2xl">
                  <Link
                    href={`/products/${active.slug}`}
                    style={{ borderColor: theme.borderHex }}
                    className="group relative block overflow-hidden rounded-2xl border bg-[#141210] shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
                  >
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

                    {/* Small floating ingredient preview badge */}
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b0a09]/80 p-1.5 pr-2.5 backdrop-blur-md">
                      <Image
                        src={theme.editorialImage}
                        alt="Raw ingredients"
                        width={40}
                        height={40}
                        className="h-9 w-9 rounded-lg object-cover"
                      />
                      <div className="text-left">
                        <p className="text-[9px] uppercase tracking-widest text-[#a69984]">
                          Extract
                        </p>
                        <p
                          className="text-[10px] font-semibold"
                          style={{ color: theme.lightHex }}
                        >
                          {active.concentration.split(" ")[0]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#2a241d] bg-[#110e0b]/95 px-4 py-2.5">
                      <div>
                        <p
                          className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide sm:text-lg"
                          style={{ color: theme.lightHex }}
                        >
                          <Crown
                            className="h-3.5 w-3.5"
                            style={{ color: theme.accentHex }}
                          />
                          {active.name}
                        </p>
                        <p className="text-[11px] text-[#a69984]">
                          {active.concentration}
                        </p>
                      </div>
                      {primaryVariant && (
                        <span
                          style={{
                            backgroundColor: theme.badgeBg,
                            color: theme.lightHex,
                          }}
                          className="rounded-full px-3 py-1 text-xs font-bold"
                        >
                          {formatINR(primaryVariant.price_inr)}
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
    </section>
  );
}
