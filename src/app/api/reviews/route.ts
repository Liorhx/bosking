import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { getCatalogProducts } from "@/lib/catalog";
import {
  computeReviewStats,
  createProductReview,
  deleteProductReview,
  listPublicReviews,
} from "@/lib/reviews";
import type { ReviewMediaItem } from "@/types";

function isAllowedMediaUrl(url: string): boolean {
  if (!url.startsWith("https://")) return false;
  if (url.startsWith("https://res.cloudinary.com/")) return true;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(
    /\/$/,
    ""
  );
  if (
    supabaseUrl &&
    url.startsWith(`${supabaseUrl}/storage/v1/object/public/review-media/`)
  ) {
    return true;
  }
  return false;
}

function sanitizeSubmittedMedia(input: unknown): ReviewMediaItem[] {
  if (!Array.isArray(input)) return [];
  const valid: ReviewMediaItem[] = [];
  let imageCount = 0;
  let videoCount = 0;

  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<ReviewMediaItem>;
    if (raw.type !== "image" && raw.type !== "video") continue;
    if (typeof raw.url !== "string" || !isAllowedMediaUrl(raw.url)) continue;

    if (raw.type === "image") {
      if (imageCount >= 4) continue;
      imageCount += 1;
    } else {
      if (videoCount >= 1) continue;
      videoCount += 1;
    }

    valid.push({
      type: raw.type,
      url: raw.url.slice(0, 500),
      posterUrl:
        typeof raw.posterUrl === "string" && isAllowedMediaUrl(raw.posterUrl)
          ? raw.posterUrl.slice(0, 500)
          : null,
      width: typeof raw.width === "number" ? raw.width : undefined,
      height: typeof raw.height === "number" ? raw.height : undefined,
      bytes: typeof raw.bytes === "number" ? raw.bytes : undefined,
    });
  }

  return valid;
}

function invalidateReviewCaches(slug?: string) {
  revalidateTag("reviews", "max");
  revalidatePath("/");
  if (slug) {
    revalidatePath(`/products/${slug}`);
  } else {
    revalidatePath("/products/[slug]", "page");
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productSlug = searchParams.get("productSlug") || undefined;
  const { reviews, tableMissing } = await listPublicReviews(productSlug);
  return NextResponse.json({
    reviews,
    stats: computeReviewStats(reviews),
    tableMissing,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUserSummary();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with Google or Email to submit a review." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      productSlug?: string;
      rating?: number;
      title?: string;
      comment?: string;
      media?: unknown;
    };

    const productSlug = body.productSlug?.trim() || "";
    const comment = body.comment?.trim() || "";
    const rating = Math.round(Number(body.rating || 0));

    if (!productSlug) {
      return NextResponse.json(
        { error: "Please choose the perfume you are reviewing." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please choose a rating between 1 and 5 stars." },
        { status: 400 }
      );
    }
    if (comment.length < 5) {
      return NextResponse.json(
        { error: "Please write at least a short review (5+ characters)." },
        { status: 400 }
      );
    }

    const catalog = await getCatalogProducts();
    const matchedProduct = catalog.find((p) => p.slug === productSlug);
    if (!matchedProduct) {
      return NextResponse.json(
        { error: "Selected perfume was not found." },
        { status: 404 }
      );
    }

    const media = sanitizeSubmittedMedia(body.media);
    const result = await createProductReview({
      userId: user.id,
      authorName: user.fullName || user.email.split("@")[0] || "Boskin Member",
      authorEmail: user.email,
      authorAvatarUrl: user.avatarUrl ?? null,
      productSlug: matchedProduct.slug,
      productName: matchedProduct.name,
      rating,
      title: body.title?.trim().slice(0, 100),
      comment: comment.slice(0, 1500),
      media,
    });

    if (result.error || !result.review) {
      return NextResponse.json(
        { error: result.error || "Could not submit review." },
        { status: 500 }
      );
    }

    invalidateReviewCaches(matchedProduct.slug);
    return NextResponse.json({ review: result.review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid review payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUserSummary();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { id?: string };
  if (!body.id?.trim()) {
    return NextResponse.json({ error: "Review ID is required." }, { status: 400 });
  }

  const res = await deleteProductReview({
    id: body.id.trim(),
    userId: user.id,
    isAdmin: user.role === "admin",
  });

  if (!res.deleted) {
    return NextResponse.json(
      { error: res.error || "Could not delete review." },
      { status: 403 }
    );
  }

  invalidateReviewCaches();
  return NextResponse.json({ deleted: true });
}
