"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Film,
  ImagePlus,
  Loader2,
  Play,
  Sparkles,
  Star,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import {
  compressReviewImage,
  compressReviewVideo,
  optimizeCloudinaryDeliveryUrl,
} from "@/lib/media-compressor";
import { createClient } from "@/lib/supabase/client";
import type { Product, ProductReview, ReviewMediaItem } from "@/types";

interface ReviewerUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

interface DraftMedia extends ReviewMediaItem {
  localLabel?: string;
}

interface ReviewsSectionProps {
  initialReviews: ProductReview[];
  products: Pick<Product, "id" | "slug" | "name">[];
  defaultProductSlug?: string;
  heading?: string;
  eyebrow?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StarRow({
  rating,
  size = "sm",
  interactive = false,
  onSelect,
}: {
  rating: number;
  size?: "sm" | "lg";
  interactive?: boolean;
  onSelect?: (n: number) => void;
}) {
  const cls = size === "lg" ? "h-6 w-6" : "h-3.5 w-3.5";
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= rating;
        if (!interactive) {
          return (
            <Star
              key={n}
              className={`${cls} ${
                filled
                  ? "fill-[#d4af37] text-[#d4af37]"
                  : "text-[#3b3227]"
              }`}
            />
          );
        }
        return (
          <button
            key={n}
            type="button"
            onClick={() => onSelect?.(n)}
            aria-label={`Rate ${n} stars`}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={`${cls} ${
                filled
                  ? "fill-[#d4af37] text-[#d4af37]"
                  : "text-[#4a3e30] hover:text-[#c8a46b]"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

const PROXY_UPLOAD_LIMIT_BYTES = 3.8 * 1024 * 1024;
const CLOUDINARY_CHUNK_BYTES = 6 * 1024 * 1024;

function sendXhrFormData<T>(params: {
  url: string;
  formData: FormData;
  headers?: Record<string, string>;
  timeoutMs?: number;
  onProgress?: (pct: number) => void;
}): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.url);
    xhr.timeout = params.timeoutMs ?? 35000;
    if (params.headers) {
      for (const [k, v] of Object.entries(params.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        params.onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as T & {
          error?: string | { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          const msg =
            typeof parsed.error === "string"
              ? parsed.error
              : parsed.error?.message || `Upload failed (${xhr.status}).`;
          reject(new Error(msg));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () =>
      reject(new Error("Connection reset while uploading. Check network and retry."));
    xhr.ontimeout = () =>
      reject(new Error("Upload timed out due to slow connection. Try a smaller file."));
    xhr.send(params.formData);
  });
}

async function withRetries<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Upload failed.");
}

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

export function ReviewsSection({
  initialReviews,
  products,
  defaultProductSlug,
  heading = "Customer Reviews & Stories",
  eyebrow = "Verified Community",
}: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [activeFilter, setActiveFilter] = useState<string>(
    defaultProductSlug || "all"
  );
  const [currentUser, setCurrentUser] = useState<ReviewerUser | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    defaultProductSlug || products[0]?.slug || "boskin-sniper"
  );
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [draftMedia, setDraftMedia] = useState<DraftMedia[]>([]);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [lightboxMedia, setLightboxMedia] = useState<ReviewMediaItem | null>(
    null
  );

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const mapSessionUser = (
      user: {
        id: string;
        email?: string | null;
        user_metadata?: Record<string, unknown>;
      } | null
    ): ReviewerUser | null => {
      if (!user) return null;
      const meta = user.user_metadata || {};
      const email = user.email || "";
      return {
        id: user.id,
        email,
        fullName:
          (meta.full_name as string) ||
          (meta.name as string) ||
          email.split("@")[0] ||
          "Boskin Member",
        avatarUrl:
          (meta.avatar_url as string) || (meta.picture as string) || null,
      };
    };

    supabase.auth.getSession().then(({ data }) => {
      setCurrentUser(mapSessionUser(data.session?.user ?? null));
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setCurrentUser(mapSessionUser(session?.user ?? null));
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const visibleReviews = useMemo(() => {
    if (activeFilter === "all") return reviews;
    return reviews.filter((r) => r.product_slug === activeFilter);
  }, [reviews, activeFilter]);

  const averageRating = useMemo(() => {
    if (visibleReviews.length === 0) return 0;
    const total = visibleReviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((total / visibleReviews.length) * 10) / 10;
  }, [visibleReviews]);

  const getUploadSignature = useCallback(
    async (resourceType: "image" | "video"): Promise<UploadSignature> => {
      const sigRes = await fetch("/api/reviews/upload-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType }),
      });
      const sigData = (await sigRes.json()) as Partial<UploadSignature> & {
        error?: string;
      };
      if (!sigRes.ok || !sigData.signature || !sigData.cloudName) {
        throw new Error(
          sigData.error || "Could not authorize Cloudinary media upload."
        );
      }
      return {
        cloudName: sigData.cloudName,
        apiKey: sigData.apiKey || "",
        timestamp: sigData.timestamp || 0,
        folder: sigData.folder || "boskin-reviews",
        signature: sigData.signature,
      };
    },
    []
  );

  const uploadToCloudinary = useCallback(
    async (
      blob: Blob,
      filename: string,
      resourceType: "image" | "video",
      sharedSig?: UploadSignature,
      onProgress?: (pct: number) => void
    ): Promise<{
      url: string;
      posterUrl?: string;
      width?: number;
      height?: number;
      bytes?: number;
    }> => {
      const sigData = sharedSig || (await getUploadSignature(resourceType));
      const endpoint = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/${resourceType}/upload`;
      const buildBaseForm = (chunk: Blob) => {
        const form = new FormData();
        form.append("file", chunk, filename);
        form.append("api_key", sigData.apiKey);
        form.append("timestamp", String(sigData.timestamp));
        form.append("folder", sigData.folder);
        form.append("signature", sigData.signature);
        return form;
      };

      type CloudinaryResponse = {
        secure_url?: string;
        width?: number;
        height?: number;
        bytes?: number;
      };

      try {
        let uploadJson: CloudinaryResponse = {};
        if (blob.size > CLOUDINARY_CHUNK_BYTES) {
          const uniqueUploadId = `bskn-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 8)}`;
          const totalChunks = Math.ceil(blob.size / CLOUDINARY_CHUNK_BYTES);
          for (let i = 0; i < totalChunks; i += 1) {
            const start = i * CLOUDINARY_CHUNK_BYTES;
            const end = Math.min(start + CLOUDINARY_CHUNK_BYTES, blob.size);
            const chunk = blob.slice(start, end);
            uploadJson = await withRetries(
              () =>
                sendXhrFormData<CloudinaryResponse>({
                  url: endpoint,
                  formData: buildBaseForm(chunk),
                  timeoutMs: 45000,
                  headers: {
                    "X-Unique-Upload-Id": uniqueUploadId,
                    "Content-Range": `bytes ${start}-${end - 1}/${blob.size}`,
                  },
                  onProgress: (chunkPct) => {
                    const overall = Math.round(
                      ((i + chunkPct / 100) / totalChunks) * 100
                    );
                    onProgress?.(overall);
                  },
                }),
              2
            );
          }
        } else {
          uploadJson = await withRetries(
            () =>
              sendXhrFormData<CloudinaryResponse>({
                url: endpoint,
                formData: buildBaseForm(blob),
                timeoutMs: 30000,
                onProgress,
              }),
            2
          );
        }

        if (!uploadJson.secure_url) {
          throw new Error("Cloudinary upload failed.");
        }

        const optimized = optimizeCloudinaryDeliveryUrl(
          uploadJson.secure_url,
          resourceType
        );
        return {
          url: optimized.url,
          posterUrl: optimized.posterUrl,
          width: uploadJson.width,
          height: uploadJson.height,
          bytes: uploadJson.bytes,
        };
      } catch (directErr) {
        // Fallback through same-origin API only if direct browser->Cloudinary failed & file <= 3.8MB
        if (blob.size <= PROXY_UPLOAD_LIMIT_BYTES) {
          const proxyForm = new FormData();
          proxyForm.append("file", blob, filename);
          proxyForm.append("resourceType", resourceType);
          return sendXhrFormData<{
            url: string;
            posterUrl?: string;
            width?: number;
            height?: number;
            bytes?: number;
          }>({
            url: "/api/reviews/upload",
            formData: proxyForm,
            timeoutMs: 30000,
            onProgress,
          });
        }
        throw directErr;
      }
    },
    [getUploadSignature]
  );

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const existingImages = draftMedia.filter((m) => m.type === "image").length;
    const remainingSlots = Math.max(0, 4 - existingImages);
    if (remainingSlots === 0) {
      setFeedback({
        type: "error",
        text: "You can attach up to 4 photos per review.",
      });
      return;
    }

    setFeedback(null);
    setUploadingMedia(true);

    try {
      const selected = files.slice(0, remainingSlots);
      setUploadStatus(`Compressing ${selected.length} photo(s)...`);
      const [sig, compressedList] = await Promise.all([
        getUploadSignature("image"),
        Promise.all(selected.map((file) => compressReviewImage(file))),
      ]);

      const uploadedItems = await Promise.all(
        compressedList.map(async (compressed) => {
          const uploaded = await uploadToCloudinary(
            compressed.file,
            compressed.filename,
            "image",
            sig,
            (pct) =>
              setUploadStatus(
                `Uploading photo (${formatBytes(
                  compressed.compressedBytes
                )}) · ${pct}%`
              )
          );
          return {
            type: "image" as const,
            url: uploaded.url,
            width: uploaded.width || compressed.width,
            height: uploaded.height || compressed.height,
            bytes: uploaded.bytes || compressed.compressedBytes,
            localLabel: compressed.wasCompressed
              ? `${formatBytes(compressed.originalBytes)} → ${formatBytes(
                  compressed.compressedBytes
                )}`
              : formatBytes(compressed.compressedBytes),
          };
        })
      );
      setDraftMedia((prev) => [...prev, ...uploadedItems]);
      setUploadStatus(null);
    } catch (err) {
      setUploadStatus(null);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload image.",
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (draftMedia.some((m) => m.type === "video")) {
      setFeedback({
        type: "error",
        text: "You can attach 1 video per review.",
      });
      return;
    }

    setFeedback(null);
    setUploadingMedia(true);

    try {
      setUploadStatus("Preparing video...");
      const [sig, compressed] = await Promise.all([
        getUploadSignature("video"),
        compressReviewVideo(file, (pct) => {
          setUploadStatus(`Compressing video (${pct}%)...`);
        }),
      ]);

      const uploaded = await uploadToCloudinary(
        compressed.file,
        compressed.filename,
        "video",
        sig,
        (pct) =>
          setUploadStatus(
            `Uploading video (${formatBytes(
              compressed.compressedBytes
            )}) · ${pct}%`
          )
      );

      setDraftMedia((prev) => [
        ...prev,
        {
          type: "video",
          url: uploaded.url,
          posterUrl: uploaded.posterUrl || null,
          width: uploaded.width || compressed.width,
          height: uploaded.height || compressed.height,
          bytes: uploaded.bytes || compressed.compressedBytes,
          localLabel: compressed.wasCompressed
            ? `${formatBytes(compressed.originalBytes)} → ${formatBytes(
                compressed.compressedBytes
              )}`
            : formatBytes(compressed.compressedBytes),
        },
      ]);
      setUploadStatus(null);
    } catch (err) {
      setUploadStatus(null);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to process video.",
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: selectedSlug,
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
          media: draftMedia.map((m) => ({
            type: m.type,
            url: m.url,
            posterUrl: m.posterUrl,
            width: m.width,
            height: m.height,
            bytes: m.bytes,
          })),
        }),
      });
      const data = (await res.json()) as {
        review?: ProductReview;
        error?: string;
      };

      if (!res.ok || !data.review) {
        setFeedback({
          type: "error",
          text: data.error || "Could not submit your review.",
        });
        return;
      }

      setReviews((prev) => [data.review!, ...prev]);
      setTitle("");
      setComment("");
      setRating(5);
      setDraftMedia([]);
      setComposerOpen(false);
      setFeedback({
        type: "success",
        text: "Thank you! Your review has been published.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while publishing review.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm("Delete your review?")) return;
    try {
      const res = await fetch("/api/reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: reviewId }),
      });
      if (!res.ok) return;
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch {
      // ignore
    }
  };

  const loginRedirectUrl = defaultProductSlug
    ? `/login?redirect=${encodeURIComponent(
        `/products/${defaultProductSlug}#reviews`
      )}`
    : `/login?redirect=${encodeURIComponent("/#reviews")}`;

  return (
    <section
      id="reviews"
      className="border-t border-[#2a241d] bg-[#0b0a09] py-8 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 border-b border-[#2a241d] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
              {eyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight text-[#f5efe6] sm:text-3xl">
              {heading}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#cbb896]">
              {visibleReviews.length > 0 ? (
                <>
                  <StarRow rating={Math.round(averageRating)} />
                  <span className="font-semibold text-[#ead09a]">
                    {averageRating} / 5
                  </span>
                  <span className="text-[#a69984]">
                    ({visibleReviews.length}{" "}
                    {visibleReviews.length === 1 ? "review" : "reviews"})
                  </span>
                </>
              ) : (
                <span className="text-[#a69984]">
                  Be the first Boskin wearer to share a photo or video review.
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-[#c8a46b] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] transition hover:bg-[#ead09a] sm:self-auto"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {composerOpen ? "Close Review Form" : "Write a Review"}
          </button>
        </div>

        {/* Product Filter Pills (Homepage or Multi-Scent view) */}
        {products.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                activeFilter === "all"
                  ? "bg-[#ead09a] text-[#0b0a09]"
                  : "border border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#c8a46b]/50"
              }`}
            >
              All Scents ({reviews.length})
            </button>
            {products.map((prod) => {
              const count = reviews.filter(
                (r) => r.product_slug === prod.slug
              ).length;
              const active = activeFilter === prod.slug;
              return (
                <button
                  key={prod.slug}
                  type="button"
                  onClick={() => setActiveFilter(prod.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                    active
                      ? "bg-[#ead09a] text-[#0b0a09]"
                      : "border border-[#2a241d] bg-[#141210] text-[#cbb896] hover:border-[#c8a46b]/50"
                  }`}
                >
                  {prod.name.replace(/^Boskin\s+/i, "")} ({count})
                </button>
              );
            })}
          </div>
        )}

        {feedback && (
          <div
            className={`mt-4 flex items-center justify-between rounded-xl border px-4 py-3 text-xs sm:text-sm ${
              feedback.type === "error"
                ? "border-red-500/40 bg-red-950/30 text-red-200"
                : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss"
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Composer / Auth Gate */}
        {composerOpen && (
          <div className="mt-5 rounded-2xl border border-[#c8a46b]/40 bg-[#141210] p-4 sm:p-6">
            {!currentUser ? (
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-base font-bold text-[#f5efe6]">
                    Sign Up / Sign In to Post Your Review
                  </h3>
                  <p className="mt-1 text-xs text-[#a69984]">
                    Sign in once with Google or Email OTP. Your Google profile
                    photo &amp; name will appear on your review, and you can
                    upload photos or compressed videos.
                  </p>
                </div>
                <Link
                  href={loginRedirectUrl}
                  className="shrink-0 rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] transition hover:bg-[#ead09a]"
                >
                  Sign In with Google / Email
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a241d] pb-3.5">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      avatarUrl={currentUser.avatarUrl}
                      fullName={currentUser.fullName}
                      email={currentUser.email}
                      size="lg"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#f5efe6]">
                        {currentUser.fullName}
                      </p>
                      <p className="text-[11px] text-[#a69984]">
                        Posting with your Boskin profile photo
                      </p>
                    </div>
                  </div>
                  <StarRow
                    rating={rating}
                    size="lg"
                    interactive
                    onSelect={setRating}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1 text-xs text-[#cbb896]">
                    <span>Perfume *</span>
                    <select
                      value={selectedSlug}
                      onChange={(e) => setSelectedSlug(e.target.value)}
                      className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                    >
                      {products.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs text-[#cbb896]">
                    <span>Headline (Optional)</span>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={100}
                      placeholder="e.g. Lasted 2 days on my jacket"
                      className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs text-[#cbb896]">
                  <span>Your Experience *</span>
                  <textarea
                    required
                    minLength={5}
                    maxLength={1500}
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how the scent projects, how long it lasted, or your unboxing experience..."
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                  />
                </label>

                {/* Photo & Compressed Video Upload Controls */}
                <div className="space-y-3 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs font-semibold text-[#ead09a] transition hover:border-[#c8a46b]">
                      <ImagePlus className="h-4 w-4" />
                      <span>Add Photos (Max 4)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingMedia || submitting}
                        onChange={handleImagePick}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs font-semibold text-[#ead09a] transition hover:border-[#c8a46b]">
                      <Video className="h-4 w-4" />
                      <span>Add Video (Auto-Compressed)</span>
                      <input
                        type="file"
                        accept="video/*"
                        disabled={uploadingMedia || submitting}
                        onChange={handleVideoPick}
                        className="hidden"
                      />
                    </label>

                    {uploadStatus && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#c8a46b]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {uploadStatus}
                      </span>
                    )}
                  </div>

                  {draftMedia.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {draftMedia.map((media, idx) => (
                        <div
                          key={`${media.url}-${idx}`}
                          className="relative overflow-hidden rounded-xl border border-[#2a241d] bg-[#141210]"
                        >
                          {media.type === "image" ? (
                            <Image
                              src={media.url}
                              alt="Uploaded review photo"
                              width={88}
                              height={88}
                              className="h-20 w-20 object-cover"
                            />
                          ) : (
                            <div className="relative flex h-20 w-24 items-center justify-center bg-black">
                              {media.posterUrl ? (
                                <Image
                                  src={media.posterUrl}
                                  alt="Video thumbnail"
                                  fill
                                  sizes="96px"
                                  className="object-cover opacity-75"
                                />
                              ) : (
                                <Film className="h-6 w-6 text-[#c8a46b]" />
                              )}
                              <Play className="relative z-10 h-5 w-5 text-white drop-shadow" />
                            </div>
                          )}
                          {media.localLabel && (
                            <span className="block bg-black/80 px-1.5 py-0.5 text-center text-[9px] text-emerald-300">
                              {media.localLabel}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setDraftMedia((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label="Remove media"
                            className="absolute right-1 top-1 rounded-full bg-black/80 p-1 text-white hover:bg-red-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="rounded-full border border-[#2a241d] px-5 py-2.5 text-xs font-semibold text-[#cbb896] hover:border-[#c8a46b]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingMedia}
                    className="rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
                  >
                    {submitting ? "Publishing..." : "Submit Review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Reviews Grid */}
        {visibleReviews.length > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleReviews.map((review) => {
              const isOwner = Boolean(
                currentUser?.id && review.user_id === currentUser.id
              );
              return (
                <article
                  key={review.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          avatarUrl={review.author_avatar_url}
                          fullName={review.author_name}
                          size="sm"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#f5efe6]">
                              {review.author_name}
                            </p>
                            {review.is_verified_buyer && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-300">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Verified
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-[#8d7f6a]">
                            {review.product_name} ·{" "}
                            {new Date(review.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </p>
                        </div>
                      </div>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(review.id)}
                          aria-label="Delete your review"
                          className="rounded-lg p-1 text-[#8d7f6a] hover:bg-red-500/10 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3">
                      <StarRow rating={review.rating} />
                      {review.title && (
                        <h3 className="mt-2 text-sm font-semibold text-[#ead09a]">
                          {review.title}
                        </h3>
                      )}
                      <p className="mt-1.5 text-xs leading-relaxed text-[#d6cbb8]">
                        {review.comment}
                      </p>
                    </div>
                  </div>

                  {review.media && review.media.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {review.media.map((item, idx) => (
                        <button
                          key={`${review.id}-m-${idx}`}
                          type="button"
                          onClick={() => setLightboxMedia(item)}
                          className="group relative h-16 w-16 overflow-hidden rounded-xl border border-[#2a241d] bg-black transition hover:border-[#c8a46b]"
                        >
                          {item.type === "image" ? (
                            <Image
                              src={item.url}
                              alt="Customer review photo"
                              fill
                              sizes="64px"
                              loading="lazy"
                              className="object-cover transition group-hover:scale-105"
                            />
                          ) : (
                            <>
                              {item.posterUrl ? (
                                <Image
                                  src={item.posterUrl}
                                  alt="Customer review video"
                                  fill
                                  sizes="64px"
                                  loading="lazy"
                                  className="object-cover opacity-80"
                                />
                              ) : (
                                <Film className="mx-auto h-5 w-5 text-[#c8a46b]" />
                              )}
                              <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <Play className="h-5 w-5 fill-white text-white drop-shadow" />
                              </span>
                            </>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Media Lightbox Modal */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxMedia(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-[#2a241d] bg-[#141210]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              aria-label="Close preview"
              className="absolute right-3 top-3 z-20 rounded-full bg-black/75 p-2 text-white hover:bg-black"
            >
              <X className="h-4 w-4" />
            </button>

            {lightboxMedia.type === "image" ? (
              <Image
                src={lightboxMedia.url}
                alt="Review media preview"
                width={lightboxMedia.width || 1000}
                height={lightboxMedia.height || 1000}
                className="max-h-[82vh] w-full object-contain"
              />
            ) : (
              <video
                src={lightboxMedia.url}
                poster={lightboxMedia.posterUrl || undefined}
                controls
                autoPlay
                playsInline
                className="max-h-[82vh] w-full bg-black"
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
