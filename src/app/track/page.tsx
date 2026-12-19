"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { LUXURY_EASE } from "@/components/motion/MotionPrimitives";
import {
  TRACKING_STEPS,
  formatINR,
  getTrackingStepIndex,
} from "@/lib/constants";
import type {
  OrderItem,
  OrderTrackingEvent,
  ProductBatch,
  TrackingStatus,
} from "@/types";

interface TrackedOrderView {
  order_number: string;
  customer_name: string;
  city?: string;
  state?: string;
  payment_method: string;
  payment_status: string;
  total_inr: number;
  tracking_status: TrackingStatus;
  courier_name?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  estimated_delivery?: string | null;
  created_at: string;
  items: OrderItem[];
  events: OrderTrackingEvent[];
}

function TrackContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";
  const initialEmail = searchParams.get("email") || "";
  const justPlaced = searchParams.get("placed") === "1";

  const [lookupMode, setLookupMode] = useState<"order" | "contact">("order");
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [email, setEmail] = useState(initialEmail);
  const [contact, setContact] = useState("");
  const [matchedList, setMatchedList] = useState<TrackedOrderView[]>([]);
  const [tracked, setTracked] = useState<TrackedOrderView | null>(null);
  const [orderError, setOrderError] = useState("");
  const [loadingOrder, setLoadingOrder] = useState(Boolean(initialOrder));

  const [batchCode, setBatchCode] = useState("");
  const [batchResult, setBatchResult] = useState<ProductBatch | null>(null);
  const [batchError, setBatchError] = useState("");
  const [loadingBatch, setLoadingBatch] = useState(false);

  const performLookup = useCallback(async (num: string, em?: string) => {
    setOrderError("");
    setLoadingOrder(true);
    setMatchedList([]);
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (em?.trim()) qs.set("email", em.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as {
        order?: TrackedOrderView;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setTracked(null);
        setOrderError(data.error || "Order not found.");
      } else {
        setTracked(data.order);
      }
    } catch {
      setOrderError("Could not look up tracking right now.");
    }
    setLoadingOrder(false);
  }, []);

  const performContactLookup = useCallback(async (value: string) => {
    setOrderError("");
    setLoadingOrder(true);
    setMatchedList([]);
    try {
      const qs = new URLSearchParams({ contact: value.trim() });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as {
        orders?: TrackedOrderView[];
        order?: TrackedOrderView;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setTracked(null);
        setOrderError(data.error || "No matching orders found.");
      } else {
        setMatchedList(data.orders || [data.order]);
        setTracked(data.order);
      }
    } catch {
      setOrderError("Could not look up orders right now.");
    }
    setLoadingOrder(false);
  }, []);

  useEffect(() => {
    if (!initialOrder) return;
    let active = true;
    const qs = new URLSearchParams({ orderNumber: initialOrder.trim() });
    if (initialEmail.trim()) qs.set("email", initialEmail.trim());
    fetch(`/api/orders/track?${qs.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        const typed = data as { order?: TrackedOrderView; error?: string };
        if (!ok || !typed.order) {
          setTracked(null);
          setOrderError(typed.error || "Order not found.");
        } else {
          setTracked(typed.order);
        }
        setLoadingOrder(false);
      })
      .catch(() => {
        if (!active) return;
        setOrderError("Could not look up tracking right now.");
        setLoadingOrder(false);
      });
    return () => {
      active = false;
    };
  }, [initialOrder, initialEmail]);

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lookupMode === "contact") {
      await performContactLookup(contact);
    } else {
      await performLookup(orderNumber, email);
    }
  }

  async function handleBatchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBatchError("");
    setBatchResult(null);
    setLoadingBatch(true);
    try {
      const res = await fetch(
        `/api/batches/verify?code=${encodeURIComponent(batchCode.trim())}`
      );
      const data = (await res.json()) as {
        batch?: ProductBatch;
        error?: string;
      };
      if (!res.ok || !data.batch) {
        setBatchError(data.error || "Batch code not found.");
      } else {
        setBatchResult(data.batch);
      }
    } catch {
      setBatchError("Verification failed. Please try again.");
    }
    setLoadingBatch(false);
  }

  const currentStepIdx = tracked
    ? getTrackingStepIndex(tracked.tracking_status)
    : -1;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-9">
      {justPlaced && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-xs text-emerald-200 sm:text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <strong>Order Confirmed!</strong> Your Order ID is{" "}
            <span className="font-mono font-bold">{initialOrder}</span>. Live
            tracking updates will appear below.
          </div>
        </div>
      )}

      {/* Order & Shipment Tracking */}
      <section className="rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:rounded-3xl sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c8a46b]">
          <PackageSearch className="h-4 w-4" />
          <span>Order Tracking</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase text-[#f5efe6] sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mt-1 text-xs text-[#a69984] sm:text-sm">
          Track by Order ID or by the Phone Number / Email used at checkout.
        </p>

        {/* Lookup Mode Switcher */}
        <div className="mt-5 inline-flex rounded-full border border-[#2a241d] bg-[#0b0a09] p-1">
          <button
            type="button"
            onClick={() => {
              setLookupMode("order");
              setOrderError("");
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              lookupMode === "order"
                ? "bg-[#c8a46b] text-[#0b0a09]"
                : "text-[#a69984] hover:text-[#f5efe6]"
            }`}
          >
            Order Number
          </button>
          <button
            type="button"
            onClick={() => {
              setLookupMode("contact");
              setOrderError("");
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              lookupMode === "contact"
                ? "bg-[#c8a46b] text-[#0b0a09]"
                : "text-[#a69984] hover:text-[#f5efe6]"
            }`}
          >
            Phone or Email
          </button>
        </div>

        <form onSubmit={handleOrderSubmit} className="mt-4">
          {lookupMode === "order" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Order Number (e.g. BSKN-1001)"
                className="rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Checkout Email (optional)"
                className="rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingOrder}
                className="rounded-xl bg-[#c8a46b] px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
              >
                {loadingOrder ? "Searching..." : "Track Order"}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="10-digit Mobile Number or Email"
                className="flex-1 rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingOrder}
                className="rounded-xl bg-[#c8a46b] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
              >
                {loadingOrder ? "Searching..." : "Find Orders"}
              </button>
            </div>
          )}
        </form>

        {orderError && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-xs text-red-200">
            {orderError}
          </div>
        )}

        {/* Multiple orders picker when searched by phone/email */}
        {matchedList.length > 1 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {matchedList.map((m) => (
              <button
                key={m.order_number}
                type="button"
                onClick={() => setTracked(m)}
                className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition ${
                  tracked?.order_number === m.order_number
                    ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#ead09a]"
                    : "border-[#2a241d] bg-[#0b0a09] text-[#a69984]"
                }`}
              >
                {m.order_number} · {m.tracking_status.replaceAll("_", " ")}
              </button>
            ))}
          </div>
        )}

        {tracked && (
          <div className="mt-7 space-y-6 border-t border-[#2a241d] pt-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-lg font-bold text-[#ead09a]">
                  {tracked.order_number}
                </p>
                <p className="text-xs text-[#a69984]">
                  {tracked.customer_name}
                  {tracked.city ? ` · ${tracked.city}, ${tracked.state}` : ""}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-semibold text-[#f5efe6]">
                  {formatINR(tracked.total_inr)} ·{" "}
                  {tracked.payment_status.toUpperCase()}
                </p>
                {tracked.estimated_delivery && (
                  <p className="mt-0.5 text-[#c8a46b]">
                    Est. Delivery: {tracked.estimated_delivery}
                  </p>
                )}
              </div>
            </div>

            {tracked.tracking_status === "cancelled" ? (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
                This order has been cancelled.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#241e18]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.max(
                        8,
                        ((currentStepIdx + 1) / TRACKING_STEPS.length) * 100
                      )}%`,
                    }}
                    transition={{ duration: 0.7, ease: LUXURY_EASE }}
                    className="h-full rounded-full bg-gradient-to-r from-[#8f6d34] via-[#c8a46b] to-[#ead09a]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {TRACKING_STEPS.map((s, idx) => {
                    const done = idx <= currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    return (
                      <motion.div
                        key={s.key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05, duration: 0.3 }}
                        className={`rounded-xl border p-3 text-xs transition ${
                          done
                            ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#ead09a]"
                            : "border-[#2a241d] bg-[#0b0a09] text-[#6d6253]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="font-semibold">{s.label}</p>
                          {isCurrent && (
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ead09a] opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ead09a]" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[10px] opacity-80">
                          {isCurrent
                            ? "Active"
                            : done
                            ? "Done"
                            : "Pending"}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {(tracked.courier_name || tracked.tracking_number) && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2a241d] bg-[#0b0a09] p-4">
                <div className="flex items-center gap-3">
                  <Truck className="h-5 w-5 text-[#c8a46b]" />
                  <div>
                    <p className="text-sm font-semibold text-[#f5efe6]">
                      {tracked.courier_name || "Courier Partner"}
                    </p>
                    <p className="font-mono text-xs text-[#a69984]">
                      AWB: {tracked.tracking_number || "Assigned"}
                    </p>
                  </div>
                </div>

                {tracked.tracking_url && (
                  <a
                    href={tracked.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a46b] px-4 py-1.5 text-xs font-medium text-[#ead09a] hover:bg-[#c8a46b] hover:text-[#0b0a09]"
                  >
                    Courier Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-[#2a241d] bg-[#0b0a09] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#c8a46b]">
                  Items
                </h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {tracked.items.map((item, i) => (
                    <li
                      key={`${item.product_name}-${i}`}
                      className="flex justify-between text-[#e6dccb]"
                    >
                      <span>
                        {item.product_name} ({item.size_ml}) × {item.quantity}
                      </span>
                      <span className="text-[#ead09a]">
                        {formatINR(item.unit_price_inr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#2a241d] bg-[#0b0a09] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#c8a46b]">
                  Updates
                </h3>
                <ul className="mt-3 space-y-3">
                  {tracked.events.map((evt) => (
                    <li
                      key={evt.id}
                      className="border-l-2 border-[#c8a46b] pl-3 text-xs"
                    >
                      <p className="font-semibold text-[#f5efe6]">
                        {evt.title}
                      </p>
                      <p className="mt-0.5 text-[#a69984]">{evt.description}</p>
                      <p className="mt-1 flex items-center gap-2 text-[10px] text-[#7c705f]">
                        {evt.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {evt.location}
                          </span>
                        )}
                        <span>
                          {new Date(evt.created_at).toLocaleString("en-IN")}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Bottle Batch Authenticity Verification */}
      <section
        id="authenticity"
        className="mt-6 rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:mt-8 sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c8a46b]">
          <ShieldCheck className="h-4 w-4" />
          <span>Authenticity</span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-bold uppercase text-[#f5efe6] sm:text-3xl">
          Verify Bottle Batch
        </h2>
        <p className="mt-1 text-xs text-[#a69984] sm:text-sm">
          Enter the batch code printed on the bottom of your Boskin box.
        </p>

        <form
          onSubmit={handleBatchSubmit}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            required
            value={batchCode}
            onChange={(e) => setBatchCode(e.target.value)}
            placeholder="Batch Code (e.g. BSK-2026-SN01)"
            className="flex-1 rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 font-mono text-sm uppercase text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingBatch}
            className="rounded-xl border border-[#c8a46b] bg-[#c8a46b]/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09]"
          >
            {loadingBatch ? "Checking..." : "Verify"}
          </button>
        </form>

        {batchError && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-xs text-red-200">
            {batchError}
          </div>
        )}

        {batchResult && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-5">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Verified Authentic Bottle
              </p>
              <p className="mt-1 text-base font-medium text-[#f5efe6]">
                {batchResult.product_name} ({batchResult.size_ml})
              </p>
              <p className="mt-1 text-xs text-[#a69984]">
                Batch:{" "}
                <span className="font-mono">{batchResult.batch_code}</span> ·
                Origin: {batchResult.origin}
              </p>
            </div>
            <div className="text-xs text-[#cbb896]">
              <p>Manufactured: {batchResult.manufactured_date}</p>
              <p>Best Before: {batchResult.expiry_date}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#a69984]">
          Loading tracker...
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
