"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  PackageCheck,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
} from "lucide-react";
import { TRACKING_STEPS, formatINR } from "@/lib/constants";
import type { Coupon, DiscountType, Order, TrackingStatus } from "@/types";

export function AdminClient({
  isAuthorized,
  isLiveSupabase,
}: {
  isAuthorized: boolean;
  isLiveSupabase: boolean;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(isAuthorized);
  const [statusMessage, setStatusMessage] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Order update form
  const [trackingStatus, setTrackingStatus] =
    useState<TrackingStatus>("shipped");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [eventNote, setEventNote] = useState("");
  const [savingOrder, setSavingOrder] = useState(false);

  // Add perfume form
  const [prodName, setProdName] = useState("");
  const [prodSubtitle, setProdSubtitle] = useState("");
  const [prodCategory, setProdCategory] = useState("Smoked Oud & Spice");
  const [prodSize, setProdSize] = useState("50ml");
  const [prodPrice, setProdPrice] = useState("2999");
  const [prodStock, setProdStock] = useState("40");
  const [prodTopNotes, setProdTopNotes] = useState("Bergamot, Saffron");
  const [prodHeartNotes, setProdHeartNotes] = useState("Rose, Agarwood");
  const [prodBaseNotes, setProdBaseNotes] = useState("Amber, Sandalwood");
  const [savingProd, setSavingProd] = useState(false);

  // Coupons state
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponsTableMissing, setCouponsTableMissing] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("percent");
  const [discountValue, setDiscountValue] = useState("15");
  const [minOrderInr, setMinOrderInr] = useState("0");
  const [maxDiscountInr, setMaxDiscountInr] = useState("");
  const [savingCoupon, setSavingCoupon] = useState(false);

  async function loadCoupons() {
    try {
      const res = await fetch("/api/admin/coupons");
      const data = (await res.json()) as {
        coupons?: Coupon[];
        tableMissing?: boolean;
      };
      setCoupons(data.coupons || []);
      setCouponsTableMissing(Boolean(data.tableMissing));
    } catch {
      // ignore
    }
  }

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      const data = (await res.json()) as { orders?: Order[] };
      setOrders(data.orders || []);
    } catch {
      // ignore
    }
    setLoading(false);
  }

  useEffect(() => {
    if (!isAuthorized) return;
    let active = true;
    Promise.all([
      fetch("/api/admin/orders").then((r) => r.json()),
      fetch("/api/admin/coupons").then((r) => r.json()),
    ])
      .then(
        ([ordersData, couponsData]: [
          { orders?: Order[] },
          { coupons?: Coupon[]; tableMissing?: boolean },
        ]) => {
          if (!active) return;
          setOrders(ordersData.orders || []);
          setCoupons(couponsData.coupons || []);
          setCouponsTableMissing(Boolean(couponsData.tableMissing));
          setLoading(false);
        }
      )
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  function selectOrderForEdit(order: Order) {
    setSelectedOrder(order);
    setTrackingStatus(order.tracking_status);
    setCourierName(order.courier_name || "");
    setTrackingNumber(order.tracking_number || "");
    setTrackingUrl(order.tracking_url || "");
    setEstimatedDelivery(order.estimated_delivery || "");
    setEventNote("");
  }

  async function handleUpdateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    setStatusMessage("");

    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: selectedOrder.id,
        tracking_status: trackingStatus,
        courier_name: courierName,
        tracking_number: trackingNumber,
        tracking_url: trackingUrl,
        estimated_delivery: estimatedDelivery,
        eventDescription: eventNote || undefined,
      }),
    });

    setSavingOrder(false);
    if (res.ok) {
      setStatusMessage(
        `Updated ${selectedOrder.order_number} to "${trackingStatus.replaceAll("_", " ")}".`
      );
      setSelectedOrder(null);
      await loadOrders();
    } else {
      setStatusMessage("Failed to update order tracking.");
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    setSavingProd(true);
    setStatusMessage("");

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: prodName,
        subtitle: prodSubtitle,
        category: prodCategory,
        concentration: "Eau de Parfum",
        description: `Small-batch ${prodName} by Boskin.`,
        topNotes: prodTopNotes,
        heartNotes: prodHeartNotes,
        baseNotes: prodBaseNotes,
        sizeMl: prodSize,
        priceInr: Number(prodPrice),
        stock: Number(prodStock),
      }),
    });

    setSavingProd(false);
    if (res.ok) {
      setStatusMessage(`Added new fragrance "${prodName}" to storefront!`);
      setProdName("");
      setProdSubtitle("");
    } else {
      setStatusMessage("Failed to add product.");
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    setSavingCoupon(true);
    setStatusMessage("");

    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        discountType,
        discountValue: Number(discountValue),
        minOrderInr: Number(minOrderInr || 0),
        maxDiscountInr:
          discountType === "percent" && maxDiscountInr
            ? Number(maxDiscountInr)
            : null,
      }),
    });

    const data = (await res.json()) as { coupon?: Coupon; error?: string };
    setSavingCoupon(false);
    if (!res.ok || !data.coupon) {
      setStatusMessage(data.error || "Failed to create coupon.");
      return;
    }

    setStatusMessage(
      `Created coupon "${data.coupon.code}" (${
        data.coupon.discount_type === "percent"
          ? `${data.coupon.discount_value}% OFF`
          : `${formatINR(data.coupon.discount_value)} OFF`
      }).`
    );
    setCouponCode("");
    setMaxDiscountInr("");
    await loadCoupons();
  }

  async function handleToggleCoupon(coupon: Coupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id, isActive: !coupon.is_active }),
    });
    if (res.ok) {
      await loadCoupons();
    }
  }

  async function handleDeleteCoupon(coupon: Coupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id }),
    });
    if (res.ok) {
      setStatusMessage(`Deleted coupon "${coupon.code}".`);
      await loadCoupons();
    }
  }

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-[#c8a46b]" />
        <h1 className="mt-4 font-display text-3xl text-[#f5efe6]">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-[#a69984]">
          Sign in with an email listed in{" "}
          <code className="text-[#ead09a]">ADMIN_EMAILS</code> (or set{" "}
          <code className="text-[#ead09a]">role = &apos;admin&apos;</code> in
          Supabase profiles).
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-[#c8a46b] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2a241d] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            Fulfillment &amp; Catalog Control
          </p>
          <h1 className="mt-1 font-display text-4xl text-[#f5efe6]">
            Boskin Admin Dashboard
          </h1>
          {!isLiveSupabase && (
            <p className="mt-1 text-xs text-[#cbb896]">
              Running in Local Preview Mode (changes save locally until
              Supabase keys are configured).
            </p>
          )}
        </div>

        <button
          onClick={loadOrders}
          className="flex items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs text-[#ead09a] hover:border-[#c8a46b]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Orders
        </button>
      </div>

      {statusMessage && (
        <div className="mt-6 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-xs text-emerald-200">
          {statusMessage}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Orders Table + Tracking Updater */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#2a241d] bg-[#141210] p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#ead09a]">
              <PackageCheck className="h-4 w-4" />
              <h2>Recent Orders ({orders.length})</h2>
            </div>

            {loading ? (
              <p className="mt-4 text-xs text-[#a69984]">Loading orders...</p>
            ) : orders.length === 0 ? (
              <p className="mt-4 text-xs text-[#a69984]">
                No orders yet. Place a test order from Checkout to manage it
                here.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#ead09a]">
                          {order.order_number}
                        </span>
                        <span className="rounded-full bg-[#1f1a14] px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#ead09a]">
                          {order.tracking_status.replaceAll("_", " ")}
                        </span>
                        <span className="text-xs text-[#a69984]">
                          {formatINR(order.total_inr)} (
                          {order.payment_method.toUpperCase()})
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#f5efe6]">
                        {order.customer_name} · {order.customer_email} ·{" "}
                        {order.customer_phone}
                      </p>
                      {order.tracking_number && (
                        <p className="mt-1 font-mono text-[11px] text-[#a69984]">
                          {order.courier_name}: {order.tracking_number}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => selectOrderForEdit(order)}
                      className="shrink-0 rounded-full border border-[#c8a46b] px-4 py-1.5 text-xs font-medium text-[#ead09a] hover:bg-[#c8a46b] hover:text-[#0b0a09]"
                    >
                      Update Tracking
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedOrder && (
            <form
              onSubmit={handleUpdateOrder}
              className="space-y-4 rounded-2xl border border-[#c8a46b]/60 bg-[#141210] p-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[#ead09a]">
                  Update Tracking · {selectedOrder.order_number}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="text-xs text-[#a69984] hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Tracking Stage
                  </label>
                  <select
                    value={trackingStatus}
                    onChange={(e) =>
                      setTrackingStatus(e.target.value as TrackingStatus)
                    }
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                  >
                    {TRACKING_STEPS.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Courier Partner
                  </label>
                  <input
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. Delhivery Surface / Blue Dart"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Tracking / AWB Number
                  </label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. DLV984512008"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Estimated Delivery
                  </label>
                  <input
                    value={estimatedDelivery}
                    onChange={(e) => setEstimatedDelivery(e.target.value)}
                    placeholder="e.g. 2–3 Business Days"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Courier Tracking URL (Optional)
                </label>
                <input
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://www.delhivery.com/track/package/..."
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Timeline Note for Customer
                </label>
                <input
                  value={eventNote}
                  onChange={(e) => setEventNote(e.target.value)}
                  placeholder="e.g. Dispatched from Mumbai warehouse."
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                />
              </div>

              <button
                type="submit"
                disabled={savingOrder}
                className="w-full rounded-full bg-[#c8a46b] py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09] hover:bg-[#ead09a]"
              >
                {savingOrder ? "Saving Update..." : "Save & Notify Timeline"}
              </button>
            </form>
          )}
        </div>

        {/* Add New Perfume & Coupons */}
        <div className="space-y-6 lg:col-span-5">
          {/* Discount Coupons Management */}
          <div className="rounded-2xl border border-[#2a241d] bg-[#141210] p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#ead09a]">
              <Tag className="h-4 w-4" />
              <h2>Discount Coupons ({coupons.length})</h2>
            </div>

            {couponsTableMissing && (
              <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                Run the updated <code className="font-mono">supabase/schema.sql</code> in Supabase SQL Editor to enable coupons in PostgreSQL.
              </p>
            )}

            <form onSubmit={handleCreateCoupon} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Coupon Code *
                  </label>
                  <input
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BOSKIN20"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-sm uppercase text-[#f5efe6] placeholder:normal-case"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Discount Type *
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as DiscountType)
                    }
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-sm text-[#f5efe6]"
                  >
                    <option value="percent">Percentage (% Off)</option>
                    <option value="flat">Flat Amount (₹ Off)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    {discountType === "percent"
                      ? "Discount (%)*"
                      : "Discount Amount (₹)*"}
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={discountType === "percent" ? 95 : 100000}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === "percent" ? "15" : "200"}
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-sm text-[#f5efe6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Min Order (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minOrderInr}
                    onChange={(e) => setMinOrderInr(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-sm text-[#f5efe6]"
                  />
                </div>
              </div>

              {discountType === "percent" && (
                <div>
                  <label className="mb-1 block text-xs text-[#cbb896]">
                    Max Discount Cap (₹, Optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxDiscountInr}
                    onChange={(e) => setMaxDiscountInr(e.target.value)}
                    placeholder="Leave blank for no cap"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-sm text-[#f5efe6]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={savingCoupon}
                className="w-full rounded-full bg-[#c8a46b] py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
              >
                {savingCoupon ? "Creating..." : "Create Coupon"}
              </button>
            </form>

            {coupons.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-[#2a241d] pt-4">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#ead09a]">
                          {c.code}
                        </span>
                        <span className="rounded-full bg-[#1f1a14] px-2 py-0.5 text-[10px] font-semibold text-[#c8a46b]">
                          {c.discount_type === "percent"
                            ? `${c.discount_value}% OFF`
                            : `${formatINR(c.discount_value)} OFF`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#a69984]">
                        Used {c.used_count}×
                        {c.min_order_inr > 0
                          ? ` · Min ${formatINR(c.min_order_inr)}`
                          : ""}
                        {c.max_discount_inr
                          ? ` · Max ${formatINR(c.max_discount_inr)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(c)}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                          c.is_active
                            ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300"
                            : "border-[#2a241d] text-[#a69984]"
                        }`}
                      >
                        {c.is_active ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c)}
                        aria-label={`Delete ${c.code}`}
                        className="rounded-lg p-1.5 text-[#7c705f] transition hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleAddProduct}
            className="space-y-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-6"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#ead09a]">
              <PlusCircle className="h-4 w-4" />
              <h2>Add New Perfume</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#cbb896]">
                Perfume Name *
              </label>
              <input
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="e.g. Boskin Midnight Musk"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#cbb896]">
                Subtitle *
              </label>
              <input
                required
                value={prodSubtitle}
                onChange={(e) => setProdSubtitle(e.target.value)}
                placeholder="e.g. Smoked Musk & Black Amber"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Category
                </label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                >
                  <option value="Smoked Oud & Spice">Smoked Oud &amp; Spice</option>
                  <option value="Nocturnal Fresh">Nocturnal Fresh</option>
                  <option value="Dark Spice & Leather">Dark Spice &amp; Leather</option>
                  <option value="Royal Rose & Oud">Royal Rose &amp; Oud</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Bottle Size *
                </label>
                <input
                  required
                  value={prodSize}
                  onChange={(e) => setProdSize(e.target.value)}
                  placeholder="50ml"
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Price (₹ INR) *
                </label>
                <input
                  required
                  type="number"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#cbb896]">
                  Initial Stock
                </label>
                <input
                  type="number"
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2.5 text-sm text-[#f5efe6]"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                value={prodTopNotes}
                onChange={(e) => setProdTopNotes(e.target.value)}
                placeholder="Top Notes (comma separated)"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-xs text-[#f5efe6]"
              />
              <input
                value={prodHeartNotes}
                onChange={(e) => setProdHeartNotes(e.target.value)}
                placeholder="Heart Notes (comma separated)"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-xs text-[#f5efe6]"
              />
              <input
                value={prodBaseNotes}
                onChange={(e) => setProdBaseNotes(e.target.value)}
                placeholder="Base Notes (comma separated)"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-xs text-[#f5efe6]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProd}
              className="w-full rounded-full border border-[#c8a46b] bg-[#c8a46b]/15 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#ead09a] hover:bg-[#c8a46b] hover:text-[#0b0a09]"
            >
              {savingProd ? "Publishing..." : "Publish Perfume"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
