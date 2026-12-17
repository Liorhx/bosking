"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ProductCard } from "@/components/ProductCard";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import type { Product } from "@/types";

export function CatalogSection({ products }: { products: Product[] }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const singlePerfumes = useMemo(
    () => products.filter((p) => p.slug !== "boskin-trio-collection"),
    [products]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(singlePerfumes.map((p) => p.category)));
    return ["All", ...unique];
  }, [singlePerfumes]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return singlePerfumes;
    return singlePerfumes.filter((p) => p.category === selectedCategory);
  }, [singlePerfumes, selectedCategory]);

  return (
    <section
      id="collection"
      className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"
    >
      <FadeInUp className="flex flex-col justify-between gap-4 border-b border-[#2a241d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            The Quad Collection
          </p>
          <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
            Sniper · Phantom · Venom · Royal
          </h2>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`relative shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-wide transition ${
                  active
                    ? "border-[#c8a46b] text-[#0b0a09]"
                    : "border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#c8a46b]/50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="boskinActiveCategory"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#c8a46b]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </FadeInUp>

      <motion.div
        layout
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4"
      >
        {filtered.map((product, idx) => (
          <ProductCard key={product.id} product={product} index={idx} />
        ))}
      </motion.div>
    </section>
  );
}
