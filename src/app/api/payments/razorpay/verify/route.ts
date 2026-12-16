import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isRazorpayConfigured, isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderNumber: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    };

    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Razorpay keys are not configured." },
        { status: 400 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== body.razorpay_signature) {
      return NextResponse.json(
        { error: "Invalid Razorpay payment signature." },
        { status: 400 }
      );
    }

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminSupabase()!;
      const { data: order } = await admin
        .from("orders")
        .update({
          payment_status: "paid",
          payment_gateway_payment_id: body.razorpay_payment_id,
          tracking_status: "confirmed",
          updated_at: new Date().toISOString(),
        })
        .eq("order_number", body.orderNumber)
        .select("id")
        .maybeSingle();

      if (order) {
        await admin.from("order_tracking_events").insert({
          order_id: order.id,
          status: "confirmed",
          title: "Payment Confirmed",
          description: `Verified via Razorpay (${body.razorpay_payment_id}).`,
          location: "Payment Gateway",
        });
      }
    }

    return NextResponse.json({ verified: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification error." },
      { status: 500 }
    );
  }
}
