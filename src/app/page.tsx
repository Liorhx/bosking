import dynamicImport from "next/dynamic";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogSection } from "@/components/CatalogSection";
import { OAuthParamRedirect } from "@/components/OAuthParamRedirect";
import { PainPointQuotes } from "@/components/PainPointQuotes";
import { ReviewsSection } from "@/components/ReviewsSection";
import { LuxuryHeroShowcase } from "@/components/motion/LuxuryHeroShowcase";
import { FadeInUp } from "@/components/motion/MotionPrimitives";
import { getCatalogProducts } from "@/lib/catalog";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { getSeoSiteUrl } from "@/lib/env";
import { listPublicReviews } from "@/lib/reviews";

const TrioBundleBuilder = dynamicImport(
  () =>
    import("@/components/TrioBundleBuilder").then(
      (mod) => mod.TrioBundleBuilder
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="h-72 animate-pulse rounded-3xl border border-[#2a241d] bg-[#141210]" />
      </div>
    ),
  }
);

const EditorialAtelierSection = dynamicImport(() =>
  import("@/components/EditorialAtelierSection").then(
    (mod) => mod.EditorialAtelierSection
  )
);

const StoreFaqSection = dynamicImport(() =>
  import("@/components/StoreFaqSection").then((mod) => mod.StoreFaqSection)
);

export const revalidate = 300;

function HeroSkeleton() {
  return (
    <div className="border-b border-[#2a241d] bg-[#0b0a09] px-4 py-10 sm:px-6">
      <div className="mx-auto grid max-w-7xl items-center gap-6 lg:grid-cols-12">
        <div className="order-2 space-y-4 lg:order-1 lg:col-span-6">
          <div className="h-6 w-36 animate-pulse rounded-full bg-[#1a1612]" />
          <div className="h-14 w-3/4 animate-pulse rounded-xl bg-[#1a1612]" />
          <div className="h-6 w-2/3 animate-pulse rounded-lg bg-[#1a1612]" />
        </div>
        <div className="order-1 mx-auto aspect-square w-full max-w-[220px] animate-pulse rounded-2xl border border-[#2a241d] bg-[#141210] lg:order-2 lg:col-span-6 lg:max-w-[360px]" />
      </div>
    </div>
  );
}

function CollectionSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-3.5 py-7 sm:px-6 sm:py-10">
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-[3/4] animate-pulse rounded-2xl border border-[#2a241d] bg-[#141210]"
          />
        ))}
      </div>
    </div>
  );
}

async function HeroSectionStream() {
  const products = await getCatalogProducts();
  return <LuxuryHeroShowcase products={products} />;
}

async function CatalogAndTrioStream() {
  const products = await getCatalogProducts();
  return (
    <>
      <CatalogSection products={products} />
      <TrioBundleBuilder products={products} />
    </>
  );
}

async function ReviewsStream() {
  const [products, { reviews }] = await Promise.all([
    getCatalogProducts(),
    listPublicReviews(),
  ]);
  return (
    <ReviewsSection
      initialReviews={reviews}
      products={products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
      }))}
    />
  );
}

export default function HomePage() {
  const siteUrl = getSeoSiteUrl();
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: "BOSKIN",
    url: siteUrl,
    email: SUPPORT_EMAIL,
    image: `${siteUrl}/perfumes/boskin-sniper.webp`,
    priceRange: "₹599 - ₹2,099",
  };

  return (
    <div>
      <OAuthParamRedirect />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      {/* 1. Hero loads & paints first */}
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSectionStream />
      </Suspense>

      {/* 2. Key highlights */}
      <PainPointQuotes />

      {/* 3 & 4. Quad Collection + 3-Pack Trio Builder stream sequentially */}
      <Suspense fallback={<CollectionSkeleton />}>
        <CatalogAndTrioStream />
      </Suspense>

      {/* 5. Ingredients showcase */}
      <EditorialAtelierSection />

      {/* 6. Verified Customer Photo & Video Reviews */}
      <Suspense fallback={null}>
        <ReviewsStream />
      </Suspense>

      {/* 7. FAQs */}
      <StoreFaqSection />

      {/* 7. Track Order & Bulk Order Banner */}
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
