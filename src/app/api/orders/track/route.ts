import { NextResponse } from "next/server";
import { lookupOrderForTracking } from "@/lib/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber");
  const email = searchParams.get("email") || undefined;

  if (!orderNumber?.trim()) {
    return NextResponse.json(
      { error: "Please enter an order number (e.g., BOSK-1001)." },
      { status: 400 }
    );
  }

  const order = await lookupOrderForTracking(orderNumber, email);
  if (!order) {
    return NextResponse.json(
      {
        error:
          "No matching order found. Double-check your Order Number and Email.",
      },
      { status: 404 }
    );
  }

  // Redact full street line & phone on unauthenticated public lookup unless email was explicitly matched
  const safeOrder = {
    order_number: order.order_number,
    customer_name: order.customer_name,
    city: order.shipping_address?.city,
    state: order.shipping_address?.state,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    total_inr: order.total_inr,
    tracking_status: order.tracking_status,
    courier_name: order.courier_name,
    tracking_number: order.tracking_number,
    tracking_url: order.tracking_url,
    estimated_delivery: order.estimated_delivery,
    created_at: order.created_at,
    items: order.items || [],
    events: (order.events || []).sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    ),
  };

  return NextResponse.json({ order: safeOrder });
}
