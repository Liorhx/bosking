"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Crown, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { LUXURY_EASE } from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme, resolveVariantImageUrl } from "@/lib/scent-themes";
import type { Product } from "@/types";

type PackCount = 3 | 4;
type BottleSize = "30ml" | "50ml";

const BUNDLE_FALLBACK: Record<
  `${PackCount}x${BottleSize}`,
  { price: number; compareAt: number; sizeLabel: string }
> = {
  "3x30ml": { price: 1499, compareAt: 4497, sizeLabel: "3 × 30ml" },
  "4x30ml": { price: 1799, compareAt: 5996, sizeLabel: "4 × 30ml" },
  "3x50ml": { price: 1899, compareAt: 5997, sizeLabel: "3 × 50ml" },
  "4x50ml": { price: 2099, compareAt: 7996, sizeLabel: "4 × 50ml" },
};

export function TrioBundleBuilder({ products }: { products: Product[] }) {
  const router = useRouter();
  const { addItem } = useCart();

  const individualPerfumes = useMemo(
    () => products.filter((p) => p.slug !== "boskin-trio-collection").slice(0, 4),
    [products]
  );

  const bundleProduct = useMemo(
    () => products.find((p) => p.slug === "boskin-trio-collection"),
    [products]
  );

  const [packCount, setPackCount] = useState<PackCount>(3);
  const [bottleSize, setBottleSize] = useState<BottleSize>("30ml");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    individualPerfumes.slice(0, 3).map((p) => p.slug)
  );

  if (individualPerfumes.length < 3) return null;

  const activeKey: `${PackCount}x${BottleSize}` = `${packCount}x${bottleSize}`;
  const fallbackSpec = BUNDLE_FALLBACK[activeKey];
  const matchedVariant = bundleProduct?.variants?.find(
    (v) => v.size_ml === fallbackSpec.sizeLabel
  );

  const bundlePrice = matchedVariant?.price_inr ?? fallbackSpec.price;
  const bundleCompareAt =
    matchedVariant?.compare_at_inr ?? fallbackSpec.compareAt;

  const effectiveSlugs =
    packCount === 4
      ? individualPerfumes.map((p) => p.slug)
      : selectedSlugs.slice(0, 3);

  function handlePackChange(nextCount: PackCount) {
    setPackCount(nextCount);
    if (nextCount === 4) {
      setSelectedSlugs(individualPerfumes.map((p) => p.slug));
    } else {
      setSelectedSlugs((prev) =>
        prev.length >= 3
          ? prev.slice(0, 3)
          : individualPerfumes.slice(0, 3).map((p) => p.slug)
      );
    }
  }

  function togglePerfume(slug: string) {
    if (packCount === 4) return;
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

  const chosenPerfumes = effectiveSlugs
    .map((slug) => individualPerfumes.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));

  const chosenNames = chosenPerfumes.map((p) =>
    p.name.replace(/^Boskin\s+/i, "")
  );

  const isComplete = effectiveSlugs.length === packCount;

  function buildPayload() {
    const summaryLabel = `${fallbackSpec.sizeLabel} (${chosenNames.join(" + ")})`;
    return {
      cartKey: `bundle::${activeKey}::${effectiveSlugs.slice().sort().join("-")}`,
      productId: bundleProduct?.id || "prod-boskin-trio",
      variantId: matchedVariant?.id || `var-${activeKey}`,
      slug: bundleProduct?.slug || "boskin-trio-collection",
      name:
        packCount === 4
          ? "Boskin All-4 Collection"
          : "Boskin 3-Bottle Collection",
      sizeMl: summaryLabel,
      priceInr: bundlePrice,
      imageUrl: bundleProduct?.image_url || "/editorial/ingredients-flatlay.jpg",
    };
  }

  function handleAddCombo() {
    if (!isComplete) return;
    addItem(buildPayload(), 1, true);
  }

  function handleBuyComboNow() {
    if (!isComplete) return;
    addItem(buildPayload(), 1, false);
    router.push("/checkout");
  }

  return (
    <section
      id="trio-collection"
      className="border-t border-[#2a241d] bg-[radial-gradient(circle_at_center,_rgba(200,164,107,0.1)_0%,_#0b0a09_70%)] py-8 sm:py-11"
    >
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6">
        <div className="rounded-3xl border border-[#c8a46b]/45 bg-[#13100d]/95 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b border-[#2a241d] pb-5 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a46b]/50 bg-[#c8a46b]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ead09a]">
                <Crown className="h-3.5 w-3.5 text-[#c8a46b]" />
                Brand Launch Set · {packCount} Bottles
              </span>
              <h2 className="mt-2 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-4xl">
                {packCount === 4
                  ? "All 4 Signature Perfumes"
                  : "Pick Any 3 of 4 Perfumes"}
              </h2>
              <p className="mt-1 text-xs text-[#bfb29d] sm:text-sm">
                {fallbackSpec.sizeLabel} bottles · Festive gift box
              </p>

              {/* Interactive Pack Count & Bottle Size Switchers */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-full border border-[#2a241d] bg-[#0b0a09] p-1">
                  <button
                    type="button"
                    onClick={() => handlePackChange(3)}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                      packCount === 3
                        ? "bg-[#c8a46b] text-[#0b0a09]"
                        : "text-[#a69984] hover:text-white"
                    }`}
                  >
                    Pick Any 3
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePackChange(4)}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                      packCount === 4
                        ? "bg-[#c8a46b] text-[#0b0a09]"
                        : "text-[#a69984] hover:text-white"
                    }`}
                  >
                    All 4 Bottles
                  </button>
                </div>

                <div className="inline-flex rounded-full border border-[#2a241d] bg-[#0b0a09] p-1">
                  <button
                    type="button"
                    onClick={() => setBottleSize("30ml")}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                      bottleSize === "30ml"
                        ? "bg-[#ead09a] text-[#0b0a09]"
                        : "text-[#a69984] hover:text-white"
                    }`}
                  >
                    30ml
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottleSize("50ml")}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                      bottleSize === "50ml"
                        ? "bg-[#ead09a] text-[#0b0a09]"
                        : "text-[#a69984] hover:text-white"
                    }`}
                  >
                    50ml
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 rounded-2xl border border-[#c8a46b]/40 bg-[#0b0a09] px-4 py-2.5 sm:px-5 sm:py-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a69984]">
                  {fallbackSpec.sizeLabel} Combo Price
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
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {individualPerfumes.map((perfume, idx) => {
              const isSelected = effectiveSlugs.includes(perfume.slug);
              const theme = getScentTheme(perfume.slug);
              const shortName = perfume.name.replace(/^Boskin\s+/i, "");
              const cardImg = resolveVariantImageUrl(
                perfume.slug,
                bottleSize,
                perfume.image_url
              );

              return (
                <motion.button
                  key={perfume.id}
                  type="button"
                  whileTap={packCount === 3 ? { scale: 0.97 } : undefined}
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
                      src={cardImg}
                      alt={`${perfume.name} ${bottleSize}`}
                      width={400}
                      height={400}
                      sizes="(max-width: 640px) 44vw, 240px"
                      loading="lazy"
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
                    {bottleSize} · {perfume.subtitle}
                  </p>
                </motion.button>
              );
            })}
          </div>

          {/* Slot Tray + Add & Buy Now CTAs */}
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-[#2a241d] bg-[#0b0a09] p-3.5 sm:flex-row sm:items-center sm:p-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: packCount }).map((_, slotIdx) => {
                  const chosen = chosenPerfumes[slotIdx];
                  const slotImg = chosen
                    ? resolveVariantImageUrl(
                        chosen.slug,
                        bottleSize,
                        chosen.image_url
                      )
                    : null;
                  return (
                    <div
                      key={slotIdx}
                      className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg border border-[#2a241d] bg-[#141210] text-[10px] font-semibold text-[#6d6253]"
                    >
                      {chosen && slotImg ? (
                        <Image
                          src={slotImg}
                          alt={chosen.name}
                          width={44}
                          height={44}
                          sizes="44px"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        `#${slotIdx + 1}`
                      )}
                    </div>
                  );
                })}
              </div>

              <div>
                <p className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                  {effectiveSlugs.length}/{packCount} Selected ({bottleSize}):{" "}
                  <span className="text-[#ead09a]">
                    {chosenNames.length > 0
                      ? chosenNames.join(" + ")
                      : `Pick ${packCount} scents`}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#a69984]">
                  {isComplete
                    ? "Ready for checkout"
                    : `Pick ${packCount - effectiveSlugs.length} more bottle(s)`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <motion.button
                type="button"
                disabled={!isComplete}
                whileTap={isComplete ? { scale: 0.96 } : undefined}
                onClick={handleAddCombo}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#c8a46b] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#ead09a] transition hover:bg-[#c8a46b]/15 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Add Bag</span>
              </motion.button>

              <motion.button
                type="button"
                disabled={!isComplete}
                whileTap={isComplete ? { scale: 0.96 } : undefined}
                onClick={handleBuyComboNow}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#c8a46b] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0b0a09] shadow-lg transition hover:bg-[#ead09a] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial"
              >
                <span>Buy Combo · {formatINR(bundlePrice)}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
