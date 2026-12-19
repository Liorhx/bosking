"use client";

import { CheckCircle2 } from "lucide-react";

const HIGHLIGHTS = [
  {
    title: "30%–40% Pure Oil",
    sub: "Lasts 10–16 hours on skin",
  },
  {
    title: "Any 3 for ₹1899",
    sub: "Free shipping on all 3-packs",
  },
  {
    title: "Bulk & Gifting",
    sub: "Custom orders & live tracking",
  },
];

export function PainPointQuotes() {
  return (
    <section className="border-b border-[#2a241d] bg-[#0e0c0a]">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-2.5 rounded-xl border border-[#2a241d] bg-[#141210] px-3.5 py-2.5"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#c8a46b]" />
              <div>
                <p className="text-xs font-semibold text-[#f5efe6]">
                  {item.title}
                </p>
                <p className="text-[11px] text-[#a69984]">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
