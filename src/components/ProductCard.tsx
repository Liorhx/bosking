"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatINR } from "@/lib/constants";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedIdx, setSelectedIdx] = useState(0);

  const variants = product.variants || [];
  const activeVariant = variants[selectedIdx] || variants[0];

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
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#2a241d] bg-[#141210] transition hover:border-[#c8a46b]/60">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-[#0e0c0a]"
      >
        <Image
          src={product.image_url}
          alt={product.name}
          width={600}
          height={600}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-full border border-[#c8a46b]/40 bg-[#0b0a09]/85 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#ead09a] backdrop-blur-sm">
            {product.category}
          </span>
          {discountPct > 0 && (
            <span className="rounded-full bg-[#c8a46b] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0b0a09]">
              Save {discountPct}%
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#a69984]">
          <Sparkles className="h-3 w-3 text-[#c8a46b]" />
          <span>{product.concentration}</span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 font-display text-xl text-[#f5efe6] transition hover:text-[#ead09a] sm:text-2xl"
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
            <button
              key={variant.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                idx === selectedIdx
                  ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#ead09a]"
                  : "border-[#2a241d] text-[#a69984] hover:border-[#5a4a35]"
              }`}
            >
              {variant.size_ml}
            </button>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-3.5">
          <div>
            <span className="text-base font-semibold text-[#ead09a] sm:text-lg">
              {formatINR(activeVariant.price_inr)}
            </span>
            {activeVariant.compare_at_inr && (
              <span className="ml-2 text-xs text-[#7c705f] line-through">
                {formatINR(activeVariant.compare_at_inr)}
              </span>
            )}
          </div>

          <button
            type="button"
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
            className="flex items-center gap-1.5 rounded-full bg-[#c8a46b] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#0b0a09] transition hover:bg-[#ead09a]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
