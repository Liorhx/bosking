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
const MAX_PROXY_UPLOAD_BYTES = 4.2 * 1024 * 1024;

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
    const incoming = await request.formData();
    const file = incoming.get("file");
    const rawType = String(incoming.get("resourceType") || "image");
    const ext = String(incoming.get("ext") || (rawType === "video" ? "mp4" : "webp"))
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json(
        { error: "No media file provided." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PROXY_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds fallback proxy limit (4 MB)." },
        { status: 413 }
      );
    }

    const admin = createAdminSupabase()!;
    const { error: bucketErr } = await admin.storage.getBucket(REVIEW_BUCKET);
    if (bucketErr) {
      await admin.storage.createBucket(REVIEW_BUCKET, {
        public: true,
        fileSizeLimit: 25 * 1024 * 1024,
      });
    }

    const path = `${authData.user.id.slice(0, 12)}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext || "webp"}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await admin.storage
      .from(REVIEW_BUCKET)
      .upload(path, buffer, {
        contentType:
          file.type || (rawType === "video" ? "video/mp4" : "image/webp"),
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message },
        { status: 502 }
      );
    }

    const { data: pub } = admin.storage.from(REVIEW_BUCKET).getPublicUrl(path);
    return NextResponse.json({
      url: pub.publicUrl,
      bytes: file.size,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected upload error. Please try again.",
      },
      { status: 500 }
    );
  }
}
