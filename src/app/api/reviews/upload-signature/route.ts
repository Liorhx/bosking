import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { isCloudinaryConfigured } from "@/lib/env";

export async function POST(request: Request) {
  const user = await getCurrentUserSummary();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with Google or Email before uploading review media." },
      { status: 401 }
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary keys are missing. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to environment variables.",
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    resourceType?: "image" | "video";
  };
  const resourceType = body.resourceType === "video" ? "video" : "image";

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "boskin-reviews";

  // Parameters sorted alphabetically per Cloudinary signing specification
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(`${paramsToSign}${apiSecret}`)
    .digest("hex");

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType,
  });
}
