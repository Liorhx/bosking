"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Crown, ShieldCheck, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme, resolveVariantImageUrl } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();
  const variants = useMemo(() => product.variants || [], [product.variants]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const requestedSize = new URLSearchParams(window.location.search).get("size");
    if (!requestedSize) return;
    const matchIdx = variants.findIndex(
      (v) => v.size_ml.toLowerCase() === requestedSize.trim().toLowerCase()
    );
    if (matchIdx >= 0) {
      const id = window.setTimeout(() => setSelectedIdx(matchIdx), 0);
      return () => window.clearTimeout(id);
    }
  }, [variants]);
  const activeVariant = variants[selectedIdx] || variants[0];
  const theme = getScentTheme(product.slug);

  if (!activeVariant) return null;

  const activeImageUrl = resolveVariantImageUrl(
    product.slug,
    activeVariant.size_ml,
    product.image_url,
    activeVariant.image_url
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
      <motion.div
        initial={{ scale: 0.97, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.6, ease: LUXURY_EASE }}
      >
        <Tilt3DCard floatIdle intensity={9} className="rounded-2xl sm:rounded-3xl">
          <div
            style={{ borderColor: theme.borderHex }}
            className="relative overflow-hidden rounded-2xl border bg-[#141210] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:rounded-3xl sm:p-3"
          >
            <motion.div
              aria-hidden
              animate={{ x: ["-130%", "230%"] }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                repeatDelay: 3.2,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute inset-y-0 z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            />
            <Image
              src={activeImageUrl}
              alt={`${product.name} ${activeVariant.size_ml}`}
              width={800}
              height={800}
              sizes="(max-width: 1024px) 92vw, 560px"
              priority
              className="aspect-square w-full rounded-xl object-cover sm:rounded-2xl"
            />
          </div>
        </Tilt3DCard>
      </motion.div>

      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.55, delay: 0.08, ease: LUXURY_EASE }}
        className="flex flex-col justify-center"
      >
        <span
          style={{ color: theme.accentHex }}
          className="text-[11px] font-semibold uppercase tracking-[0.2em]"
        >
          {product.category} · {product.concentration}
        </span>

        <h1 className="mt-1.5 text-3xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-5xl">
          {product.name}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base" style={{ color: theme.lightHex }}>
          {product.subtitle}
        </p>

        <div className="mt-4 flex items-baseline gap-3">
          <span
            style={{ color: theme.lightHex }}
            className="text-2xl font-bold sm:text-3xl"
          >
            {formatINR(activeVariant.price_inr)}
          </span>
          {activeVariant.compare_at_inr && (
            <span className="text-sm text-[#7c705f] line-through sm:text-base">
              {formatINR(activeVariant.compare_at_inr)}
            </span>
          )}
        </div>

        <p className="mt-3.5 text-sm leading-relaxed text-[#bfb29d]">
          {product.description}
        </p>

        {/* Size Picker */}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a69984]">
            Select Bottle Size
          </p>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {variants.map((variant, idx) => (
              <motion.button
                key={variant.id}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedIdx(idx)}
                style={
                  idx === selectedIdx
                    ? {
                        borderColor: theme.accentHex,
                        backgroundColor: theme.badgeBg,
                        color: theme.lightHex,
                      }
                    : undefined
                }
                className={`rounded-xl border px-4 py-2 text-xs font-medium transition sm:text-sm ${
                  idx === selectedIdx
                    ? ""
                    : "border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#66543c]"
                }`}
              >
                {variant.size_ml} — {formatINR(variant.price_inr)}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Quantity & Add */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a69984] sm:hidden">
              Quantity
            </span>
            <div className="flex w-fit items-center rounded-full border border-[#2a241d] bg-[#141210] px-1.5">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-base text-[#a69984] hover:text-white"
              >
                -
              </button>
              <span className="min-w-8 text-center text-sm font-medium">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="px-3 py-2 text-base text-[#a69984] hover:text-white"
              >
                +
              </button>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() =>
                addItem(
                  {
                    productId: product.id,
                    variantId: activeVariant.id,
                    slug: product.slug,
                    name: product.name,
                    sizeMl: activeVariant.size_ml,
                    priceInr: activeVariant.price_inr,
                    imageUrl: activeImageUrl,
                  },
                  qty,
                  true
                )
              }
              style={{ borderColor: theme.borderHex, color: theme.lightHex }}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border bg-[#0b0a09] px-3 py-3 text-[11px] font-bold uppercase tracking-[0.12em] transition hover:bg-white/5 sm:px-5 sm:text-xs sm:tracking-[0.16em]"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Add to Bag</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                addItem(
                  {
                    productId: product.id,
                    variantId: activeVariant.id,
                    slug: product.slug,
                    name: product.name,
                    sizeMl: activeVariant.size_ml,
                    priceInr: activeVariant.price_inr,
                    imageUrl: activeImageUrl,
                  },
                  qty,
                  false
                );
                router.push("/checkout");
              }}
              style={{ backgroundColor: theme.accentHex }}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0b0a09] shadow-lg transition hover:brightness-110 sm:px-5 sm:text-xs sm:tracking-[0.16em]"
            >
              Buy Now
            </motion.button>
          </div>
        </div>

        {/* Olfactory Notes Pyramid + Ingredient Visual */}
        <div className="mt-6 space-y-3 rounded-2xl border border-[#2a241d] bg-[#141210] p-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: theme.lightHex }}
            >
              Fragrance Notes
            </h2>
            <span className="text-[10px] uppercase tracking-widest text-[#a69984]">
              {product.longevity}
            </span>
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div>
              <p className="font-semibold uppercase tracking-wider text-[#a69984]">
                Top Notes
              </p>
              <p className="mt-1 text-[#f5efe6]">
                {product.top_notes.join(", ")}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-[#a69984]">
                Heart Notes
              </p>
              <p className="mt-1 text-[#f5efe6]">
                {product.heart_notes.join(", ")}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-[#a69984]">
                Base Notes
              </p>
              <p className="mt-1 text-[#f5efe6]">
                {product.base_notes.join(", ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-2.5">
            <Image
              src={theme.editorialImage}
              alt={`${product.name} raw ingredients`}
              width={64}
              height={64}
              className="h-14 w-14 rounded-lg object-cover"
            />
            <div className="text-xs text-[#cbb896]">
              <p className="font-semibold text-[#f5efe6]">
                Concentrated Perfume Oil
              </p>
              <p className="mt-0.5 text-[11px] text-[#a69984]">
                Long-lasting scent made for all-day wear.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 border-t border-[#2a241d] pt-3 text-xs text-[#cbb896]">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
              Longevity: {product.longevity}
            </span>
            <span className="flex items-center gap-1.5">
              <Crown className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
              Occasion: {product.occasion}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5"
                style={{ color: theme.accentHex }}
              />
              100% Authentic
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
