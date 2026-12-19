"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Lock,
  Phone,
  ShoppingBag,
} from "lucide-react";
import { getCartItemKey, useCart } from "@/components/CartProvider";
import {
  FREE_SHIPPING_THRESHOLD_INR,
  STANDARD_SHIPPING_FEE_INR,
  formatINR,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { PaymentMethod } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadScript(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalInr, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const paymentMethod: PaymentMethod = "razorpay";
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setCustomerEmail(data.user.email || "");
        const fullName =
          (data.user.user_metadata?.full_name as string) ||
          (data.user.user_metadata?.name as string) ||
          "";
        if (fullName) setCustomerName(fullName);

        try {
          const res = await fetch("/api/account/profile");
          if (res.ok) {
            const pData = (await res.json()) as {
              profile?: {
                full_name?: string | null;
                phone?: string | null;
                default_address?: {
                  line1?: string;
                  line2?: string;
                  city?: string;
                  state?: string;
                  postalCode?: string;
                } | null;
              } | null;
            };
            const p = pData.profile;
            if (p?.full_name) setCustomerName(p.full_name);
            if (p?.phone) setCustomerPhone(p.phone);
            if (p?.default_address) {
              if (p.default_address.line1) setLine1(p.default_address.line1);
              if (p.default_address.line2) setLine2(p.default_address.line2);
              if (p.default_address.city) setCity(p.default_address.city);
              if (p.default_address.state) setStateName(p.default_address.state);
              if (p.default_address.postalCode)
                setPostalCode(p.default_address.postalCode);
            }
          }
        } catch {
          // ignore prefill fetch error
        }
      }
    });
  }, []);

  const shippingFee =
    subtotalInr >= FREE_SHIPPING_THRESHOLD_INR || subtotalInr === 0
      ? 0
      : STANDARD_SHIPPING_FEE_INR;
  const totalInr = subtotalInr + shippingFee;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            line1,
            line2,
            city,
            state: stateName,
            postalCode,
            country: "India",
          },
          paymentMethod,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            slug: i.slug,
            quantity: i.quantity,
            selectedScents: i.sizeMl,
          })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
        totalInr?: number;
        gateway?: {
          mode: PaymentMethod;
          razorpayOrderId: string | null;
          razorpayKeyId: string | null;
        };
      };

      if (!res.ok || !data.orderNumber) {
        setError(data.error || "Unable to create order.");
        setSubmitting(false);
        return;
      }

      const orderNumber = data.orderNumber;

      if (!data.gateway?.razorpayOrderId || !data.gateway?.razorpayKeyId) {
        setError("Razorpay order could not be initialized.");
        setSubmitting(false);
        return;
      }

      const ok = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!ok || !window.Razorpay) {
        setError("Could not load Razorpay checkout. Please try again.");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.gateway.razorpayKeyId,
        amount: (data.totalInr || totalInr) * 100,
        currency: "INR",
        name: "BOSKIN PERFUMES",
        description: `Order ${orderNumber}`,
        order_id: data.gateway.razorpayOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: "#c8a46b" },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderNumber,
              ...response,
            }),
          });
          if (!verifyRes.ok) {
            setError("Payment verification failed. Contact support if charged.");
            setSubmitting(false);
            return;
          }
          clearCart();
          router.push(
            `/track?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(
              customerEmail
            )}&placed=1`
          );
        },
      });
      rzp.open();
    } catch {
      setError("Network error while placing order. Please try again.");
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-4xl text-[#ead09a]">
          Your Bag is Empty
        </h1>
        <p className="mt-3 text-sm text-[#a69984]">
          Add Boskin Sniper, Phantom, Venom, or Royal before checking out.
        </p>
        <Link
          href="/#collection"
          className="mt-6 inline-block rounded-full bg-[#c8a46b] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09]"
        >
          Browse Fragrances
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 border-b border-[#2a241d] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
          Secure Checkout
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold uppercase text-[#f5efe6] sm:text-4xl">
          Shipping &amp; Payment
        </h1>
      </div>

      {/* Mobile Collapsible Order Summary (like Shopify / D2C Express Checkout) */}
      <div className="mb-5 overflow-hidden rounded-2xl border border-[#2a241d] bg-[#141210] lg:hidden">
        <button
          type="button"
          onClick={() => setShowMobileSummary((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-[#ead09a]"
        >
          <span className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" />
            {showMobileSummary ? "Hide Order Summary" : "Show Order Summary"} (
            {items.reduce((s, i) => s + i.quantity, 0)})
          </span>
          <span className="flex items-center gap-1.5 text-sm font-bold">
            {formatINR(totalInr)}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showMobileSummary ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>
        {showMobileSummary && (
          <div className="border-t border-[#2a241d] px-4 py-3 text-xs">
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={getCartItemKey(item)}
                  className="flex justify-between text-[#e6dccb]"
                >
                  <span>
                    {item.name} ({item.sizeMl}) × {item.quantity}
                  </span>
                  <span className="font-semibold text-[#ead09a]">
                    {formatINR(item.priceInr * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex justify-between border-t border-[#2a241d] pt-2 text-[#a69984]">
              <span>Shipping</span>
              <span>{shippingFee === 0 ? "Free" : formatINR(shippingFee)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <form
          onSubmit={handleCheckout}
          className="space-y-5 rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:p-6 lg:col-span-7"
        >
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-xs text-red-200">
              {error}
            </div>
          )}

          <div>
            <h2 className="font-display text-2xl text-[#ead09a]">
              1. Contact &amp; Delivery Phone
            </h2>
            <p className="mt-1 text-xs text-[#a69984]">
              For order confirmation and courier delivery updates.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-[#cbb896]">
                  Full Name *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#cbb896]">
                  Email (For Order &amp; Tracking Updates) *
                </label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#cbb896]">
                <Phone className="h-3.5 w-3.5 text-[#c8a46b]" />
                Mobile Number (Required at Checkout) *
              </label>
              <input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#2a241d] pt-6">
            <h2 className="font-display text-2xl text-[#ead09a]">
              2. Shipping Address
            </h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#cbb896]">
                  House / Flat / Street Address *
                </label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="402, Heritage Residency, MG Road"
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[#cbb896]">
                  Landmark / Area (Optional)
                </label>
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Near City Center"
                  className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-[#cbb896]">
                    City *
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#cbb896]">
                    State *
                  </label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#cbb896]">
                    PIN Code *
                  </label>
                  <input
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400050"
                    className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-[#0b0a09] shadow-lg transition hover:bg-[#ead09a] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Opening Payment..."
              : `Pay Now · ${formatINR(totalInr)}`}
          </button>
        </form>

        {/* Order Summary */}
        <aside className="h-fit rounded-2xl border border-[#2a241d] bg-[#141210] p-6 lg:col-span-5">
          <h2 className="font-display text-2xl text-[#ead09a]">
            Order Summary
          </h2>
          <ul className="mt-4 divide-y divide-[#2a241d]">
            {items.map((item) => (
              <li
                key={getCartItemKey(item)}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    width={48}
                    height={56}
                    className="h-14 w-12 rounded-lg border border-[#2a241d] object-cover"
                  />
                  <div>
                    <p className="font-medium text-[#f5efe6]">{item.name}</p>
                    <p className="text-xs text-[#a69984]">
                      {item.sizeMl} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-medium text-[#ead09a]">
                  {formatINR(item.priceInr * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-[#2a241d] pt-4 text-sm">
            <div className="flex justify-between text-[#a69984]">
              <span>Subtotal</span>
              <span>{formatINR(subtotalInr)}</span>
            </div>
            <div className="flex justify-between text-[#a69984]">
              <span>Express Surface Shipping</span>
              <span>{shippingFee === 0 ? "Free" : formatINR(shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[#2a241d] pt-3 text-base font-semibold text-[#f5efe6]">
              <span>Total Payable</span>
              <span className="text-[#ead09a]">{formatINR(totalInr)}</span>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-3.5 text-xs text-[#a69984]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b]" />
            <span>
              Track your order anytime with your Order ID or phone number.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
