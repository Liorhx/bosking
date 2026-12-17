"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";

const ATELIER_CARDS = [
  {
    title: "25%–30% Pure Oil",
    subtitle: "Lasts 10–16 Hours on Skin",
    description:
      "Built for Indian weather & long nights—high oil density gives bold projection without re-spraying.",
    image: "/editorial/long-lasting-splash.jpg",
    href: "/products/boskin-venom",
    tag: "Venom & Royal",
  },
  {
    title: "Smoked Oud & Damask Rose",
    subtitle: "Aged Agarwood + Molten Amber",
    description:
      "Rich resinous agarwood heart wrapped in velvet crimson rose petals and Kashmiri saffron threads.",
    image: "/editorial/oud-smoke-rose.jpg",
    href: "/products/boskin-royal",
    tag: "Boskin Royal",
  },
  {
    title: "Small-Batch Maceration",
    subtitle: "Hand-Blended in Brass Vessels",
    description:
      "Each batch is rested for 6 weeks and batch-coded so you can verify authenticity online.",
    image: "/editorial/brass-tray-pipette.jpg",
    href: "/products/boskin-sniper",
    tag: "Boskin Sniper",
  },
  {
    title: "Rare Botanical Reserve",
    subtitle: "Pink Pepper, Cedar & Saffron",
    description:
      "Crafted with cold-pressed bergamot, crushed pink pepper, white cedar curls, and pure amber.",
    image: "/editorial/ingredients-flatlay.jpg",
    href: "/products/boskin-phantom",
    tag: "Boskin Phantom",
  },
];

export function EditorialAtelierSection() {
  return (
    <section className="border-t border-[#2a241d] bg-[#0e0c0a] py-8 sm:py-11">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-2 border-b border-[#2a241d] pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
              Inside The Boskin Atelier
            </p>
            <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
              Pure Oils. Zero Compromises.
            </h2>
          </div>
          <p className="text-xs text-[#a69984]">
            Tap any ingredient story to explore the matching signature scent.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ATELIER_CARDS.map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ y: 14 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.07,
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
                      width={600}
                      height={600}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-[#c8a46b]/50 bg-[#0b0a09]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ead09a] backdrop-blur-sm">
                      {card.tag}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#c8a46b]">
                      {card.subtitle}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-[#f5efe6] group-hover:text-[#ead09a]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#a69984]">
                      {card.description}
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
