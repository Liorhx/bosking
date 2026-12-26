"use client";

import { useMemo } from "react";
import { ProductCard } from "@/components/ProductCard";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import type { Product } from "@/types";

export function CatalogSection({
  products,
  eyebrow = "The Quad Collection",
  heading = "Our 4 Signature Scents",
  splitBySize = true,
}: {
  products: Product[];
  eyebrow?: string;
  heading?: string;
  splitBySize?: boolean;
}) {
  const singlePerfumes = useMemo(
    () => products.filter((p) => p.slug !== "boskin-trio-collection"),
    [products]
  );

  const perfumes30ml = useMemo(
    () =>
      singlePerfumes.filter((p) =>
        p.variants?.some((v) => v.size_ml.toLowerCase() === "30ml")
      ),
    [singlePerfumes]
  );

  const perfumes50ml = useMemo(
    () =>
      singlePerfumes.filter((p) =>
        p.variants?.some((v) => v.size_ml.toLowerCase() === "50ml")
      ),
    [singlePerfumes]
  );

  if (!splitBySize || (perfumes30ml.length === 0 && perfumes50ml.length === 0)) {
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
          <span className="text-xs font-medium text-[#a69984]">
            30ml &amp; 50ml
          </span>
        </FadeInUp>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">
          {singlePerfumes.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      id="collection"
      className="mx-auto max-w-6xl space-y-10 px-3.5 py-7 sm:px-6 sm:py-10"
    >
      {/* 1. 30ml Collection First */}
      {perfumes30ml.length > 0 && (
        <div>
          <FadeInUp className="flex items-end justify-between border-b border-[#2a241d] pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
                {eyebrow} · Travel &amp; Pocket
              </p>
              <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
                30ml Collection
              </h2>
            </div>
            <span className="text-xs font-medium text-[#a69984]">
              30ml · ₹599
            </span>
          </FadeInUp>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">
            {perfumes30ml.map((product, idx) => (
              <ProductCard
                key={`${product.id}-30ml`}
                product={product}
                index={idx}
                defaultSizeMl="30ml"
              />
            ))}
          </div>
        </div>
      )}

      {/* 2. 50ml Collection Second */}
      {perfumes50ml.length > 0 && (
        <div>
          <FadeInUp className="flex items-end justify-between border-b border-[#2a241d] pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
                {eyebrow} · Full Size
              </p>
              <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
                50ml Collection
              </h2>
            </div>
            <span className="text-xs font-medium text-[#a69984]">
              50ml · ₹799
            </span>
          </FadeInUp>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">
            {perfumes50ml.map((product, idx) => (
              <ProductCard
                key={`${product.id}-50ml`}
                product={product}
                index={idx}
                defaultSizeMl="50ml"
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
