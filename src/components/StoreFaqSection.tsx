"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "How long do Boskin fragrances last?",
    a: "Each 50ml bottle contains 30%–40% pure perfume oil for 48–72 hours of skin longevity.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept full online payment (UPI, Credit/Debit Cards, Netbanking) via Razorpay, or Cash on Delivery with a ₹99 Partial COD advance token paid online.",
  },
  {
    q: "How do I track my order after payment?",
    a: "You receive an instant Order ID (e.g. BSKN-xxxx) after Razorpay payment. Use Track Order with your Order ID, Phone Number, or Email anytime.",
  },
  {
    q: "What is the 3-Bottle Collection offer?",
    a: "Pick any 3 full-size 50ml perfumes from Sniper, Phantom, Venom, and Royal for ₹1,899 (saving ₹4,098 off the regular value).",
  },
];

export function StoreFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="border-t border-[#2a241d] bg-[#0b0a09] py-7 sm:py-9">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-4 border-b border-[#2a241d] pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            FAQs
          </p>
          <h2 className="mt-1 text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-2xl">
            Common Questions
          </h2>
        </div>

        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-xl border border-[#2a241d] bg-[#141210]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-[#f5efe6] sm:text-sm"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#c8a46b] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="border-t border-[#2a241d] px-4 py-3 text-xs leading-relaxed text-[#a69984]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
