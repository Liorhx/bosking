"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { UserAlertBanner } from "@/components/UserAlertBanner";
import { UserAvatar } from "@/components/UserAvatar";
import { formatUserError, type UserFriendlyError } from "@/lib/friendly-error";
import {
  compressReviewImage,
  prepareReviewVideo,
} from "@/lib/media-compressor";
import { createClient } from "@/lib/supabase/client";
import type { Product, ProductReview, ReviewMediaItem } from "@/types";

interface ReviewerUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

interface DraftMediaItem {
  localId: string;
  type: "image" | "video";
  previewUrl: string;
  status: "uploading" | "ready" | "error";
  progress: number;
  label?: string;
  uploaded?: ReviewMediaItem;
  errorText?: string;
}

interface SignedUploadSlot {
  signedUrl: string;
  publicUrl: string;
  path: string;
  contentType: string;
}

interface ReviewsSectionProps {
  initialReviews: ProductReview[];
  products: Pick<Product, "id" | "slug" | "name">[];
  defaultProductSlug?: string;
  heading?: string;
  eyebrow?: string;
}

const FALLBACK_PROXY_LIMIT = 4 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function putSignedFile(
  signedUrl: string,
  blob: Blob,
  contentType: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.timeout = 45000;
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Connection reset during upload."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Please retry."));
    xhr.send(blob);
  });
}

