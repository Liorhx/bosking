"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { AmbientAura } from "@/components/motion/AmbientAura";
import {
  LUXURY_EASE,
  LivingShimmerPill,
  Tilt3DCard,
} from "@/components/motion/MotionPrimitives";

export function LuxuryHeroShowcase() {
  return (
    <section className="relative overflow-hidden border-b border-[#2a241d] bg-[radial-gradient(circle_at_top,_#2c2113_0%,_#0b0a09_70%)]">
      <AmbientAura />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-12 lg:gap-10 lg:py-12">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <LivingShimmerPill className="rounded-full border border-[#c8a46b]/40 bg-[#18130e] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ead09a] sm:text-[11px]">
            Launch Window · ₹699 OFF 100ML
          </LivingShimmerPill>

          <motion.h1
            initial={{ y: 14 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.65, delay: 0.05, ease: LUXURY_EASE }}
            className="mt-3 font-display text-3xl leading-[1.1] font-bold uppercase tracking-tight text-[#f5efe6] sm:text-5xl lg:text-6xl"
          >
            Bosking Sniper.
            <motion.span
              initial={{ x: -8 }}
              animate={{ x: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: LUXURY_EASE }}
              className="block font-semibold text-[#ead09a]"
            >
              Precision Luxury.
            </motion.span>
          </motion.h1>

          <motion.p
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: LUXURY_EASE }}
            className="mt-3 max-w-xl text-xs leading-relaxed text-[#bfb29d] sm:text-sm"
          >
            Crafted with 25%–30% pure perfume oil for 10+ hour longevity. Every
            Bosking bottle is batch-numbered, sealed in luxury matte casing, and
            tracked live to your door.
          </motion.p>

          <motion.div
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.55, delay: 0.25, ease: LUXURY_EASE }}
            className="mt-5 flex flex-wrap items-center gap-3"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/products/bosking-sniper"
                className="relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[#c8a46b] px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] shadow-[0_0_24px_rgba(200,164,107,0.28)] transition hover:bg-[#ead09a] sm:px-6"
              >
                <span>Shop Sniper · ₹2,999</span>
                <span className="text-[10px] line-through opacity-70">₹3,698</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/products/bosking-discovery-set"
                className="inline-flex items-center gap-2 rounded-full border border-[#c8a46b]/60 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#ead09a] transition hover:bg-[#c8a46b]/10"
              >
                Try 4 Scents · ₹699
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* 3D Floating & Interactive Tilting Bottle Showcase */}
        <motion.div
          initial={{ scale: 0.97, y: 10 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: LUXURY_EASE }}
          className="order-1 mx-auto w-full max-w-sm lg:order-2 lg:col-span-5 lg:max-w-none"
        >
          <Tilt3DCard intensity={9} floatIdle className="rounded-2xl">
            <Link
              href="/products/bosking-sniper"
              className="group relative block overflow-hidden rounded-2xl border border-[#c8a46b]/50 bg-[#141210] shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
            >
              {/* Moving specular sheen sweep */}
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
                src="/perfumes/bosking-sniper.jpg"
                alt="Bosking Sniper Eau de Parfum Pour Homme 100ml"
                width={800}
                height={800}
                priority
                className="aspect-square w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="flex items-center justify-between border-t border-[#2a241d] bg-[#110e0b]/95 px-4 py-2.5">
                <div>
                  <p className="font-display text-lg text-[#ead09a]">
                    Bosking Sniper
                  </p>
                  <p className="text-[11px] text-[#a69984]">
                    Eau de Parfum · Pour Homme · 100ml
                  </p>
                </div>
                <span className="rounded-full bg-[#c8a46b]/15 px-3 py-1 text-xs font-semibold text-[#ead09a]">
                  ₹2,999
                </span>
              </div>
            </Link>
          </Tilt3DCard>
        </motion.div>
      </div>
    </section>
  );
}
