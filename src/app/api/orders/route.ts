import { NextResponse } from "next/server";
import { getCatalogProducts, getUserOrders } from "@/lib/catalog";
import { FREE_SHIPPING_THRESHOLD_INR, STANDARD_SHIPPING_FEE_INR } from "@/lib/constants";
import { createLocalOrder } from "@/lib/demo-store";
import {
  getSiteUrl,
  isCashfreeConfigured,
  isRazorpayConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import { createAdminSupabase, createServerSupabase } from "@/lib/supabase/server";
import type { Order, OrderItem, PaymentMethod, ShippingAddress } from "@/types";

interface CheckoutItemInput {
  productId: string;
  variantId: string;
  quantity: number;
  selectedScents?: string;
}

interface CheckoutPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  items: CheckoutItemInput[];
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
        { error: "Please enter a valid 10-digit mobile number for courier delivery." },
        { status: 400 }
      );
    }

    // Recompute authoritative prices from server catalog
    const catalog = await getCatalogProducts();
    const resolvedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of body.items) {
      const qty = Math.max(1, Math.min(20, Math.floor(item.quantity || 1)));
      const product = catalog.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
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

    const shippingFee =
      subtotal >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_FEE_INR;
    const total = subtotal + shippingFee;
    const orderNumber = generateOrderNumber();

    // Determine logged-in user if Supabase auth is active
    let userId: string | null = null;
    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabase();
      const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
      userId = data.user?.id ?? null;
    }

    let gatewayOrderId: string | null = null;
    let razorpayKeyId: string | null = null;
    let cashfreeSessionId: string | null = null;
    let cashfreeEnv: "sandbox" | "production" = "sandbox";

    // Optional Razorpay order creation
    if (body.paymentMethod === "razorpay" && isRazorpayConfigured()) {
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
          amount: total * 100,
          currency: "INR",
          receipt: orderNumber,
          notes: {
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
      gatewayOrderId = rzData.id;
      razorpayKeyId = keyId;
    }

    // Optional Cashfree order creation
    if (body.paymentMethod === "cashfree" && isCashfreeConfigured()) {
      cashfreeEnv =
        process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
      const baseUrl =
        cashfreeEnv === "production"
          ? "https://api.cashfree.com/pg/orders"
          : "https://sandbox.cashfree.com/pg/orders";

      const cfRes = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "x-client-id": process.env.CASHFREE_APP_ID!,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY!,
          "x-api-version": "2023-08-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_id: orderNumber,
          order_amount: total,
          order_currency: "INR",
          customer_details: {
            customer_id: userId || `guest_${phoneDigits.slice(-10)}`,
            customer_name: body.customerName.trim(),
            customer_email: body.customerEmail.trim(),
            customer_phone: phoneDigits.slice(-10),
          },
          order_meta: {
            return_url: `${getSiteUrl()}/track?order=${orderNumber}&email=${encodeURIComponent(
              body.customerEmail.trim()
            )}`,
          },
        }),
      });

      if (!cfRes.ok) {
        const errText = await cfRes.text();
        return NextResponse.json(
          { error: `Cashfree order creation failed: ${errText}` },
          { status: 502 }
        );
      }

      const cfData = (await cfRes.json()) as {
        cf_order_id?: string;
        payment_session_id?: string;
      };
      gatewayOrderId = cfData.cf_order_id || orderNumber;
      cashfreeSessionId = cfData.payment_session_id || null;
    }

    const paymentStatus =
      body.paymentMethod === "cod" ? "cod_pending" : "pending";

    // Persist in Supabase if configured with Service Role, otherwise local store
    if (isSupabaseAdminConfigured()) {
      const admin = createAdminSupabase()!;
      const { data: insertedOrder, error: orderError } = await admin
        .from("orders")
        .insert({
          order_number: orderNumber,
          user_id: userId,
          customer_email: body.customerEmail.trim().toLowerCase(),
          customer_name: body.customerName.trim(),
          customer_phone: body.customerPhone.trim(),
          shipping_address: body.shippingAddress,
          payment_method: body.paymentMethod,
          payment_status: paymentStatus,
          payment_gateway_order_id: gatewayOrderId,
          subtotal_inr: subtotal,
          shipping_inr: shippingFee,
          total_inr: total,
          tracking_status: "placed",
          estimated_delivery: "3–5 Business Days",
        })
        .select("*")
        .single();

      if (orderError || !insertedOrder) {
        return NextResponse.json(
          { error: orderError?.message || "Failed to save order." },
          { status: 500 }
        );
      }

      await admin.from("order_items").insert(
        resolvedItems.map((item) => ({
          order_id: insertedOrder.id,
          product_id: item.product_id.startsWith("prod-") ? null : item.product_id,
          variant_id: item.variant_id.startsWith("var-") ? null : item.variant_id,
          product_name: item.product_name,
          size_ml: item.size_ml,
          quantity: item.quantity,
          unit_price_inr: item.unit_price_inr,
        }))
      );

      await admin.from("order_tracking_events").insert({
        order_id: insertedOrder.id,
        status: "placed",
        title: "Order Placed",
        description:
          body.paymentMethod === "cod"
            ? `Cash on Delivery order ${orderNumber} received.`
            : `Order ${orderNumber} created. Awaiting online payment confirmation.`,
        location: "Boskin Storefront",
      });

      return NextResponse.json({
        order: insertedOrder,
        orderNumber,
        totalInr: total,
        gateway: {
          mode: body.paymentMethod,
          razorpayOrderId: gatewayOrderId,
          razorpayKeyId,
          cashfreeSessionId,
          cashfreeEnv,
        },
      });
    }

    // Local preview store fallback
    const localOrder: Order = {
      id: `ord-${Date.now()}`,
      order_number: orderNumber,
      user_id: userId || "local-user",
      customer_email: body.customerEmail.trim().toLowerCase(),
      customer_name: body.customerName.trim(),
      customer_phone: body.customerPhone.trim(),
      shipping_address: body.shippingAddress,
      payment_method: body.paymentMethod,
      payment_status: paymentStatus,
      payment_gateway_order_id: gatewayOrderId,
      subtotal_inr: subtotal,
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
          title: "Order Placed",
          description:
            body.paymentMethod === "cod"
              ? `Cash on Delivery order ${orderNumber} received.`
              : `Order ${orderNumber} created (${body.paymentMethod.toUpperCase()}).`,
          location: "Boskin Storefront",
          created_at: new Date().toISOString(),
        },
      ],
    };

    createLocalOrder(localOrder);

    return NextResponse.json({
      order: localOrder,
      orderNumber,
      totalInr: total,
      gateway: {
        mode: body.paymentMethod,
        razorpayOrderId: gatewayOrderId,
        razorpayKeyId,
        cashfreeSessionId,
        cashfreeEnv,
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
