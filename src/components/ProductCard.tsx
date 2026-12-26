"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { LUXURY_EASE, Tilt3DCard } from "@/components/motion/MotionPrimitives";
import { formatINR } from "@/lib/constants";
import { getScentTheme, resolveVariantImageUrl } from "@/lib/scent-themes";
import type { Product } from "@/types";

export function ProductCard({
  product,
  index = 0,
  defaultSizeMl,
}: {
  product: Product;
  index?: number;
  defaultSizeMl?: string;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const variants = product.variants || [];
  const [selectedIdx, setSelectedIdx] = useState(() => {
    if (!defaultSizeMl) return 0;
    const found = variants.findIndex(
      (v) => v.size_ml.toLowerCase() === defaultSizeMl.toLowerCase()
    );
    return found >= 0 ? found : 0;
  });
  const activeVariant = variants[selectedIdx] || variants[0];
  const theme = getScentTheme(product.slug);

  if (!activeVariant) return null;

  const productHref = `/products/${product.slug}?size=${encodeURIComponent(activeVariant.size_ml)}`;

  const activeImageUrl = resolveVariantImageUrl(
    product.slug,
    activeVariant.size_ml,
    product.image_url,
    activeVariant.image_url
  );

  const cartPayload = {
    productId: product.id,
    variantId: activeVariant.id,
    slug: product.slug,
    name: product.name,
    sizeMl: activeVariant.size_ml,
    priceInr: activeVariant.price_inr,
    imageUrl: activeImageUrl,
  };

  return (
    <motion.div
      initial={{ y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.45,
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
            href={productHref}
            className="relative block aspect-square overflow-hidden bg-[#0e0c0a] transition active:scale-[0.98] active:opacity-80"
          >
            <Image
              src={activeImageUrl}
              alt={`${product.name} ${activeVariant.size_ml}`}
              width={560}
              height={560}
              sizes="(max-width: 640px) 46vw, 280px"
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          </Link>

          <div className="flex flex-1 flex-col p-3 sm:p-4">
            <Link
              href={productHref}
              style={{ color: theme.lightHex }}
              className="text-sm font-bold uppercase tracking-wide transition hover:brightness-110 active:opacity-75 sm:text-lg"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-[#a69984] sm:text-xs">
              {product.subtitle}
            </p>

            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1.5">
              <div className="flex items-baseline gap-1.5">
                <span
                  style={{ color: theme.lightHex }}
                  className="text-sm font-bold sm:text-lg"
                >
                  {formatINR(activeVariant.price_inr)}
                </span>
                {activeVariant.compare_at_inr && (
                  <span className="text-[11px] text-[#7c705f] line-through sm:text-xs">
                    {formatINR(activeVariant.compare_at_inr)}
                  </span>
                )}
              </div>

              {variants.length > 1 ? (
                <div className="flex items-center gap-1">
                  {variants.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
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
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                        idx === selectedIdx
                          ? ""
                          : "border-[#2a241d] bg-[#0b0a09] text-[#a69984] hover:text-white"
                      }`}
                    >
                      {v.size_ml}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="rounded-full border border-[#2a241d] bg-[#0b0a09] px-2 py-0.5 text-[10px] font-semibold text-[#cbb896]">
                  {activeVariant.size_ml}
                </span>
              )}
            </div>

            <div className="mt-auto grid grid-cols-2 gap-1.5 pt-3 sm:gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => addItem(cartPayload)}
                style={{ borderColor: theme.borderHex, color: theme.lightHex }}
                className="flex items-center justify-center gap-1 rounded-full border bg-[#0b0a09]/80 px-2 py-2 text-[10px] font-semibold uppercase tracking-wider transition hover:bg-white/5 sm:text-xs"
              >
                <ShoppingBag className="h-3 w-3 shrink-0" />
                <span>Add</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  addItem(cartPayload, 1, false);
                  router.push("/checkout");
                }}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-full px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-[#0b0a09] transition hover:brightness-110 sm:text-xs"
              >
                Buy Now
              </motion.button>
            </div>
          </div>
        </div>
      </Tilt3DCard>
    </motion.div>
  );
}
