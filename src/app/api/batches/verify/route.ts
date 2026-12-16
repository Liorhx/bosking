import { NextResponse } from "next/server";
import { verifyProductBatch } from "@/lib/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code?.trim()) {
    return NextResponse.json(
      { error: "Please enter a Bosking batch code (e.g., BK-2026-RO01)." },
      { status: 400 }
    );
  }

  const batch = await verifyProductBatch(code);
  if (!batch) {
    return NextResponse.json(
      {
        error:
          "Batch code not found in our official registry. Please verify the code printed on your bottle box.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ batch });
}
