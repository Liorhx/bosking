import Link from "next/link";
import { redirect } from "next/navigation";
import { CatalogSection } from "@/components/CatalogSection";
import { EditorialAtelierSection } from "@/components/EditorialAtelierSection";
import { PainPointQuotes } from "@/components/PainPointQuotes";
import { StoreFaqSection } from "@/components/StoreFaqSection";
import { TrioBundleBuilder } from "@/components/TrioBundleBuilder";
import { LuxuryHeroShowcase } from "@/components/motion/LuxuryHeroShowcase";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import { getCatalogProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    error?: string;
    error_description?: string;
  }>;
}) {
  const params = await searchParams;
  if (params.code) {
    redirect(`/auth/callback?code=${encodeURIComponent(params.code)}&next=/account`);
  }
  if (params.error || params.error_description) {
    const msg = params.error_description || params.error || "oauth_failed";
    redirect(`/login?error=${encodeURIComponent(msg)}`);
  }

  const products = await getCatalogProducts();

  return (
    <div>
      {/* Theme-Shifting 4-Perfume Interactive Stage */}
      <LuxuryHeroShowcase products={products} />

      {/* Concise Customer Pain-Point Quotes */}
      <PainPointQuotes />

      {/* Symmetrical 4-Perfume Themed Quad Grid */}
      <CatalogSection products={products} />

      {/* Interactive 3-of-4 Collection Builder (₹1,899 vs ₹5,997) */}
      <TrioBundleBuilder products={products} />

      {/* Editorial Raw-Ingredient Atelier Gallery */}
      <EditorialAtelierSection />

      {/* Compact D2C FAQs */}
      <StoreFaqSection />

      {/* Compact Track Order & Bulk Order Banner */}
      <section className="border-t border-[#2a241d] bg-[#120f0c]">
        <FadeInUp className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 sm:px-6 sm:py-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-2xl">
              Track Order or Bulk Inquiry
            </h2>
            <p className="mt-1 text-xs text-[#a69984]">
              Check live delivery status or request wedding &amp; corporate bulk
              pricing.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
            <Link
              href="/bulk-order"
              className="flex-1 rounded-full border border-[#2a241d] bg-[#141210] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.16em] text-[#ead09a] transition hover:border-[#c8a46b] sm:flex-initial"
            >
              Bulk Order
            </Link>
            <Link
              href="/track"
              className="flex-1 rounded-full border border-[#c8a46b] bg-[#c8a46b]/10 px-6 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.18em] text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09] sm:flex-initial"
            >
              Track Order
            </Link>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
