import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { BlendGallerySection } from "@/components/BlendGallerySection";
import { CatalogSection } from "@/components/CatalogSection";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { TrioBundleBuilder } from "@/components/TrioBundleBuilder";
import { getCatalogProducts, getProductBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

async function SuggestedSectionStream() {
  const products = await getCatalogProducts();
  return (
    <>
      <div className="border-t border-[#2a241d]">
        <CatalogSection
          products={products}
          eyebrow="Suggested Products"
          heading="Explore All Signature Scents"
        />
      </div>
      <TrioBundleBuilder products={products} />
    </>
  );
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div>
      {/* 1. Primary Product Image & Details */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/#collection"
          className="mb-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#a69984] transition hover:text-[#ead09a] active:opacity-75"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Collection
        </Link>

        <ProductDetailClient product={product} />
      </div>

      {/* 2. Blend Formulation Images (shown directly below product details) */}
      <BlendGallerySection slug={product.slug} />

      {/* 3. Suggested Signature Perfumes & Trio Bundle */}
      <Suspense
        fallback={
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
        }
      >
        <SuggestedSectionStream />
      </Suspense>
    </div>
  );
}
