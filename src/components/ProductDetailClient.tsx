"use client";

import Image from "next/image";
import { useState } from "react";
import { Clock, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatINR } from "@/lib/constants";
import type { Product } from "@/types";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qty, setQty] = useState(1);

  const variants = product.variants || [];
  const activeVariant = variants[selectedIdx] || variants[0];

  if (!activeVariant) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
      <div className="overflow-hidden rounded-2xl border border-[#2a241d] bg-[#141210] p-2.5 sm:rounded-3xl sm:p-3">
        <Image
          src={product.image_url}
          alt={product.name}
          width={800}
          height={800}
          priority
          className="aspect-square w-full rounded-xl object-cover sm:rounded-2xl"
        />
      </div>

      <div className="flex flex-col justify-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c8a46b]">
          {product.category} · {product.concentration}
        </span>

        <h1 className="mt-1.5 font-display text-3xl text-[#f5efe6] sm:text-5xl">
          {product.name}
        </h1>
        <p className="mt-1.5 text-sm text-[#cbb896] sm:text-base">{product.subtitle}</p>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-2xl font-semibold text-[#ead09a] sm:text-3xl">
            {formatINR(activeVariant.price_inr)}
          </span>
          {activeVariant.compare_at_inr && (
            <span className="text-sm text-[#7c705f] line-through sm:text-base">
              {formatINR(activeVariant.compare_at_inr)}
            </span>
          )}
          <span className="text-xs text-[#a69984]">
            ({activeVariant.stock} in stock)
          </span>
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
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-xl border px-4 py-2 text-xs font-medium transition sm:text-sm ${
                  idx === selectedIdx
                    ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#ead09a]"
                    : "border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#66543c]"
                }`}
              >
                {variant.size_ml} — {formatINR(variant.price_inr)}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity & Add */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-[#2a241d] bg-[#141210] px-2">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="px-3 py-2 text-base text-[#a69984] hover:text-white"
            >
              -
            </button>
            <span className="min-w-8 text-center text-sm font-medium">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              className="px-3 py-2 text-base text-[#a69984] hover:text-white"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              addItem(
                {
                  productId: product.id,
                  variantId: activeVariant.id,
                  slug: product.slug,
                  name: product.name,
                  sizeMl: activeVariant.size_ml,
                  priceInr: activeVariant.price_inr,
                  imageUrl: product.image_url,
                },
                qty
              )
            }
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#c8a46b] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a]"
          >
            <ShoppingBag className="h-4 w-4" />
            Add to Bag
          </button>
        </div>

        {/* Olfactory Notes Pyramid */}
        <div className="mt-6 space-y-3 rounded-2xl border border-[#2a241d] bg-[#141210] p-4">
          <h2 className="font-display text-xl text-[#ead09a]">
            Olfactory Architecture
          </h2>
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

          <div className="flex flex-wrap gap-6 border-t border-[#2a241d] pt-3 text-xs text-[#cbb896]">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#c8a46b]" />
              Longevity: {product.longevity}
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#c8a46b]" />
              Occasion: {product.occasion}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#c8a46b]" />
              Batch Verified
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