function postFallbackProxy(
  blob: Blob,
  resourceType: "image" | "video",
  ext: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", blob, `media.${ext}`);
    form.append("resourceType", resourceType);
    form.append("ext", ext);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/reviews/upload");
    xhr.timeout = 30000;
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || "{}") as {
          url?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.url) {
          onProgress?.(100);
          resolve(json.url);
        } else {
          reject(new Error(json.error || `Upload failed (${xhr.status}).`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Upload connection failed."));
    xhr.ontimeout = () => reject(new Error("Upload timed out."));
    xhr.send(form);
  });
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
                filled ? "fill-[#d4af37] text-[#d4af37]" : "text-[#3b3227]"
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
  const [draftMedia, setDraftMedia] = useState<DraftMediaItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<UserFriendlyError | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<ReviewMediaItem | null>(
    null
  );

  // Track latest draftMedia & active background upload promises cleanly across async submit
  const draftMediaRef = useRef<DraftMediaItem[]>([]);
  const pendingUploadsRef = useRef<Map<string, Promise<void>>>(new Map());

  const updateDraftMedia = useCallback(
    (updater: (prev: DraftMediaItem[]) => DraftMediaItem[]) => {
      setDraftMedia((prev) => {
        const next = updater(prev);
        draftMediaRef.current = next;
        return next;
      });
    },
    []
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

  const requestSignedUrls = useCallback(
    async (
      files: Array<{ ext: string; contentType: string }>
    ): Promise<SignedUploadSlot[]> => {
      const res = await fetch("/api/reviews/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files }),
      });
      const json = (await res.json()) as {
        uploads?: SignedUploadSlot[];
        error?: string;
      };
      if (!res.ok || !json.uploads) {
        throw new Error(json.error || "Could not prepare storage upload.");
      }
      return json.uploads;
    },
    []
  );

  const uploadSingleBlob = useCallback(
    async (
      slot: SignedUploadSlot,
      blob: Blob,
      resourceType: "image" | "video",
      ext: string,
      onProgress?: (pct: number) => void
    ): Promise<string> => {
      try {
        await putSignedFile(slot.signedUrl, blob, slot.contentType, onProgress);
        return slot.publicUrl;
      } catch (err) {
        if (blob.size <= FALLBACK_PROXY_LIMIT) {
          return postFallbackProxy(blob, resourceType, ext, onProgress);
        }
        throw err;
      }
    },
    []
  );

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const existingImages = draftMedia.filter((m) => m.type === "image").length;
    const remaining = Math.max(0, 4 - existingImages);
    if (remaining === 0) {
      setAlertError(
        formatUserError("You can attach up to 4 photos per review.", "upload")
      );
      return;
    }

    setAlertError(null);
    setSuccessMsg(null);
    const chosen = files.slice(0, remaining);

    // Show local instant previews immediately and upload in parallel in background
    const placeholders: DraftMediaItem[] = chosen.map((file, idx) => ({
      localId: `img-${Date.now()}-${idx}`,
      type: "image",
      previewUrl: URL.createObjectURL(file),
      status: "uploading",
      progress: 5,
    }));
    updateDraftMedia((prev) => [...prev, ...placeholders]);

    const task = (async () => {
      try {
        const prepared = await Promise.all(
          chosen.map((f) => compressReviewImage(f))
        );
        const slots = await requestSignedUrls(
          prepared.map((p) => ({ ext: p.ext, contentType: p.contentType }))
        );

        await Promise.all(
          prepared.map(async (item, idx) => {
            const localId = placeholders[idx].localId;
            try {
              const publicUrl = await uploadSingleBlob(
                slots[idx],
                item.file,
                "image",
                item.ext,
                (pct) => {
                  updateDraftMedia((prev) =>
                    prev.map((m) =>
                      m.localId === localId ? { ...m, progress: pct } : m
                    )
                  );
                }
              );
              updateDraftMedia((prev) =>
                prev.map((m) =>
                  m.localId === localId
                    ? {
                        ...m,
                        status: "ready",
                        progress: 100,
                        label: item.wasCompressed
                          ? `${formatBytes(item.originalBytes)} → ${formatBytes(
                              item.compressedBytes
                            )}`
                          : formatBytes(item.compressedBytes),
                        uploaded: {
                          type: "image",
                          url: publicUrl,
                          width: item.width,
                          height: item.height,
                          bytes: item.compressedBytes,
                        },
                      }
                    : m
                )
              );
            } catch (err) {
              const friendly = formatUserError(err, "upload");
              setAlertError(friendly);
              updateDraftMedia((prev) =>
                prev.map((m) =>
                  m.localId === localId
                    ? { ...m, status: "error", errorText: friendly.message }
                    : m
                )
              );
            }
          })
        );
      } catch (err) {
        setAlertError(formatUserError(err, "upload"));
        const ids = new Set(placeholders.map((p) => p.localId));
        updateDraftMedia((prev) => prev.filter((m) => !ids.has(m.localId)));
      }
    })();

    const batchKey = `batch-img-${Date.now()}`;
    pendingUploadsRef.current.set(batchKey, task);
    task.finally(() => {
      pendingUploadsRef.current.delete(batchKey);
    });
  };

  const handleVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (draftMedia.some((m) => m.type === "video")) {
      setAlertError(
        formatUserError("You can attach 1 video per review.", "upload")
      );
      return;
    }

    setAlertError(null);
    setSuccessMsg(null);
    const localId = `vid-${Date.now()}`;
    const previewUrl = URL.createObjectURL(file);

    updateDraftMedia((prev) => [
      ...prev,
      {
        localId,
        type: "video",
        previewUrl,
        status: "uploading",
        progress: 2,
        label: `Uploading ${formatBytes(file.size)}...`,
      },
    ]);

    const task = (async () => {
      try {
        const prepared = await prepareReviewVideo(file);
        const signRequests = [
          { ext: prepared.ext, contentType: prepared.contentType },
          ...(prepared.posterBlob
            ? [{ ext: "webp", contentType: "image/webp" }]
            : []),
        ];
        const slots = await requestSignedUrls(signRequests);

        const [videoUrl, posterUrl] = await Promise.all([
          uploadSingleBlob(
            slots[0],
            prepared.file,
            "video",
            prepared.ext,
            (pct) => {
              updateDraftMedia((prev) =>
                prev.map((m) =>
                  m.localId === localId
                    ? { ...m, progress: pct, label: `Uploading · ${pct}%` }
                    : m
                )
              );
            }
          ),
          prepared.posterBlob && slots[1]
            ? uploadSingleBlob(
                slots[1],
                prepared.posterBlob,
                "image",
                "webp"
              ).catch(() => null)
            : Promise.resolve(null),
        ]);

        updateDraftMedia((prev) =>
          prev.map((m) =>
            m.localId === localId
              ? {
                  ...m,
                  status: "ready",
                  progress: 100,
                  label: formatBytes(prepared.bytes),
                  uploaded: {
                    type: "video",
                    url: videoUrl,
                    posterUrl,
                    width: prepared.width,
                    height: prepared.height,
                    bytes: prepared.bytes,
                  },
                }
              : m
          )
        );
      } catch (err) {
        setAlertError(formatUserError(err, "upload"));
        updateDraftMedia((prev) => prev.filter((m) => m.localId !== localId));
      }
    })();

    pendingUploadsRef.current.set(localId, task);
    task.finally(() => {
      pendingUploadsRef.current.delete(localId);
    });
  };

  const removeDraftMedia = (localId: string) => {
    updateDraftMedia((prev) => {
      const target = prev.find((m) => m.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.localId !== localId);
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setAlertError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      // Wait cleanly if user tapped Submit while a background upload is finishing
      if (pendingUploadsRef.current.size > 0) {
        await Promise.all(Array.from(pendingUploadsRef.current.values()));
      }

      const finalizedMedia = draftMediaRef.current
        .filter((m) => m.status === "ready" && m.uploaded)
        .map((m) => m.uploaded!);

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: selectedSlug,
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
          media: finalizedMedia,
        }),
      });
      const data = (await res.json()) as {
        review?: ProductReview;
        error?: string;
      };

      if (!res.ok || !data.review) {
        setAlertError(
          formatUserError(data.error || "Could not submit your review.", "review")
        );
        return;
      }

      setReviews((prev) => [data.review!, ...prev]);
      setTitle("");
      setComment("");
      setRating(5);
      updateDraftMedia(() => []);
      setComposerOpen(false);
      setSuccessMsg("Thank you! Your review has been published.");
    } catch (err) {
      setAlertError(formatUserError(err, "review"));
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

  const hasUploading = draftMedia.some((m) => m.status === "uploading");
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

        {/* Product Filter Pills */}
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

        {successMsg && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200 sm:text-sm">
            <span>{successMsg}</span>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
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
                    photo &amp; name appear on your review, and you can upload
                    photos or short videos.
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
                        Posting with your Google / Boskin profile photo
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

                {/* Pick Media First (uploads in background while typing!) */}
                <div className="space-y-3 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#a69984]">
                      Add photos or a short clip (up to 25s / 25 MB) — uploads
                      in background while you write.
                    </p>
                    {hasUploading && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#c8a46b]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Uploading in background...
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs font-semibold text-[#ead09a] transition hover:border-[#c8a46b]">
                      <ImagePlus className="h-4 w-4" />
                      <span>Add Photos (Max 4)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={submitting}
                        onChange={handleImagePick}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs font-semibold text-[#ead09a] transition hover:border-[#c8a46b]">
                      <Video className="h-4 w-4" />
                      <span>Add Short Video (≤25s)</span>
                      <input
                        type="file"
                        accept="video/*"
                        disabled={submitting}
                        onChange={handleVideoPick}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {draftMedia.length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {draftMedia.map((media) => (
                        <div
                          key={media.localId}
                          className="relative overflow-hidden rounded-xl border border-[#2a241d] bg-[#141210]"
                        >
                          {media.type === "image" ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={media.previewUrl}
                              alt="Review photo preview"
                              className="h-20 w-20 object-cover"
                            />
                          ) : (
                            <div className="relative flex h-20 w-24 items-center justify-center bg-black">
                              <Film className="h-6 w-6 text-[#c8a46b]" />
                            </div>
                          )}

                          {media.status === "uploading" && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 text-[10px] font-bold text-[#ead09a]">
                              <Loader2 className="mb-0.5 h-4 w-4 animate-spin" />
                              <span>{media.progress}%</span>
                            </div>
                          )}

                          {media.label && media.status === "ready" && (
                            <span className="block bg-black/80 px-1.5 py-0.5 text-center text-[9px] text-emerald-300">
                              {media.label}
                            </span>
                          )}

                          {media.status === "error" && (
                            <span className="block bg-red-950/90 px-1.5 py-0.5 text-center text-[9px] text-red-200">
                              Failed
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => removeDraftMedia(media.localId)}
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

                <UserAlertBanner
                  variant="inline"
                  error={alertError}
                  onDismiss={() => setAlertError(null)}
                />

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
                    disabled={submitting}
                    className="rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
                  >
                    {submitting
                      ? hasUploading
                        ? "Finishing upload..."
                        : "Publishing..."
                      : "Submit Review"}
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
                preload="metadata"
                className="max-h-[82vh] w-full bg-black"
              />
            )}
          </div>
        </div>
      )}

      <UserAlertBanner
        variant="floating"
        error={alertError}
        onDismiss={() => setAlertError(null)}
      />
    </section>
  );
}
