"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Crown, PackageCheck, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { LUXURY_EASE } from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function TrioBundleBuilder({ products }: { products: Product[] }) {
  const { addItem } = useCart();

  const individualPerfumes = useMemo(
    () => products.filter((p) => p.slug !== "boskin-trio-collection").slice(0, 4),
    [products]
  );

  const bundleProduct = useMemo(
    () => products.find((p) => p.slug === "boskin-trio-collection"),
    [products]
  );

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    individualPerfumes.slice(0, 3).map((p) => p.slug)
  );

  if (individualPerfumes.length < 3) return null;

  const bundleVariant = bundleProduct?.variants[0];
  const bundlePrice = bundleVariant?.price_inr ?? 1499;
  const bundleCompareAt = bundleVariant?.compare_at_inr ?? 15999;

  function togglePerfume(slug: string) {
    setSelectedSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), slug];
      }
      return [...prev, slug];
    });
  }

  const chosenNames = selectedSlugs
    .map(
      (slug) =>
        individualPerfumes
          .find((p) => p.slug === slug)
          ?.name.replace(/^Boskin\s+/i, "") || slug
    )
    .filter(Boolean);

  const isComplete = selectedSlugs.length === 3;

  function handleAddTrio() {
    if (!isComplete) return;
    const summaryLabel = `3 × 100ml (${chosenNames.join(" + ")})`;
    addItem({
      cartKey: `trio::${selectedSlugs.slice().sort().join("-")}`,
      productId: bundleProduct?.id || "prod-boskin-trio",
      variantId: bundleVariant?.id || "var-trio-3x100",
      slug: bundleProduct?.slug || "boskin-trio-collection",
      name: "Boskin Trio Collection",
      sizeMl: summaryLabel,
      priceInr: bundlePrice,
      imageUrl: bundleProduct?.image_url || "/editorial/ingredients-flatlay.jpg",
    });
  }

  return (
    <section
      id="trio-collection"
      className="border-t border-[#2a241d] bg-[radial-gradient(circle_at_center,_rgba(200,164,107,0.1)_0%,_#0b0a09_70%)] py-8 sm:py-11"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl border border-[#c8a46b]/45 bg-[#13100d]/95 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#2a241d] pb-5 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a46b]/50 bg-[#c8a46b]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ead09a]">
                <Crown className="h-3.5 w-3.5 text-[#c8a46b]" />
                Collection Purchase · Limited Offer
              </span>
              <h2 className="mt-2.5 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-4xl">
                Pick Any 3 Among 4 Perfumes
              </h2>
              <p className="mt-1 text-xs text-[#bfb29d] sm:text-sm">
                Choose any 3 full-size 100ml bottles (Sniper, Phantom, Venom, or
                Royal) for one bundle price — with complimentary shipping.
              </p>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 rounded-2xl border border-[#c8a46b]/40 bg-[#0b0a09] px-5 py-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a69984]">
                  3 × 100ml Collection Price
                </p>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <span className="text-2xl font-bold text-[#ead09a] sm:text-3xl">
                    {formatINR(bundlePrice)}
                  </span>
                  <span className="text-sm text-[#7c705f] line-through sm:text-base">
                    {formatINR(bundleCompareAt)}
                  </span>
                </div>
              </div>
              <span className="rounded-full bg-[#c8a46b] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0b0a09]">
                Save {formatINR(bundleCompareAt - bundlePrice)}
              </span>
            </div>
          </div>

          {/* 4 Interactive Bottle Pickers */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {individualPerfumes.map((perfume, idx) => {
              const isSelected = selectedSlugs.includes(perfume.slug);
              const theme = getScentTheme(perfume.slug);
              const shortName = perfume.name.replace(/^Boskin\s+/i, "");

              return (
                <motion.button
                  key={perfume.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  initial={{ y: 10 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ delay: idx * 0.05, ease: LUXURY_EASE }}
                  onClick={() => togglePerfume(perfume.slug)}
                  style={{
                    borderColor: isSelected ? theme.accentHex : "#2a241d",
                    backgroundColor: isSelected ? theme.badgeBg : "#0b0a09",
                  }}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border p-2.5 text-left transition hover:border-[#6e5d46] sm:p-3"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#141210]">
                    <Image
                      src={perfume.image_url}
                      alt={perfume.name}
                      width={400}
                      height={400}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span
                      style={{
                        backgroundColor: isSelected
                          ? theme.accentHex
                          : "rgba(11,10,9,0.8)",
                        borderColor: isSelected ? theme.accentHex : "#463c2f",
                      }}
                      className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full border text-[#0b0a09]"
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </div>

                  <p
                    className="mt-2.5 text-xs font-bold uppercase tracking-wider sm:text-sm"
                    style={{ color: isSelected ? theme.lightHex : "#f5efe6" }}
                  >
                    {shortName}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-[#a69984] sm:text-xs">
                    100ml · {perfume.category}
                  </p>
                </motion.button>
              );
            })}
          </div>

          {/* Selection Status + Add Collection CTA */}
          <div className="mt-6 flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-[#2a241d] bg-[#0b0a09] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#c8a46b]" />
              <div>
                <p className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                  Selected ({selectedSlugs.length}/3):{" "}
                  <span className="text-[#ead09a]">
                    {chosenNames.length > 0
                      ? chosenNames.join(" + ")
                      : "Tap 3 perfumes above"}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#a69984]">
                  {isComplete
                    ? "Your 3-bottle collection qualifies for FREE express shipping!"
                    : `Select ${3 - selectedSlugs.length} more bottle(s) to unlock the ₹1,499 bundle.`}
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              disabled={!isComplete}
              whileHover={isComplete ? { scale: 1.03 } : undefined}
              whileTap={isComplete ? { scale: 0.96 } : undefined}
              onClick={handleAddTrio}
              className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#c8a46b] px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] shadow-lg transition hover:bg-[#ead09a] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add 3-Bottle Collection · {formatINR(bundlePrice)}</span>
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
