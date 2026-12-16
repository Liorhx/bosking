import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Droplets,
  PackageSearch,
  ShieldCheck,
} from "lucide-react";
import { CatalogSection } from "@/components/CatalogSection";
import { getCatalogProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getCatalogProducts();

  return (
    <div>
      {/* Compact Luxury Hero Featuring Bosking Sniper */}
      <section className="border-b border-[#2a241d] bg-[radial-gradient(circle_at_top,_#2c2113_0%,_#0b0a09_70%)]">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-12 lg:gap-10 lg:py-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <span className="inline-flex items-center rounded-full border border-[#c8a46b]/40 bg-[#18130e] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[#ead09a] sm:text-[11px]">
              Flagship Release · Pour Homme 100ml
            </span>
            <h1 className="mt-3 font-display text-4xl leading-[1.06] font-medium text-[#f5efe6] sm:text-5xl lg:text-6xl">
              Bosking Sniper.
              <span className="block text-[#ead09a]">Precision Luxury.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#bfb29d]">
              Crafted with 25%–30% pure perfume oil for 10+ hour longevity.
              Every Bosking bottle is batch-numbered, sealed in luxury matte
              casing, and tracked live to your door.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/products/bosking-sniper"
                className="inline-flex items-center gap-2 rounded-full bg-[#c8a46b] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a]"
              >
                Shop Sniper · ₹2,999
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#collection"
                className="inline-flex items-center gap-2 rounded-full border border-[#c8a46b]/60 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#ead09a] transition hover:bg-[#c8a46b]/10"
              >
                All Fragrances
              </Link>
            </div>
          </div>

          <Link
            href="/products/bosking-sniper"
            className="group relative order-1 mx-auto block w-full max-w-sm overflow-hidden rounded-2xl border border-[#c8a46b]/40 bg-[#141210] shadow-2xl lg:order-2 lg:col-span-5 lg:max-w-none"
          >
            <Image
              src="/perfumes/bosking-sniper.jpg"
              alt="Bosking Sniper Eau de Parfum Pour Homme 100ml"
              width={800}
              height={800}
              priority
              className="aspect-square w-full object-cover transition duration-500 group-hover:scale-103"
            />
            <div className="flex items-center justify-between border-t border-[#2a241d] bg-[#110e0b]/95 px-4 py-2.5">
              <div>
                <p className="font-display text-lg text-[#ead09a]">
                  Bosking Sniper
                </p>
                <p className="text-[11px] text-[#a69984]">
                  Eau de Parfum · Pour Homme · 100ml
                </p>
              </div>
              <span className="rounded-full bg-[#c8a46b]/15 px-3 py-1 text-xs font-semibold text-[#ead09a]">
                ₹2,999
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Value Pillars (2x2 on Mobile, 4-col on Desktop) */}
      <section className="border-b border-[#2a241d] bg-[#100e0c]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-4 lg:gap-6">
          <div className="flex items-start gap-2.5">
            <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b] sm:h-5 sm:w-5" />
            <div>
              <h3 className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                22%–30% Pure Oil
              </h3>
              <p className="mt-0.5 text-[11px] text-[#a69984] sm:text-xs">
                Deep projection &amp; 10+ hr skin longevity.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <PackageSearch className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b] sm:h-5 sm:w-5" />
            <div>
              <h3 className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                Live Order Tracking
              </h3>
              <p className="mt-0.5 text-[11px] text-[#a69984] sm:text-xs">
                Real-time updates from packing to delivery.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b] sm:h-5 sm:w-5" />
            <div>
              <h3 className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                Batch Verified
              </h3>
              <p className="mt-0.5 text-[11px] text-[#a69984] sm:text-xs">
                Verify bottle authenticity online anytime.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b] sm:h-5 sm:w-5" />
            <div>
              <h3 className="text-xs font-semibold text-[#f5efe6] sm:text-sm">
                Google &amp; Email OTP
              </h3>
              <p className="mt-0.5 text-[11px] text-[#a69984] sm:text-xs">
                Instant passwordless member sign-in.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      <CatalogSection products={products} />

      {/* Compact Track Order & Authenticity Banner */}
      <section className="border-t border-[#2a241d] bg-[#120f0c]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c8a46b]">
              Order &amp; Bottle Tracking
            </p>
            <h2 className="mt-1 font-display text-2xl text-[#f5efe6] sm:text-3xl">
              Track Shipment or Verify Batch Code
            </h2>
            <p className="mt-1 text-xs text-[#a69984] sm:text-sm">
              Try Order <span className="font-mono text-[#ead09a]">BOSK-1001</span>{" "}
              or Batch <span className="font-mono text-[#ead09a]">BK-2026-SN01</span>.
            </p>
          </div>
          <Link
            href="/track"
            className="w-full shrink-0 rounded-full border border-[#c8a46b] bg-[#c8a46b]/10 px-6 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.18em] text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09] sm:w-auto"
          >
            Open Tracker
          </Link>
        </div>
      </section>
    </div>
  );
}
