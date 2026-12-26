import { NextResponse } from "next/server";
import { getCatalogProducts, getUserOrders } from "@/lib/catalog";
import {
  PARTIAL_COD_ADVANCE_INR,
  STANDARD_SHIPPING_FEE_INR,
} from "@/lib/constants";
import { createLocalOrder, getLocalProducts } from "@/lib/demo-store";
import {
  calculateCouponDiscount,
  findActiveCouponByCode,
  incrementCouponUsage,
} from "@/lib/coupons";
import { syncUserProfile, updateProfileContact } from "@/lib/profile-sync";
import {
  isRazorpayConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import { createAdminSupabase, createServerSupabase } from "@/lib/supabase/server";
import type { Order, OrderItem, PaymentMethod, ShippingAddress } from "@/types";

interface CheckoutItemInput {
  productId: string;
  variantId: string;
  slug?: string;
  quantity: number;
  selectedScents?: string;
}

const FALLBACK_SLUG_MAP: Record<string, string> = {
  "prod-boskin-sniper": "boskin-sniper",
  "prod-boskin-phantom": "boskin-phantom",
  "prod-boskin-venom": "boskin-venom",
  "prod-boskin-royal": "boskin-royal",
  "prod-boskin-trio": "boskin-trio-collection",
};

interface CheckoutPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  items: CheckoutItemInput[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toNullableUuid(value: string): string | null {
  return UUID_REGEX.test(value) ? value : null;
}

function generateOrderNumber(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  const suffix = Date.now().toString().slice(-3);
  return `BSKN-${random}${suffix}`;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ orders: [] });
  }

  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ orders: [] });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getUserOrders(user.id, user.email);
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutPayload;

    if (
      !body.customerName?.trim() ||
      !body.customerEmail?.trim() ||
      !body.customerPhone?.trim() ||
      !body.shippingAddress?.line1?.trim() ||
      !body.shippingAddress?.city?.trim() ||
      !body.shippingAddress?.state?.trim() ||
      !body.shippingAddress?.postalCode?.trim() ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json(
        { error: "Please fill in all required shipping, phone, and cart details." },
        { status: 400 }
      );
    }

    const phoneDigits = body.customerPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay keys are not configured. Add NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.",
        },
        { status: 400 }
      );
    }

    // Verify Supabase tables exist BEFORE calling Razorpay
    const admin = isSupabaseAdminConfigured() ? createAdminSupabase() : null;
    if (admin) {
      const { error: schemaError } = await admin
        .from("orders")
        .select("id")
        .limit(1);

      if (schemaError) {
        return NextResponse.json(
          {
            error:
              schemaError.message.includes("schema cache") ||
              schemaError.code === "PGRST205" ||
              schemaError.code === "42P01"
                ? "Database tables are not set up yet. Run supabase/schema.sql in Supabase Dashboard → SQL Editor and retry."
                : schemaError.message,
          },
          { status: 503 }
        );
      }
    }

    // Recompute authoritative prices from server catalog
    const catalog = await getCatalogProducts();
    const localCatalog = getLocalProducts();
    const resolvedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of body.items) {
      const qty = Math.max(1, Math.min(20, Math.floor(item.quantity || 1)));
      const fallbackSlug =
        item.slug?.trim() || FALLBACK_SLUG_MAP[item.productId] || "";

      const product =
        catalog.find((p) => p.id === item.productId) ||
        (fallbackSlug
          ? catalog.find((p) => p.slug === fallbackSlug) ||
            localCatalog.find((p) => p.slug === fallbackSlug)
          : undefined);

      const selectedSizePrefix = (item.selectedScents || "")
        .split(" (")[0]
        ?.trim();
      const variant =
        product?.variants.find((v) => v.id === item.variantId) ||
        product?.variants.find((v) => v.size_ml === item.selectedScents) ||
        (selectedSizePrefix
          ? product?.variants.find((v) => v.size_ml === selectedSizePrefix)
          : undefined) ||
        product?.variants[0];

      if (!product || !variant) {
        return NextResponse.json(
          { error: "One or more items in your bag are no longer available." },
          { status: 400 }
        );
      }
      const customSize =
        product.slug === "boskin-trio-collection" && item.selectedScents?.trim()
          ? item.selectedScents.trim().slice(0, 120)
          : variant.size_ml;

      subtotal += variant.price_inr * qty;
      resolvedItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        size_ml: customSize,
        quantity: qty,
        unit_price_inr: variant.price_inr,
      });
    }

    let discountInr = 0;
    let appliedCouponCode: string | null = null;
    if (body.couponCode?.trim()) {
      const coupon = await findActiveCouponByCode(body.couponCode);
      if (!coupon) {
        return NextResponse.json(
          { error: "Invalid or expired coupon code." },
          { status: 400 }
        );
      }
      const check = calculateCouponDiscount(coupon, subtotal);
      if (!check.valid) {
        return NextResponse.json(
          { error: check.reason || "Coupon is not valid for this order." },
          { status: 400 }
        );
      }
      discountInr = check.discountInr;
      appliedCouponCode = coupon.code;
    }

    const paymentMethod: PaymentMethod =
      body.paymentMethod === "partial_cod" ? "partial_cod" : "razorpay";
    const shippingFee = STANDARD_SHIPPING_FEE_INR;
    const total = Math.max(1, subtotal - discountInr) + shippingFee;
    const payableNowInr =
      paymentMethod === "partial_cod"
        ? Math.min(PARTIAL_COD_ADVANCE_INR, total)
        : total;
    const codBalanceInr = Math.max(0, total - payableNowInr);
    const orderNumber = generateOrderNumber();

    // Determine logged-in user if Supabase auth is active
    let userId: string | null = null;
    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabase();
      const { data } = (await supabase?.auth.getUser()) ?? {
        data: { user: null },
      };
      if (data.user) {
        userId = data.user.id;
        await syncUserProfile(data.user);
      }
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: payableNowInr * 100,
        currency: "INR",
        receipt: orderNumber,
        notes: {
          order_number: orderNumber,
          payment_method: paymentMethod,
          advance_inr: payableNowInr,
          cod_balance_inr: codBalanceInr,
          customer_email: body.customerEmail.trim(),
          customer_phone: body.customerPhone.trim(),
        },
      }),
    });

    if (!rzRes.ok) {
      const errText = await rzRes.text();
      return NextResponse.json(
        { error: `Razorpay order creation failed: ${errText}` },
        { status: 502 }
      );
    }

    const rzData = (await rzRes.json()) as { id: string };
    const gatewayOrderId = rzData.id;
    const razorpayKeyId = keyId;

    const paymentStatus = "pending";

    // Persist in Supabase if configured with Service Role
    if (admin) {
      const baseOrderPayload: Record<string, unknown> = {
        order_number: orderNumber,
        user_id: userId,
        customer_email: body.customerEmail.trim().toLowerCase(),
        customer_name: body.customerName.trim(),
        customer_phone: body.customerPhone.trim(),
        shipping_address: body.shippingAddress,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        payment_gateway_order_id: gatewayOrderId,
        subtotal_inr: subtotal,
        shipping_inr: shippingFee,
        total_inr: total,
        tracking_status: "placed",
        estimated_delivery: "3–5 Business Days",
      };

      if (discountInr > 0 && appliedCouponCode) {
        baseOrderPayload.discount_inr = discountInr;
        baseOrderPayload.coupon_code = appliedCouponCode;
      }

      const extendedOrderPayload: Record<string, unknown> = {
        ...baseOrderPayload,
        advance_paid_inr: 0,
        cod_balance_inr: codBalanceInr,
      };

      let { data: insertedOrder, error: orderError } = await admin
        .from("orders")
        .insert(extendedOrderPayload)
        .select("*")
        .single();

      // Graceful fallback if advance_paid_inr / cod_balance_inr columns haven't been migrated yet
      if (
        orderError &&
        (orderError.code === "PGRST204" ||
          orderError.code === "42703" ||
          orderError.message.includes("advance_paid_inr") ||
          orderError.message.includes("cod_balance_inr"))
      ) {
        const retry = await admin
          .from("orders")
          .insert(baseOrderPayload)
          .select("*")
          .single();
        insertedOrder = retry.data;
        orderError = retry.error;
      }

      if (orderError || !insertedOrder) {
        const msg = orderError?.message || "Failed to save order.";
        const isCheckConstraint =
          msg.includes("orders_payment_method_check") ||
          orderError?.code === "23514";
        return NextResponse.json(
          {
            error: isCheckConstraint
              ? "Partial COD requires updating public.orders in Supabase. Run the updated supabase/schema.sql in Supabase Dashboard -> SQL Editor."
              : msg,
          },
          { status: isCheckConstraint ? 503 : 500 }
        );
      }

      const { error: itemsError } = await admin.from("order_items").insert(
        resolvedItems.map((item) => ({
          order_id: insertedOrder.id,
          product_id: toNullableUuid(item.product_id),
          variant_id: toNullableUuid(item.variant_id),
          product_name: item.product_name,
          size_ml: item.size_ml,
          quantity: item.quantity,
          unit_price_inr: item.unit_price_inr,
        }))
      );

      if (itemsError) {
        await admin.from("orders").delete().eq("id", insertedOrder.id);
        return NextResponse.json(
          { error: `Failed to save order items: ${itemsError.message}` },
          { status: 500 }
        );
      }

      const { error: eventError } = await admin
        .from("order_tracking_events")
        .insert({
          order_id: insertedOrder.id,
          status: "placed",
          title: "Order Created",
          description:
            paymentMethod === "partial_cod"
              ? `Partial COD order ${orderNumber} created. Awaiting ₹${payableNowInr} advance token.`
              : `Order ${orderNumber} created. Awaiting payment.`,
          location: "Boskin Store",
        });

      if (eventError) {
        await admin.from("orders").delete().eq("id", insertedOrder.id);
        return NextResponse.json(
          { error: `Failed to record tracking event: ${eventError.message}` },
          { status: 500 }
        );
      }

      // Record initial payment transaction (non-blocking if table not yet added on older schemas)
      await admin.from("payment_transactions").insert({
        order_id: insertedOrder.id,
        order_number: orderNumber,
        gateway: "razorpay",
        razorpay_order_id: gatewayOrderId,
        amount_paise: payableNowInr * 100,
        currency: "INR",
        status: "created",
      });

      if (appliedCouponCode) {
        await incrementCouponUsage(appliedCouponCode);
      }

      // Save customer phone & shipping address to logged-in user's profile
      if (userId) {
        await updateProfileContact({
          userId,
          phone: body.customerPhone.trim(),
          fullName: body.customerName.trim(),
          defaultAddress: body.shippingAddress,
        });
      }

      return NextResponse.json({
        order: insertedOrder,
        orderNumber,
        totalInr: total,
        payableNowInr,
        codBalanceInr,
        paymentMethod,
        gateway: {
          mode: paymentMethod,
          razorpayOrderId: gatewayOrderId,
          razorpayKeyId,
        },
      });
    }

    // Local store fallback when service role is not configured
    const localOrder: Order = {
      id: `ord-${Date.now()}`,
      order_number: orderNumber,
      user_id: userId || "local-user",
      customer_email: body.customerEmail.trim().toLowerCase(),
      customer_name: body.customerName.trim(),
      customer_phone: body.customerPhone.trim(),
      shipping_address: body.shippingAddress,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      payment_gateway_order_id: gatewayOrderId,
      advance_paid_inr: 0,
      cod_balance_inr: codBalanceInr,
      subtotal_inr: subtotal,
      discount_inr: discountInr,
      coupon_code: appliedCouponCode,
      shipping_inr: shippingFee,
      total_inr: total,
      tracking_status: "placed",
      estimated_delivery: "3–5 Business Days",
      created_at: new Date().toISOString(),
      items: resolvedItems,
      events: [
        {
          id: `evt-${Date.now()}`,
          status: "placed",
          title: "Order Created",
          description:
            paymentMethod === "partial_cod"
              ? `Partial COD order ${orderNumber} created. Awaiting ₹${payableNowInr} advance token.`
              : `Order ${orderNumber} created. Awaiting payment.`,
          location: "Boskin Store",
          created_at: new Date().toISOString(),
        },
      ],
    };

    if (appliedCouponCode) {
      await incrementCouponUsage(appliedCouponCode);
    }

    createLocalOrder(localOrder);

    return NextResponse.json({
      order: localOrder,
      orderNumber,
      totalInr: total,
      payableNowInr,
      codBalanceInr,
      paymentMethod,
      gateway: {
        mode: paymentMethod,
        razorpayOrderId: gatewayOrderId,
        razorpayKeyId,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected checkout error.",
      },
      { status: 500 }
    );
  }
}
