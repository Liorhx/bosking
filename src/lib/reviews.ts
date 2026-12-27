import dns from "node:dns";
import { unstable_cache } from "next/cache";
import {
  addLocalReview,
  deleteLocalReview,
  getLocalReviews,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { ProductReview, ReviewMediaItem } from "@/types";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // ignore if unsupported in edge runtime
}

async function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T | null> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

export interface ReviewStats {
  averageRating: number;
  totalCount: number;
}

export function computeReviewStats(reviews: ProductReview[]): ReviewStats {
  if (reviews.length === 0) {
    return { averageRating: 0, totalCount: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
  return {
    averageRating: Math.round((sum / reviews.length) * 10) / 10,
    totalCount: reviews.length,
  };
}

function sanitizeReviewRow(row: Record<string, unknown>): ProductReview {
  const rawMedia = Array.isArray(row.media) ? row.media : [];
  const media: ReviewMediaItem[] = rawMedia
    .filter(
      (m): m is ReviewMediaItem =>
        Boolean(m) &&
        typeof m === "object" &&
        ((m as ReviewMediaItem).type === "image" ||
          (m as ReviewMediaItem).type === "video") &&
        typeof (m as ReviewMediaItem).url === "string"
    )
    .slice(0, 5);

  return {
    id: String(row.id),
    product_slug: String(row.product_slug || ""),
    product_name: String(row.product_name || ""),
    user_id: row.user_id ? String(row.user_id) : null,
    author_name: String(row.author_name || "Boskin Member"),
    author_avatar_url: row.author_avatar_url
      ? String(row.author_avatar_url)
      : null,
    rating: Math.max(1, Math.min(5, Number(row.rating || 5))),
    title: row.title ? String(row.title) : null,
    comment: String(row.comment || ""),
    media,
    is_verified_buyer: Boolean(row.is_verified_buyer),
    is_approved: row.is_approved !== false,
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

const getCachedReviews = unstable_cache(
  async (): Promise<{ reviews: ProductReview[]; tableMissing: boolean }> => {
    if (!isSupabaseAdminConfigured()) {
      return { reviews: getLocalReviews(), tableMissing: false };
    }

    const admin = createAdminSupabase();
    if (!admin) {
      return { reviews: getLocalReviews(), tableMissing: false };
    }

    const result = await withTimeout(
      admin
        .from("product_reviews")
        .select(
          "id, product_slug, product_name, user_id, author_name, author_avatar_url, rating, title, comment, media, is_verified_buyer, is_approved, created_at"
        )
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(100),
      2500
    );

    if (!result || result.error) {
      const missing = Boolean(
        result?.error &&
          (result.error.code === "PGRST205" ||
            result.error.code === "42P01" ||
            result.error.message.includes("schema cache"))
      );
      return { reviews: getLocalReviews(), tableMissing: missing };
    }

    return {
      reviews: (result.data || []).map((row) =>
        sanitizeReviewRow(row as Record<string, unknown>)
      ),
      tableMissing: false,
    };
  },
  ["boskin-product-reviews"],
  { revalidate: 60, tags: ["reviews"] }
);

export async function listPublicReviews(
  productSlug?: string
): Promise<{ reviews: ProductReview[]; tableMissing: boolean }> {
  const { reviews, tableMissing } = await getCachedReviews();
  if (productSlug && productSlug !== "all") {
    return {
      reviews: reviews.filter((r) => r.product_slug === productSlug),
      tableMissing,
    };
  }
  return { reviews, tableMissing };
}

export async function createProductReview(params: {
  userId: string;
  authorName: string;
  authorEmail: string;
  authorAvatarUrl?: string | null;
  productSlug: string;
  productName: string;
  rating: number;
  title?: string;
  comment: string;
  media: ReviewMediaItem[];
}): Promise<{ review?: ProductReview; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    const created = addLocalReview({
      id: `rev-${Date.now()}`,
      product_slug: params.productSlug,
      product_name: params.productName,
      user_id: params.userId,
      author_name: params.authorName,
      author_avatar_url: params.authorAvatarUrl ?? null,
      rating: params.rating,
      title: params.title?.trim() || null,
      comment: params.comment.trim(),
      media: params.media,
      is_verified_buyer: false,
      is_approved: true,
      created_at: new Date().toISOString(),
    });
    return { review: created };
  }

  const admin = createAdminSupabase()!;

  // Automatically check if user has any paid order on Boskin
  let isVerifiedBuyer = false;
  try {
    const { data: paidOrder } = await admin
      .from("orders")
      .select("id")
      .eq("payment_status", "paid")
      .or(
        `user_id.eq.${params.userId},customer_email.ilike.${params.authorEmail.trim()}`
      )
      .limit(1)
      .maybeSingle();
    isVerifiedBuyer = Boolean(paidOrder);
  } catch {
    // non-fatal
  }

  const { data, error } = await admin
    .from("product_reviews")
    .insert({
      product_slug: params.productSlug,
      product_name: params.productName,
      user_id: params.userId,
      author_name: params.authorName,
      author_email: params.authorEmail.toLowerCase(),
      author_avatar_url: params.authorAvatarUrl ?? null,
      rating: params.rating,
      title: params.title?.trim() || null,
      comment: params.comment.trim(),
      media: params.media,
      is_verified_buyer: isVerifiedBuyer,
      is_approved: true,
    })
    .select(
      "id, product_slug, product_name, user_id, author_name, author_avatar_url, rating, title, comment, media, is_verified_buyer, is_approved, created_at"
    )
    .single();

  if (error || !data) {
    const msg = error?.message || "Could not save review.";
    if (error?.code === "42501" || msg.includes("permission denied")) {
      return {
        error:
          "Permission denied for table product_reviews. Run `grant all privileges on table public.product_reviews to service_role;` in Supabase SQL Editor.",
      };
    }
    if (
      error?.code === "PGRST205" ||
      error?.code === "42P01" ||
      msg.includes("schema cache")
    ) {
      return {
        error:
          "Reviews table is not set up yet. Run the updated supabase/schema.sql in Supabase Dashboard -> SQL Editor.",
      };
    }
    return { error: msg };
  }

  return { review: sanitizeReviewRow(data as Record<string, unknown>) };
}

export async function deleteProductReview(params: {
  id: string;
  userId: string;
  isAdmin: boolean;
}): Promise<{ deleted: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { deleted: deleteLocalReview(params.id) };
  }

  const admin = createAdminSupabase()!;
  const { data: existing, error: fetchError } = await admin
    .from("product_reviews")
    .select("id, user_id")
    .eq("id", params.id)
    .maybeSingle();

  if (fetchError) {
    return { deleted: false, error: fetchError.message };
  }
  if (!existing) {
    return { deleted: false, error: "Review not found." };
  }
  if (!params.isAdmin && existing.user_id !== params.userId) {
    return { deleted: false, error: "You can only delete your own review." };
  }

  const { error: deleteError } = await admin
    .from("product_reviews")
    .delete()
    .eq("id", params.id);

  if (deleteError) {
    return { deleted: false, error: deleteError.message };
  }
  return { deleted: true };
}
