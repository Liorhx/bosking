"use client";

import { motion } from "framer-motion";
import { Quote } from "lucide-react";
import { LUXURY_EASE } from "@/components/motion/MotionPrimitives";

const PAIN_POINT_QUOTES = [
  {
    pain: "“Why do most perfumes fade before lunch?”",
    answer: "25%–30% Pure Extrait Oil · 10–16 Hr Projection",
  },
  {
    pain: "“Want multiple luxury scents without spending ₹15,999?”",
    answer: "Any 100ml for ₹699 · Or Pick Any 3 for Just ₹1,499",
  },
  {
    pain: "“Worried about fake bottles or lost parcels?”",
    answer: "Batch-Code Verified + Live Doorstep Tracking",
  },
];

export function PainPointQuotes() {
  return (
    <section className="border-b border-[#2a241d] bg-[#0e0c0a]">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {PAIN_POINT_QUOTES.map((item, idx) => (
            <motion.div
              key={item.pain}
              initial={{ y: 10 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
              className="flex items-start gap-2.5 rounded-xl border border-[#2a241d] bg-[#141210] px-3.5 py-3"
            >
              <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8a46b]" />
              <div>
                <p className="text-xs font-medium italic text-[#f5efe6]">
                  {item.pain}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#c8a46b]">
                  {item.answer}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
