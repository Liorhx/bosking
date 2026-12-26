import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_URL,
} from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#2a241d] bg-[#090807] text-[#a69984]">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <p className="font-display text-xl font-bold tracking-[0.28em] text-[#ead09a]">
            BOSKIN
          </p>
          <p className="mt-2 text-xs leading-relaxed">
            Long-lasting luxury perfumes — Sniper, Phantom, Venom &amp; Royal.
          </p>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Collection
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            <li>
              <Link
                href="/products/boskin-sniper"
                className="hover:text-[#ead09a]"
              >
                Boskin Sniper
              </Link>
            </li>
            <li>
              <Link
                href="/products/boskin-phantom"
                className="hover:text-[#ead09a]"
              >
                Boskin Phantom
              </Link>
            </li>
            <li>
              <Link
                href="/products/boskin-venom"
                className="hover:text-[#ead09a]"
              >
                Boskin Venom
              </Link>
            </li>
            <li>
              <Link
                href="/products/boskin-royal"
                className="hover:text-[#ead09a]"
              >
                Boskin Royal
              </Link>
            </li>
            <li>
              <Link
                href="/products/boskin-syndicate"
                className="hover:text-[#ead09a]"
              >
                Boskin Syndicate
              </Link>
            </li>
            <li>
              <Link
                href="/products/boskin-mirage"
                className="hover:text-[#ead09a]"
              >
                Boskin Mirage
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Quick Links
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            <li>
              <Link href="/track" className="hover:text-[#ead09a]">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link href="/bulk-order" className="hover:text-[#ead09a]">
                Bulk Orders
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#ead09a]">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#ead09a]">
                Sign In / My Account
              </Link>
            </li>
          </ul>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Contact Us
          </h3>
          <div className="mt-2.5 space-y-2 text-xs">
            <a
              href={`tel:+91${SUPPORT_PHONE_RAW}`}
              className="flex items-center gap-2 hover:text-[#ead09a]"
            >
              <Phone className="h-3.5 w-3.5 text-[#c8a46b]" />
              <span>{SUPPORT_PHONE_DISPLAY}</span>
            </a>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="flex items-center gap-2 hover:text-[#ead09a]"
            >
              <Mail className="h-3.5 w-3.5 text-[#c8a46b]" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-950/50"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1e1a15] px-4 py-3 text-center text-[11px] text-[#7c705f]">
        © {new Date().getFullYear()} Boskin Perfumes. All rights reserved.
      </div>
    </footer>
  );
}
