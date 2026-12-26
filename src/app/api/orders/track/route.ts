import { NextResponse } from "next/server";
import { getOrderPaymentSplit } from "@/lib/constants";
import { lookupOrderForTracking, lookupOrdersByContact } from "@/lib/catalog";
import type { Order } from "@/types";

function toSafeOrder(order: Order) {
  const split = getOrderPaymentSplit(order);
  return {
    order_number: order.order_number,
    customer_name: order.customer_name,
    city: order.shipping_address?.city,
    state: order.shipping_address?.state,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    advance_paid_inr: split.paidOnlineInr,
    cod_balance_inr: split.codBalanceInr,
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
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber");
  const email = searchParams.get("email") || undefined;
  const contact = searchParams.get("contact");

  if (contact?.trim()) {
    const orders = await lookupOrdersByContact(contact);
    if (orders.length === 0) {
      return NextResponse.json(
        { error: "No orders found for that phone number or email." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      orders: orders.map(toSafeOrder),
      order: toSafeOrder(orders[0]),
    });
  }

  if (!orderNumber?.trim()) {
    return NextResponse.json(
      { error: "Enter an order number or phone/email to track." },
      { status: 400 }
    );
  }

  const order = await lookupOrderForTracking(orderNumber, email);
  if (!order) {
    return NextResponse.json(
      {
        error: "No matching order found. Check your Order Number and Email.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ order: toSafeOrder(order) });
}
