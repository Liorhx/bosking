import Link from "next/link";
import { Mail } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/constants";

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
              href={`mailto:${SUPPORT_EMAIL}`}
              className="flex items-center gap-2 hover:text-[#ead09a]"
            >
              <Mail className="h-3.5 w-3.5 text-[#c8a46b]" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
            <p className="text-[11px] text-[#7c705f]">
              Support replies within 24 hours.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1e1a15] px-4 py-3 text-center text-[11px] text-[#7c705f]">
        © {new Date().getFullYear()} Boskin Perfumes. All rights reserved.
      </div>
    </footer>
  );
}
