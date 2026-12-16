import { NextResponse } from "next/server";
import {
  getSiteUrl,
  isCashfreeConfigured,
  isRazorpayConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    siteUrl: getSiteUrl(),
    mode: isSupabaseConfigured() ? "supabase" : "preview",
    checks: {
      supabasePublic: isSupabaseConfigured(),
      supabaseAdmin: isSupabaseAdminConfigured(),
      razorpay: isRazorpayConfigured(),
      cashfree: isCashfreeConfigured(),
    },
  });
}
