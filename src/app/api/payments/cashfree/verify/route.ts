import { NextResponse } from "next/server";
import { isCashfreeConfigured, isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { orderNumber } = (await request.json()) as { orderNumber: string };

    if (!isCashfreeConfigured()) {
      return NextResponse.json(
        { error: "Cashfree keys are not configured." },
        { status: 400 }
      );
    }

    const env =
      process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
    const url =
      env === "production"
        ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderNumber)}`
        : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderNumber)}`;

    const res = await fetch(url, {
      headers: {
        "x-client-id": process.env.CASHFREE_APP_ID!,
        "x-client-secret": process.env.CASHFREE_SECRET_KEY!,
        "x-api-version": "2023-08-01",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Unable to verify Cashfree order status." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { order_status?: string };
    const isPaid = data.order_status === "PAID";

    if (isPaid && isSupabaseAdminConfigured()) {
      const admin = createAdminSupabase()!;
      const { data: order } = await admin
        .from("orders")
        .update({
          payment_status: "paid",
          tracking_status: "confirmed",
          updated_at: new Date().toISOString(),
        })
        .eq("order_number", orderNumber)
        .select("id")
        .maybeSingle();

      if (order) {
        await admin.from("order_tracking_events").insert({
          order_id: order.id,
          status: "confirmed",
          title: "Payment Confirmed",
          description: "Verified via Cashfree checkout.",
          location: "Payment Gateway",
        });
      }
    }

    return NextResponse.json({ verified: isPaid, status: data.order_status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cashfree verification error." },
      { status: 500 }
    );
  }
}
