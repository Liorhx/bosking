import type { Metadata } from "next";
import Link from "next/link";
import { Mail, PackageSearch } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach BOSKIN customer care via email for order tracking, bulk gifting, and fragrance guidance.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="border-b border-[#2a241d] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
          Customer Care
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold uppercase text-[#f5efe6] sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-1.5 text-xs text-[#a69984] sm:text-sm">
          Questions about orders, fragrances, or bulk gifting? Reach us
          directly by email.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex flex-col justify-between rounded-2xl border border-[#c8a46b]/50 bg-[#141210] p-5 transition hover:border-[#c8a46b]"
        >
          <Mail className="h-6 w-6 text-[#c8a46b]" />
          <div className="mt-4">
            <p className="text-sm font-bold text-[#f5efe6]">Email Support</p>
            <p className="mt-1 text-xs font-medium text-[#ead09a]">
              {SUPPORT_EMAIL}
            </p>
            <p className="mt-2 text-[11px] text-[#a69984]">
              Replies within 24 hours →
            </p>
          </div>
        </a>

        <Link
          href="/track"
          className="flex flex-col justify-between rounded-2xl border border-[#2a241d] bg-[#141210] p-5 transition hover:border-[#c8a46b]"
        >
          <PackageSearch className="h-6 w-6 text-[#c8a46b]" />
          <div className="mt-4">
            <p className="text-sm font-bold text-[#f5efe6]">Track Your Order</p>
            <p className="mt-1 text-xs text-[#a69984]">
              Check live dispatch &amp; courier status
            </p>
            <p className="mt-2 text-[11px] text-[#ead09a]">
              Open Order Tracker →
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
