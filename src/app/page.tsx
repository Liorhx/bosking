import Link from "next/link";
import { Award, Droplets, PackageSearch, ShieldCheck } from "lucide-react";
import { CatalogSection } from "@/components/CatalogSection";
import { PainPointQuotes } from "@/components/PainPointQuotes";
import { LuxuryHeroShowcase } from "@/components/motion/LuxuryHeroShowcase";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import { getCatalogProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getCatalogProducts();

  return (
    <div>
      {/* Living 3D Hero Showcase Featuring Bosking Sniper */}
      <LuxuryHeroShowcase />

      {/* Small Pain-Point Quotes Strip */}
      <PainPointQuotes />

      {/* Value Pillars (2x2 on Mobile, 4-col on Desktop) */}
      <section className="border-b border-[#2a241d] bg-[#100e0c]">
        <FadeInUp className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-4 lg:gap-6">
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
        </FadeInUp>
      </section>

      {/* Catalog Grid */}
      <CatalogSection products={products} />

      {/* Compact Track Order & Authenticity Banner */}
      <section className="border-t border-[#2a241d] bg-[#120f0c]">
        <FadeInUp className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9 md:flex-row md:items-center">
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
        </FadeInUp>
      </section>
    </div>
  );
}
