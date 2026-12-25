"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";
import { getScentTheme } from "@/lib/scent-themes";

interface BlendCard {
  image: string;
  title: string;
  subtitle: string;
  badge: string;
}

interface BlendGalleryConfig {
  eyebrow: string;
  heading: string;
  cards: BlendCard[];
}

const BLEND_GALLERIES: Record<string, BlendGalleryConfig> = {
  "boskin-phantom": {
    eyebrow: "Blend No. 1 · Raw Formulation",
    heading: "Inside Boskin Phantom",
    cards: [
      {
        image: "/blends/phantom/blend-scale.jpg",
        title: "Blend No. 1 Ratio",
        subtitle: "Oud, Sandalwood, Musk, Amber, Patchouli & Vanilla",
        badge: "Formula",
      },
      {
        image: "/blends/phantom/blend-oud-amber.jpg",
        title: "Smoked Oud & Resin",
        subtitle: "Charred agarwood, golden amber & wild patchouli",
        badge: "Heart & Base",
      },
      {
        image: "/blends/phantom/blend-vanilla.jpg",
        title: "Dark Vanilla Beans",
        subtitle: "Cold-macerated vanilla pods & concentrated oil",
        badge: "Extraction",
      },
      {
        image: "/blends/phantom/blend-splash.jpg",
        title: "30%–40% Extrait Oil",
        subtitle: "Rich aromatic oil splash built for 48–72 hours wear",
        badge: "Potency",
      },
    ],
  },
  "boskin-royal": {
    eyebrow: "Blend No. 2 · Raw Formulation",
    heading: "Inside Boskin Royal",
    cards: [
      {
        image: "/blends/royal/blend-two-bottle.jpg",
        title: "Blend Two Extrait",
        subtitle: "Damask Rose, Smoked Agarwood, Honeycomb & Amber",
        badge: "Formula",
      },
      {
        image: "/blends/royal/blend-ingredients.jpg",
        title: "Royal Botanicals",
        subtitle: "Raw honeycomb, bergamot, vanilla pods, tonka & white musk",
        badge: "Ingredients",
      },
      {
        image: "/blends/royal/blend-splash.jpg",
        title: "Molten Oil Splash",
        subtitle: "40% pure oil concentration crafted for 48–72 hours wear",
        badge: "Potency",
      },
    ],
  },
  "boskin-sniper": {
    eyebrow: "Blend No. 3 · Raw Formulation",
    heading: "Inside Boskin Sniper",
    cards: [
      {
        image: "/blends/sniper/blend-smoked-oud.jpg",
        title: "Smoked Oud & Tobacco",
        subtitle: "Charred agarwood, rolled leaf, star anise & amber resin",
        badge: "Heart & Base",
      },
      {
        image: "/blends/sniper/blend-oil-pour.jpg",
        title: "Golden Extrait Pour",
        subtitle: "Warm cinnamon, clove, vanilla pod & slow-dripped oil",
        badge: "Extraction",
      },
      {
        image: "/blends/sniper/blend-ember-splash.jpg",
        title: "Ember & Spice Impact",
        subtitle: "Fiery smoked cedar colliding with concentrated perfume oil",
        badge: "Signature Trail",
      },
      {
        image: "/blends/sniper/blend-spice-splash.jpg",
        title: "32% Pure Oil Splash",
        subtitle: "High-projection dark spice built for 48–72 hours wear",
        badge: "Potency",
      },
    ],
  },
  "boskin-venom": {
    eyebrow: "Blend No. 4 · Raw Formulation",
    heading: "Inside Boskin Venom",
    cards: [
      {
        image: "/blends/venom/brass-tray-pipette.jpg",
        title: "Small-Batch Pipette Blend",
        subtitle: "Hand-dosed aromatic oil poured over resin, rose & oud wood",
        badge: "Craft",
      },
      {
        image: "/blends/venom/ingredients-flatlay.jpg",
        title: "Kashmiri Saffron & Spice",
        subtitle: "Pink peppercorns, sandalwood shavings, amber & saffron",
        badge: "Ingredients",
      },
      {
        image: "/blends/venom/oud-smoke-rose.jpg",
        title: "Smoldering Oud & Rose",
        subtitle: "Glowing agarwood smoke infused with dark floral resin",
        badge: "Heart & Base",
      },
      {
        image: "/blends/venom/long-lasting-splash.jpg",
        title: "36% Pure Oil Splash",
        subtitle: "Intense spice trail engineered for 48–72 hours wear",
        badge: "Potency",
      },
    ],
  },
};

export function BlendGallerySection({ slug }: { slug: string }) {
  const config = BLEND_GALLERIES[slug];
  if (!config) return null;

  const theme = getScentTheme(slug);

  return (
    <section className="border-t border-[#2a241d] bg-[#0e0c0a] py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6">
        <div className="border-b border-[#2a241d] pb-3.5">
          <p
            style={{ color: theme.accentHex }}
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
          >
            {config.eyebrow}
          </p>
          <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
            {config.heading}
          </h2>
        </div>

        <div
          className={`mt-5 grid gap-3 sm:gap-4 ${
            config.cards.length === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : "grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {config.cards.map((card, idx) => (
            <motion.div
              key={card.image}
              initial={{ y: 12 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.07,
                ease: LUXURY_EASE,
              }}
            >
              <Tilt3DCard intensity={5} className="h-full rounded-2xl">
                <div
                  style={{ borderColor: theme.borderHex }}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-[#141210]"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#0b0a09]">
                    <Image
                      src={card.image}
                      alt={card.title}
                      width={520}
                      height={520}
                      sizes="(max-width: 640px) 46vw, 260px"
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span
                      style={{
                        borderColor: theme.borderHex,
                        color: theme.lightHex,
                      }}
                      className="absolute top-2.5 left-2.5 rounded-full border bg-[#0b0a09]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm"
                    >
                      {card.badge}
                    </span>
                  </div>
                  <div className="p-3 sm:p-4">
                    <h3
                      style={{ color: theme.lightHex }}
                      className="text-xs font-bold uppercase tracking-wide sm:text-sm"
                    >
                      {card.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#a69984]">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              </Tilt3DCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
