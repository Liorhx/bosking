import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { BlendGallerySection } from "@/components/BlendGallerySection";
import { CatalogSection } from "@/components/CatalogSection";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ReviewsSection } from "@/components/ReviewsSection";
import { TrioBundleBuilder } from "@/components/TrioBundleBuilder";
import { getCatalogProducts, getProductBySlug } from "@/lib/catalog";
import { getSeoSiteUrl } from "@/lib/env";
import { listPublicReviews } from "@/lib/reviews";

export const revalidate = 300;

export async function generateStaticParams() {
  const products = await getCatalogProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Fragrance Not Found" };
  }

  const price = product.variants?.[0]?.price_inr ?? 799;
  const title = `${product.name} — ${product.subtitle}`;
  const description = `${product.name} (${product.concentration}, ${product.longevity}) — ₹${price} for ${product.variants?.[0]?.size_ml || "50ml"}. ${product.description}`;
  const canonicalUrl = `${getSeoSiteUrl()}/products/${product.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title: `${title} | BOSKIN`,
      description,
      images: [
        {
          url: product.image_url,
          width: 850,
          height: 850,
          alt: product.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | BOSKIN`,
      description,
      images: [product.image_url],
    },
  };
}

async function SuggestedSectionStream({ slug }: { slug: string }) {
  const [products, { reviews }] = await Promise.all([
    getCatalogProducts(),
    listPublicReviews(),
  ]);
  return (
    <>
      <ReviewsSection
        initialReviews={reviews}
        products={products.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
        }))}
        defaultProductSlug={slug}
        eyebrow="Wearer Reviews"
        heading="Reviews & Wear Tests"
      />
      <div className="border-t border-[#2a241d]">
        <CatalogSection
          products={products}
          eyebrow="Suggested Products"
          heading="Explore All Signature Scents"
          splitBySize={false}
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

  const siteUrl = getSeoSiteUrl();
  const primaryVariant = product.variants?.[0];
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: `${siteUrl}${product.image_url}`,
    brand: {
      "@type": "Brand",
      name: "BOSKIN",
    },
    sku: primaryVariant?.sku || product.slug.toUpperCase(),
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: primaryVariant?.price_inr ?? 799,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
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

      {/* 3. Customer Reviews, Suggested Perfumes & Trio Bundle */}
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
        <SuggestedSectionStream slug={product.slug} />
      </Suspense>
    </div>
  );
}
