"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types";

export function CatalogSection({ products }: { products: Product[] }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ["All", ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  return (
    <section
      id="collection"
      className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[#2a241d] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            The Collection
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#f5efe6] sm:text-3xl">
            Signature Bosking Fragrances
          </h2>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-wide transition ${
                selectedCategory === cat
                  ? "border-[#c8a46b] bg-[#c8a46b] text-[#0b0a09]"
                  : "border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#c8a46b]/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {filtered.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
