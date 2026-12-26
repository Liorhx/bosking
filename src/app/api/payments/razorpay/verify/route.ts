import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { PARTIAL_COD_ADVANCE_INR, formatINR } from "@/lib/constants";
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

    if (
      !body.orderNumber?.trim() ||
      !body.razorpay_order_id?.trim() ||
      !body.razorpay_payment_id?.trim() ||
      !body.razorpay_signature?.trim()
    ) {
      return NextResponse.json(
        { error: "Missing Razorpay verification fields." },
        { status: 400 }
      );
    }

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

      const { data: existingOrder, error: findError } = await admin
        .from("orders")
        .select("id, payment_status, payment_method, total_inr")
        .eq("order_number", body.orderNumber.trim())
        .eq("payment_gateway_order_id", body.razorpay_order_id.trim())
        .maybeSingle();

      if (findError) {
        return NextResponse.json(
          { error: findError.message },
          { status: 500 }
        );
      }

      if (!existingOrder) {
        return NextResponse.json(
          { error: "Matching order not found for this Razorpay transaction." },
          { status: 404 }
        );
      }

      // Idempotent guard if verification webhook/callback fires twice
      if (existingOrder.payment_status === "paid") {
        return NextResponse.json({ verified: true, alreadyPaid: true });
      }

      const nowIso = new Date().toISOString();
      const isPartialCod = existingOrder.payment_method === "partial_cod";
      const advancePaid = isPartialCod
        ? Math.min(PARTIAL_COD_ADVANCE_INR, existingOrder.total_inr)
        : existingOrder.total_inr;
      const codBalance = Math.max(0, existingOrder.total_inr - advancePaid);

      const baseUpdate = {
        payment_status: "paid",
        payment_gateway_payment_id: body.razorpay_payment_id.trim(),
        tracking_status: "confirmed",
        updated_at: nowIso,
      };

      let { error: updateOrderError } = await admin
        .from("orders")
        .update({
          ...baseUpdate,
          advance_paid_inr: advancePaid,
          cod_balance_inr: codBalance,
        })
        .eq("id", existingOrder.id);

      if (
        updateOrderError &&
        (updateOrderError.code === "PGRST204" ||
          updateOrderError.code === "42703" ||
          updateOrderError.message.includes("advance_paid_inr") ||
          updateOrderError.message.includes("cod_balance_inr"))
      ) {
        const retry = await admin
          .from("orders")
          .update(baseUpdate)
          .eq("id", existingOrder.id);
        updateOrderError = retry.error;
      }

      if (updateOrderError) {
        return NextResponse.json(
          { error: updateOrderError.message },
          { status: 500 }
        );
      }

      await admin.from("order_tracking_events").insert({
        order_id: existingOrder.id,
        status: "confirmed",
        title: isPartialCod
          ? `Partial COD Confirmed (${formatINR(advancePaid)} Token Paid)`
          : "Payment Confirmed",
        description: isPartialCod
          ? `Advance token ${formatINR(advancePaid)} verified (${body.razorpay_payment_id.trim()}). Balance ${formatINR(codBalance)} payable on delivery.`
          : `Payment verified (${body.razorpay_payment_id.trim()}).`,
        location: "Razorpay",
      });

      await admin
        .from("payment_transactions")
        .update({
          razorpay_payment_id: body.razorpay_payment_id.trim(),
          razorpay_signature: body.razorpay_signature.trim(),
          status: "paid",
          verified_at: nowIso,
        })
        .eq("order_id", existingOrder.id)
        .eq("razorpay_order_id", body.razorpay_order_id.trim());

      // Decrement stock for any linked product variants
      const { data: orderItems } = await admin
        .from("order_items")
        .select("variant_id, quantity")
        .eq("order_id", existingOrder.id);

      for (const item of orderItems || []) {
        if (!item.variant_id) continue;
        const { data: variant } = await admin
          .from("product_variants")
          .select("stock")
          .eq("id", item.variant_id)
          .maybeSingle();

        if (variant && typeof variant.stock === "number") {
          await admin
            .from("product_variants")
            .update({ stock: Math.max(0, variant.stock - item.quantity) })
            .eq("id", item.variant_id);
        }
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
