import Link from "next/link";
import { CatalogSection } from "@/components/CatalogSection";
import { EditorialAtelierSection } from "@/components/EditorialAtelierSection";
import { PainPointQuotes } from "@/components/PainPointQuotes";
import { TrioBundleBuilder } from "@/components/TrioBundleBuilder";
import { LuxuryHeroShowcase } from "@/components/motion/LuxuryHeroShowcase";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import { getCatalogProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getCatalogProducts();

  return (
    <div>
      {/* Theme-Shifting 4-Perfume Interactive Stage */}
      <LuxuryHeroShowcase products={products} />

      {/* Concise Customer Pain-Point Quotes */}
      <PainPointQuotes />

      {/* Symmetrical 4-Perfume Themed Quad Grid */}
      <CatalogSection products={products} />

      {/* Interactive 3-of-4 Collection Builder (₹1,499 vs ₹15,999) */}
      <TrioBundleBuilder products={products} />

      {/* Editorial Raw-Ingredient Atelier Gallery */}
      <EditorialAtelierSection />

      {/* Compact Track Order & Authenticity Banner */}
      <section className="border-t border-[#2a241d] bg-[#120f0c]">
        <FadeInUp className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c8a46b]">
              Order &amp; Bottle Tracking
            </p>
            <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
              Track Shipment or Verify Batch Code
            </h2>
            <p className="mt-1 text-xs text-[#a69984] sm:text-sm">
              Try Order <span className="font-mono text-[#ead09a]">BSKN-1001</span>{" "}
              or Batch <span className="font-mono text-[#ead09a]">BSK-2026-SN01</span>.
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
