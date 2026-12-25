import type { Metadata } from "next";
import { Mail, MessageCircle, Phone } from "lucide-react";
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_URL,
} from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach BOSKIN customer care via WhatsApp, phone, or email for order tracking, bulk gifting, and fragrance guidance.",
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
          directly.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <a
          href={SUPPORT_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-5 transition hover:border-emerald-400"
        >
          <MessageCircle className="h-6 w-6 text-emerald-400" />
          <div className="mt-4">
            <p className="text-sm font-bold text-emerald-300">
              Chat on WhatsApp
            </p>
            <p className="mt-1 font-mono text-xs text-[#d6cbb8]">
              {SUPPORT_PHONE_DISPLAY}
            </p>
            <p className="mt-2 text-[11px] text-emerald-200/80">
              Fastest reply →
            </p>
          </div>
        </a>

        <a
          href={`tel:+91${SUPPORT_PHONE_RAW}`}
          className="flex flex-col justify-between rounded-2xl border border-[#2a241d] bg-[#141210] p-5 transition hover:border-[#c8a46b]"
        >
          <Phone className="h-6 w-6 text-[#c8a46b]" />
          <div className="mt-4">
            <p className="text-sm font-bold text-[#f5efe6]">Call Support</p>
            <p className="mt-1 font-mono text-xs text-[#ead09a]">
              {SUPPORT_PHONE_DISPLAY}
            </p>
            <p className="mt-2 text-[11px] text-[#a69984]">
              Mon–Sat, 10 AM – 7 PM
            </p>
          </div>
        </a>

        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex flex-col justify-between rounded-2xl border border-[#2a241d] bg-[#141210] p-5 transition hover:border-[#c8a46b]"
        >
          <Mail className="h-6 w-6 text-[#c8a46b]" />
          <div className="mt-4">
            <p className="text-sm font-bold text-[#f5efe6]">Email Us</p>
            <p className="mt-1 text-xs font-medium text-[#ead09a]">
              {SUPPORT_EMAIL}
            </p>
            <p className="mt-2 text-[11px] text-[#a69984]">
              Replies within 24 hrs
            </p>
          </div>
        </a>
      </div>
    </div>
  );
}
