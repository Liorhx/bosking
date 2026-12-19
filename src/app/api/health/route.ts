import { NextResponse } from "next/server";
import {
  getSiteUrl,
  isRazorpayConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function GET() {
  let ordersTableReady = false;
  let ordersTableError: string | null = null;

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminSupabase();
    if (admin) {
      const { error } = await admin.from("orders").select("id").limit(1);
      if (!error) {
        ordersTableReady = true;
      } else {
        ordersTableError = error.message;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    siteUrl: getSiteUrl(),
    mode: isSupabaseConfigured() ? "supabase" : "preview",
    checks: {
      supabasePublic: isSupabaseConfigured(),
      supabaseAdmin: isSupabaseAdminConfigured(),
      ordersTableReady,
      ordersTableError,
      razorpay: isRazorpayConfigured(),
    },
  });
}
