"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";

const ATELIER_CARDS = [
  {
    title: "Very Long Lasting",
    subtitle: "30%–40% Oil Concentration",
    image: "/editorial/long-lasting-splash.jpg",
    href: "/products/boskin-venom",
    tag: "Venom",
  },
  {
    title: "Smoked Oud & Rose",
    subtitle: "Assam Agarwood & Amber",
    image: "/editorial/oud-smoke-rose.jpg",
    href: "/products/boskin-royal",
    tag: "Royal",
  },
  {
    title: "Small-Batch Blend",
    subtitle: "Aged for Rich Aroma",
    image: "/editorial/brass-tray-pipette.jpg",
    href: "/products/boskin-sniper",
    tag: "Sniper",
  },
  {
    title: "Natural Ingredients",
    subtitle: "Saffron, Pepper & Cedar",
    image: "/editorial/ingredients-flatlay.jpg",
    href: "/products/boskin-phantom",
    tag: "Phantom",
  },
];

export function EditorialAtelierSection() {
  return (
    <section className="border-t border-[#2a241d] bg-[#0e0c0a] py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="border-b border-[#2a241d] pb-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            Ingredients
          </p>
          <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
            Crafted to Last
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ATELIER_CARDS.map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ y: 12 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.06,
                ease: LUXURY_EASE,
              }}
            >
              <Tilt3DCard intensity={5} className="h-full rounded-2xl">
                <Link
                  href={card.href}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#2a241d] bg-[#141210] transition hover:border-[#c8a46b]/60"
                >
                  <div className="relative aspect-square overflow-hidden">
                    <Image
                      src={card.image}
                      alt={card.title}
                      width={520}
                      height={520}
                      sizes="(max-width: 640px) 46vw, 260px"
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-[#c8a46b]/50 bg-[#0b0a09]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ead09a] backdrop-blur-sm">
                      {card.tag}
                    </span>
                  </div>
                  <div className="p-3 sm:p-4">
                    <h3 className="text-sm font-bold text-[#f5efe6] group-hover:text-[#ead09a] sm:text-base">
                      {card.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#a69984]">
                      {card.subtitle}
                    </p>
                  </div>
                </Link>
              </Tilt3DCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
