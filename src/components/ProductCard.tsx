"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, Crown, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const { addItem } = useCart();
  const [selectedIdx, setSelectedIdx] = useState(0);

  const variants = product.variants || [];
  const activeVariant = variants[selectedIdx] || variants[0];
  const theme = getScentTheme(product.slug);

  if (!activeVariant) return null;

  const discountPct =
    activeVariant.compare_at_inr &&
    activeVariant.compare_at_inr > activeVariant.price_inr
      ? Math.round(
          ((activeVariant.compare_at_inr - activeVariant.price_inr) /
            activeVariant.compare_at_inr) *
            100
        )
      : 0;

  return (
    <motion.div
      layout
      initial={{ y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.06, 0.24),
        ease: LUXURY_EASE,
      }}
      className="h-full"
    >
      <Tilt3DCard intensity={6} className="h-full rounded-2xl">
        <div
          style={{ borderColor: theme.borderHex }}
          className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-[#141210] shadow-[0_14px_35px_rgba(0,0,0,0.45)] transition hover:shadow-[0_20px_45px_rgba(0,0,0,0.65)]"
        >
          <Link
            href={`/products/${product.slug}`}
            className="relative block aspect-square overflow-hidden bg-[#0e0c0a]"
          >
            <Image
              src={product.image_url}
              alt={product.name}
              width={600}
              height={600}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
              <span
                style={{
                  borderColor: theme.borderHex,
                  color: theme.lightHex,
                }}
                className="rounded-full border bg-[#0b0a09]/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm"
              >
                {product.category}
              </span>
              {discountPct > 0 && (
                <span
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0b0a09]"
                >
                  ₹{activeVariant.compare_at_inr! - activeVariant.price_inr} OFF
                </span>
              )}
            </div>
          </Link>

          <div className="flex flex-1 flex-col p-4">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.12em] text-[#a69984]">
              <span className="flex items-center gap-1">
                <Crown className="h-3 w-3" style={{ color: theme.accentHex }} />
                {product.concentration}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" style={{ color: theme.accentHex }} />
                {product.longevity}
              </span>
            </div>

            <Link
              href={`/products/${product.slug}`}
              style={{ color: theme.lightHex }}
              className="mt-1.5 text-lg font-bold uppercase tracking-wide transition hover:brightness-110"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 text-xs text-[#a69984]">{product.subtitle}</p>

            <div className="mt-2.5 flex flex-wrap gap-1">
              {product.top_notes.slice(0, 3).map((note) => (
                <span
                  key={note}
                  className="rounded-md border border-[#2a241d] bg-[#1a1612] px-2 py-0.5 text-[10px] text-[#d6cbb8]"
                >
                  {note}
                </span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {variants.map((variant, idx) => (
                <motion.button
                  key={variant.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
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
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    idx === selectedIdx
                      ? ""
                      : "border-[#2a241d] text-[#a69984] hover:border-[#5a4a35]"
                  }`}
                >
                  {variant.size_ml}
                </motion.button>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between pt-3.5">
              <div>
                <span
                  style={{ color: theme.lightHex }}
                  className="text-base font-bold sm:text-lg"
                >
                  {formatINR(activeVariant.price_inr)}
                </span>
                {activeVariant.compare_at_inr && (
                  <span className="ml-2 text-xs text-[#7c705f] line-through">
                    {formatINR(activeVariant.compare_at_inr)}
                  </span>
                )}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() =>
                  addItem({
                    productId: product.id,
                    variantId: activeVariant.id,
                    slug: product.slug,
                    name: product.name,
                    sizeMl: activeVariant.size_ml,
                    priceInr: activeVariant.price_inr,
                    imageUrl: product.image_url,
                  })
                }
                style={{ backgroundColor: theme.accentHex }}
                className="flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0b0a09] transition hover:brightness-110"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add
              </motion.button>
            </div>
          </div>
        </div>
      </Tilt3DCard>
    </motion.div>
  );
}
