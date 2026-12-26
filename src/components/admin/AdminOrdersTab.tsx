"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { formatINR, getOrderPaymentSplit, TRACKING_STEPS } from "@/lib/constants";
import type { Order, TrackingStatus } from "@/types";

type OrderFilter =
  | "all"
  | "paid"
  | "to_ship"
  | "unpaid"
  | "shipped"
  | "delivered"
  | "cancelled";

interface AdminOrdersTabProps {
  orders: Order[];
  loading: boolean;
  onOrderUpdated: (updated: Order) => void;
  onOrderDeleted: (orderId: string) => void;
}

const FILTER_OPTIONS: { id: OrderFilter; label: string }[] = [
  { id: "all", label: "All Orders" },
  { id: "paid", label: "Paid" },
  { id: "to_ship", label: "To Ship" },
  { id: "unpaid", label: "Pending / Failed" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

const PAYMENT_BADGES: Record<string, string> = {
  paid: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  pending: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  failed: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

const TRACKING_BADGES: Record<string, string> = {
  placed: "border-zinc-500/40 bg-zinc-500/15 text-zinc-200",
  confirmed: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  packed: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  shipped: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  out_for_delivery: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  delivered: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  cancelled: "border-rose-500/40 bg-rose-500/15 text-rose-300",
};

function matchesFilter(order: Order, filter: OrderFilter): boolean {
  switch (filter) {
    case "paid":
      return order.payment_status === "paid";
    case "to_ship":
      return (
        order.payment_status === "paid" &&
        (order.tracking_status === "placed" ||
          order.tracking_status === "confirmed" ||
          order.tracking_status === "packed")
      );
    case "unpaid":
      return order.payment_status !== "paid";
    case "shipped":
      return (
        order.tracking_status === "shipped" ||
        order.tracking_status === "out_for_delivery"
      );
    case "delivered":
      return order.tracking_status === "delivered";
    case "cancelled":
      return order.tracking_status === "cancelled";
    default:
      return true;
  }
}

export function AdminOrdersTab({
  orders,
  loading,
  onOrderUpdated,
  onOrderDeleted,
}: AdminOrdersTabProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>("placed");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (!matchesFilter(order, filter)) return false;
      if (!q) return true;
      return (
        order.order_number.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.customer_email.toLowerCase().includes(q) ||
        order.customer_phone.toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  const openEditor = (order: Order) => {
    setSelectedOrder(order);
    setTrackingStatus(order.tracking_status);
    setCourierName(order.courier_name ?? "");
    setTrackingNumber(order.tracking_number ?? "");
    setTrackingUrl(order.tracking_url ?? "");
    setEstimatedDelivery(order.estimated_delivery ?? "");
    setEventDescription("");
    setFeedback(null);
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          tracking_status: trackingStatus,
          courier_name: courierName.trim() || undefined,
          tracking_number: trackingNumber.trim() || undefined,
          tracking_url: trackingUrl.trim() || undefined,
          estimated_delivery: estimatedDelivery.trim() || undefined,
          eventDescription: eventDescription.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to update order tracking.",
        });
        return;
      }
      onOrderUpdated(data.order as Order);
      setSelectedOrder(null);
      setFeedback({
        type: "success",
        text: `Updated ${data.order.order_number} to ${data.order.tracking_status.replaceAll("_", " ")}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving order tracking.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    if (
      !window.confirm(
        `Delete order ${order.order_number} (${order.customer_name})? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(order.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Could not delete order.",
        });
        return;
      }
      onOrderDeleted(order.id);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
      setFeedback({
        type: "success",
        text: `Order ${order.order_number} deleted.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while deleting order.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer name, email, or phone..."
            className="w-full rounded-xl border border-white/10 bg-zinc-900/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#d4af37] text-black"
                    : "border border-white/10 bg-zinc-900/80 text-zinc-300 hover:border-white/25"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {selectedOrder && (
        <form
          onSubmit={handleSaveTracking}
          className="rounded-2xl border border-[#d4af37]/40 bg-zinc-950/95 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#d4af37]">
                Update Fulfillment
              </p>
              <h3 className="text-lg font-semibold text-white">
                {selectedOrder.order_number} · {selectedOrder.customer_name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1 text-xs text-zinc-400">
              <span>Tracking Status</span>
              <select
                value={trackingStatus}
                onChange={(e) =>
                  setTrackingStatus(e.target.value as TrackingStatus)
                }
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              >
                {TRACKING_STEPS.map((step) => (
                  <option key={step.key} value={step.key}>
                    {step.label}
                  </option>
                ))}
                <option value="cancelled">Cancelled</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs text-zinc-400">
              <span>Courier Partner</span>
              <input
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="Delhivery, Bluedart, Xpressbees"
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </label>

            <label className="block space-y-1 text-xs text-zinc-400">
              <span>AWB / Tracking Number</span>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. DEL123456789"
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </label>

            <label className="block space-y-1 text-xs text-zinc-400">
              <span>Tracking Link (Optional)</span>
              <input
                type="url"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </label>

            <label className="block space-y-1 text-xs text-zinc-400">
              <span>Estimated Delivery</span>
              <input
                type="text"
                value={estimatedDelivery}
                onChange={(e) => setEstimatedDelivery(e.target.value)}
                placeholder="e.g. 29 Dec 2026"
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </label>

            <label className="block space-y-1 text-xs text-zinc-400">
              <span>Timeline Note</span>
              <input
                type="text"
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="Dispatched from Noida hub"
                className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-5 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#e5c158] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Saving..." : "Save Tracking"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
          Loading orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
          No orders match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const addr = order.shipping_address;
            const split = getOrderPaymentSplit(order);
            const paymentClass =
              PAYMENT_BADGES[order.payment_status] ||
              "border-zinc-600/40 bg-zinc-800 text-zinc-200";
            const trackingClass =
              TRACKING_BADGES[order.tracking_status] ||
              "border-zinc-600/40 bg-zinc-800 text-zinc-200";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 transition hover:border-white/20"
              >
                <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#d4af37]">
                        {order.order_number}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${paymentClass}`}
                      >
                        {split.isPartialCod
                          ? order.payment_status === "paid"
                            ? `Partial COD · ${formatINR(split.paidOnlineInr)} Paid`
                            : "Partial COD · Token Pending"
                          : `Payment: ${order.payment_status}`}
                      </span>
                      {split.isPartialCod && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                          Collect {formatINR(split.codBalanceInr)} COD
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${trackingClass}`}
                      >
                        {order.tracking_status.replaceAll("_", " ")}
                      </span>
                      {order.coupon_code && (
                        <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f4d87c]">
                          Coupon: {order.coupon_code}
                          {order.discount_inr
                            ? ` (-${formatINR(order.discount_inr)})`
                            : ""}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {order.payment_gateway_payment_id
                        ? ` · Razorpay ID: ${order.payment_gateway_payment_id}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-left lg:text-right">
                      <p className="text-lg font-bold text-white">
                        {formatINR(order.total_inr)}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Subtotal {formatINR(order.subtotal_inr)} + Ship{" "}
                        {formatINR(order.shipping_inr)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditor(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#d4af37] hover:text-black"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Update Tracking
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === order.id}
                      onClick={() => handleDeleteOrder(order)}
                      title="Delete order"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === order.id ? "..." : "Delete"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-zinc-400">
                      Customer
                    </p>
                    <p className="text-sm font-medium text-white">
                      {order.customer_name}
                    </p>
                    <p className="flex items-center gap-1.5 text-zinc-300">
                      <Mail className="h-3.5 w-3.5 text-zinc-500" />
                      {order.customer_email}
                    </p>
                    <p className="flex items-center gap-1.5 text-zinc-300">
                      <Phone className="h-3.5 w-3.5 text-zinc-500" />
                      {order.customer_phone}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-zinc-400">
                      Shipping Address
                    </p>
                    <div className="flex items-start gap-1.5 text-zinc-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <div>
                        <p>{addr?.line1}</p>
                        {addr?.line2 && <p>{addr.line2}</p>}
                        <p>
                          {addr?.city}, {addr?.state} {addr?.postalCode}
                        </p>
                        <p className="text-zinc-500">{addr?.country || "India"}</p>
                      </div>
                    </div>
                    {(order.courier_name || order.tracking_number) && (
                      <div className="pt-1 text-zinc-300">
                        <span className="text-zinc-500">Courier: </span>
                        {order.courier_name || "TBD"}{" "}
                        {order.tracking_number
                          ? `(${order.tracking_number})`
                          : ""}
                        {order.tracking_url && (
                          <a
                            href={order.tracking_url}
                            target="_blank"
                            rel="noreferrer"
                            className="ml-2 inline-flex items-center gap-1 text-[#d4af37] hover:underline"
                          >
                            Track <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-zinc-400">
                      Ordered Items ({order.items?.length ?? 0})
                    </p>
                    {order.items && order.items.length > 0 ? (
                      <ul className="space-y-1.5">
                        {order.items.map((item, idx) => (
                          <li
                            key={item.id ?? `${order.id}-item-${idx}`}
                            className="flex items-center justify-between rounded-lg border border-white/5 bg-black/30 px-2.5 py-1.5 text-zinc-200"
                          >
                            <span className="flex items-center gap-1.5">
                              <Package className="h-3.5 w-3.5 text-[#d4af37]" />
                              {item.product_name} ({item.size_ml}ml) ×{" "}
                              {item.quantity}
                            </span>
                            <span className="font-medium text-white">
                              {formatINR(item.unit_price_inr * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-zinc-500">No item breakdown saved.</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
