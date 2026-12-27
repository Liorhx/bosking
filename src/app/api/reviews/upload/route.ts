import crypto from "node:crypto";
import dns from "node:dns";
import { NextResponse } from "next/server";
import { isCloudinaryConfigured, isSupabaseConfigured } from "@/lib/env";
import { optimizeCloudinaryDeliveryUrl } from "@/lib/media-compressor";
import { createServerSupabase } from "@/lib/supabase/server";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // ignore in non-Node runtimes
}

const MAX_PROXY_UPLOAD_BYTES = 4.2 * 1024 * 1024;

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 401 }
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

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary keys are missing. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
      },
      { status: 503 }
    );
  }

  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    const rawType = String(incoming.get("resourceType") || "image");
    const resourceType = rawType === "video" ? "video" : "image";

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json(
        { error: "No media file provided." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PROXY_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds direct server proxy limit (4 MB)." },
        { status: 413 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "boskin-reviews";
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash("sha1")
      .update(`${paramsToSign}${apiSecret}`)
      .digest("hex");

    const outgoing = new FormData();
    const filename =
      file instanceof File && file.name
        ? file.name
        : resourceType === "video"
          ? "review-video.mp4"
          : "review-photo.webp";
    outgoing.append("file", file, filename);
    outgoing.append("api_key", apiKey);
    outgoing.append("timestamp", String(timestamp));
    outgoing.append("folder", folder);
    outgoing.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: "POST",
        body: outgoing,
        signal: AbortSignal.timeout(25000),
      }
    );

    const json = (await res.json()) as {
      secure_url?: string;
      width?: number;
      height?: number;
      bytes?: number;
      error?: { message?: string };
    };

    if (!res.ok || !json.secure_url) {
      return NextResponse.json(
        { error: json.error?.message || "Cloudinary upload failed." },
        { status: 502 }
      );
    }

    const optimized = optimizeCloudinaryDeliveryUrl(
      json.secure_url,
      resourceType
    );

    return NextResponse.json({
      url: optimized.url,
      posterUrl: optimized.posterUrl ?? null,
      width: json.width,
      height: json.height,
      bytes: json.bytes ?? file.size,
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
