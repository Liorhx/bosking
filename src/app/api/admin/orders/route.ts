import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import {
  deleteLocalOrder,
  getLocalOrders,
  updateLocalOrderTracking,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { TrackingStatus } from "@/types";

async function ensureAdmin(): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return false;
  }
  const user = await getCurrentUserSummary();
  return user?.role === "admin";
}

export async function GET() {
  const allowed = await ensureAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ orders: getLocalOrders() });
  }

  const admin = createAdminSupabase()!;
  const { data, error } = await admin
    .from("orders")
    .select("*, items:order_items(*), events:order_tracking_events(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data || [] });
}

export async function PATCH(request: Request) {
  const allowed = await ensureAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      orderId: string;
      tracking_status: TrackingStatus;
      courier_name?: string;
      tracking_number?: string;
      tracking_url?: string;
      estimated_delivery?: string;
      eventTitle?: string;
      eventDescription?: string;
      eventLocation?: string;
    };

    if (!body.orderId || !body.tracking_status) {
      return NextResponse.json(
        { error: "orderId and tracking_status are required." },
        { status: 400 }
      );
    }

    const eventTitle =
      body.eventTitle?.trim() ||
      `Status Updated: ${body.tracking_status.replaceAll("_", " ").toUpperCase()}`;
    const eventDescription =
      body.eventDescription?.trim() ||
      (body.tracking_number
        ? `Updated with courier ${body.courier_name || "partner"} (Tracking: ${body.tracking_number}).`
        : "Order progress updated by Boskin fulfillment team.");

    if (!isSupabaseAdminConfigured()) {
      const updated = updateLocalOrderTracking({
        orderId: body.orderId,
        tracking_status: body.tracking_status,
        courier_name: body.courier_name,
        tracking_number: body.tracking_number,
        tracking_url: body.tracking_url,
        estimated_delivery: body.estimated_delivery,
        eventTitle,
        eventDescription,
        eventLocation: body.eventLocation,
      });

      if (!updated) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      return NextResponse.json({ order: updated });
    }

    const admin = createAdminSupabase()!;
    const { data: updated, error } = await admin
      .from("orders")
      .update({
        tracking_status: body.tracking_status,
        courier_name: body.courier_name || null,
        tracking_number: body.tracking_number || null,
        tracking_url: body.tracking_url || null,
        estimated_delivery: body.estimated_delivery || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.orderId)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Failed to update order." },
        { status: 500 }
      );
    }

    await admin.from("order_tracking_events").insert({
      order_id: body.orderId,
      status: body.tracking_status,
      title: eventTitle,
      description: eventDescription,
      location: body.eventLocation || "Boskin Fulfillment",
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const allowed = await ensureAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { orderId?: string };
    if (!body.orderId) {
      return NextResponse.json(
        { error: "orderId is required." },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      const deleted = deleteLocalOrder(body.orderId);
      return deleted
        ? NextResponse.json({ deleted: true })
        : NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const admin = createAdminSupabase()!;
    const { error } = await admin
      .from("orders")
      .delete()
      .eq("id", body.orderId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}
