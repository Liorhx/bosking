"use client";

import { useMemo } from "react";
import { ProductCard } from "@/components/ProductCard";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import type { Product } from "@/types";

export function CatalogSection({
  products,
  eyebrow = "The Quad Collection",
  heading = "Our 4 Signature Scents",
}: {
  products: Product[];
  eyebrow?: string;
  heading?: string;
}) {
  const singlePerfumes = useMemo(
    () => products.filter((p) => p.slug !== "boskin-trio-collection"),
    [products]
  );

  return (
    <section
      id="collection"
      className="mx-auto max-w-6xl px-3.5 py-7 sm:px-6 sm:py-10"
    >
      <FadeInUp className="flex items-end justify-between border-b border-[#2a241d] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
            {heading}
          </h2>
        </div>
        <span className="text-xs font-medium text-[#a69984]">30ml &amp; 50ml</span>
      </FadeInUp>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">
        {singlePerfumes.map((product, idx) => (
          <ProductCard key={product.id} product={product} index={idx} />
        ))}
      </div>
    </section>
  );
}
