import dns from "node:dns";
import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import { createAdminSupabase, createServerSupabase } from "@/lib/supabase/server";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // ignore in non-Node runtimes
}

const REVIEW_BUCKET = "review-media";
let bucketReady = false;

async function ensureReviewBucket() {
  if (bucketReady) return;
  const admin = createAdminSupabase();
  if (!admin) return;
  const { error } = await admin.storage.getBucket(REVIEW_BUCKET);
  if (error) {
    await admin.storage.createBucket(REVIEW_BUCKET, {
      public: true,
      fileSizeLimit: 25 * 1024 * 1024,
    });
  }
  bucketReady = true;
}

function sanitizeExt(ext: string, fallback: string): string {
  const clean = ext.toLowerCase().replace(/[^a-z0-9]/g, "");
  return clean || fallback;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase Storage is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabase();
  const { data: authData } = (await supabase?.auth.getUser()) ?? {
    data: { user: null },
  };
  if (!authData.user) {
    return NextResponse.json(
      { error: "Please sign in with Google or Email before uploading media." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      files?: Array<{ ext?: string; contentType?: string }>;
    };
    const requested = Array.isArray(body.files) ? body.files.slice(0, 6) : [];
    if (requested.length === 0) {
      return NextResponse.json(
        { error: "No upload items specified." },
        { status: 400 }
      );
    }

    await ensureReviewBucket();
    const admin = createAdminSupabase()!;
    const stamp = Date.now();
    const userPrefix = authData.user.id.slice(0, 12);

    const uploads = await Promise.all(
      requested.map(async (item, idx) => {
        const ext = sanitizeExt(item.ext || "", "webp");
        const path = `${userPrefix}/${stamp}-${idx}-${Math.random()
          .toString(36)
          .slice(2, 7)}.${ext}`;
        const { data, error } = await admin.storage
          .from(REVIEW_BUCKET)
          .createSignedUploadUrl(path);
        if (error || !data?.signedUrl) {
          throw new Error(error?.message || "Could not create signed upload URL.");
        }
        const { data: pub } = admin.storage.from(REVIEW_BUCKET).getPublicUrl(path);
        return {
          signedUrl: data.signedUrl,
          publicUrl: pub.publicUrl,
          path,
          contentType: item.contentType || "application/octet-stream",
        };
      })
    );

    return NextResponse.json({ uploads });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not initialize media upload.",
      },
      { status: 500 }
    );
  }
}
