"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Phone,
  ShieldCheck,
  Truck,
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
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => {
      checkout: (opts: { paymentSessionId: string; redirectTarget: string }) => void;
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        try {
          const saved = localStorage.getItem("bosking_demo_user");
          if (saved) {
            const parsed = JSON.parse(saved) as {
              email?: string;
              fullName?: string;
            };
            if (parsed.email) setCustomerEmail(parsed.email);
            if (parsed.fullName) setCustomerName(parsed.fullName);
          }
        } catch {
          // ignore
        }
      });
      return () => {
        active = false;
      };
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setCustomerEmail(data.user.email || "");
        const fullName =
          (data.user.user_metadata?.full_name as string) ||
          (data.user.user_metadata?.name as string) ||
          "";
        if (fullName) setCustomerName(fullName);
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
          cashfreeSessionId: string | null;
          cashfreeEnv: "sandbox" | "production";
        };
      };

      if (!res.ok || !data.orderNumber) {
        setError(data.error || "Unable to create order.");
        setSubmitting(false);
        return;
      }

      const orderNumber = data.orderNumber;

      // 1. Live Razorpay Modal if configured
      if (
        paymentMethod === "razorpay" &&
        data.gateway?.razorpayOrderId &&
        data.gateway?.razorpayKeyId
      ) {
        const ok = await loadScript(
          "https://checkout.razorpay.com/v1/checkout.js"
        );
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
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderNumber,
                ...response,
              }),
            });
            clearCart();
            router.push(
              `/track?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(
                customerEmail
              )}&placed=1`
            );
          },
        });
        rzp.open();
        setSubmitting(false);
        return;
      }

      // 2. Live Cashfree Modal if configured
      if (paymentMethod === "cashfree" && data.gateway?.cashfreeSessionId) {
        const ok = await loadScript(
          "https://sdk.cashfree.com/js/v3/cashfree.js"
        );
        if (ok && window.Cashfree) {
          const cf = window.Cashfree({
            mode: data.gateway.cashfreeEnv || "sandbox",
          });
          clearCart();
          cf.checkout({
            paymentSessionId: data.gateway.cashfreeSessionId,
            redirectTarget: "_self",
          });
          return;
        }
      }

      // 3. COD or Preview Mode confirmation
      clearCart();
      router.push(
        `/track?order=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(
          customerEmail
        )}&placed=1`
      );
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
        <h1 className="mt-1 font-display text-3xl text-[#f5efe6] sm:text-4xl">
          Shipping &amp; Payment
        </h1>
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
              We only collect your mobile number here at checkout for courier
              delivery &amp; automatic Razorpay/Cashfree OTP verification.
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

          <div className="border-t border-[#2a241d] pt-6">
            <h2 className="font-display text-2xl text-[#ead09a]">
              3. Payment Method
            </h2>
            <div className="mt-4 grid gap-3">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  paymentMethod === "razorpay"
                    ? "border-[#c8a46b] bg-[#c8a46b]/10"
                    : "border-[#2a241d] bg-[#0b0a09]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                  className="mt-1 accent-[#c8a46b]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#f5efe6]">
                      <CreditCard className="h-4 w-4 text-[#c8a46b]" />
                      Razorpay (UPI, Cards, Netbanking)
                    </span>
                    <span className="rounded-full bg-[#1f1a14] px-2.5 py-0.5 text-[10px] text-[#ead09a]">
                      Auto Mobile OTP
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#a69984]">
                    Handles UPI &amp; mobile OTP verification automatically inside
                    Razorpay&apos;s modal at ₹0 extra OTP fee.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  paymentMethod === "cashfree"
                    ? "border-[#c8a46b] bg-[#c8a46b]/10"
                    : "border-[#2a241d] bg-[#0b0a09]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cashfree"}
                  onChange={() => setPaymentMethod("cashfree")}
                  className="mt-1 accent-[#c8a46b]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#f5efe6]">
                      <ShieldCheck className="h-4 w-4 text-[#c8a46b]" />
                      Cashfree Payments (UPI, Wallets, Cards)
                    </span>
                    <span className="rounded-full bg-[#1f1a14] px-2.5 py-0.5 text-[10px] text-[#ead09a]">
                      Auto Mobile OTP
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#a69984]">
                    Cashfree verifies mobile OTP directly inside its secure
                    checkout modal.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  paymentMethod === "cod"
                    ? "border-[#c8a46b] bg-[#c8a46b]/10"
                    : "border-[#2a241d] bg-[#0b0a09]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 accent-[#c8a46b]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#f5efe6]">
                      <Truck className="h-4 w-4 text-[#c8a46b]" />
                      Cash on Delivery (COD)
                    </span>
                    <span className="rounded-full bg-[#1f1a14] px-2.5 py-0.5 text-[10px] text-[#ead09a]">
                      ₹0 Gateway Fee
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#a69984]">
                    Pay by cash or UPI QR when your Boskin parcel arrives.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Processing Order..."
              : `Place Order · ${formatINR(totalInr)}`}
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
              Instant tracking ID generated after order placement. Track live at
              any time on our Track Order page.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
