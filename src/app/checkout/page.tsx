"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Lock,
  Phone,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";
import { getCartItemKey, useCart } from "@/components/CartProvider";
import { IndianPhoneInput } from "@/components/IndianPhoneInput";
import { UserAlertBanner } from "@/components/UserAlertBanner";
import {
  PARTIAL_COD_ADVANCE_INR,
  STANDARD_SHIPPING_FEE_INR,
  extractIndianDigits,
  formatINR,
  normalizeIndianPhone,
} from "@/lib/constants";
import { formatUserError, type UserFriendlyError } from "@/lib/friendly-error";
import {
  trackMetaInitiateCheckout,
  trackMetaPurchase,
} from "@/lib/meta-pixel";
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<UserFriendlyError | null>(null);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountInr: number;
  } | null>(null);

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
            if (p?.phone) setCustomerPhone(extractIndianDigits(p.phone));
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

  const discountInr = appliedCoupon?.discountInr ?? 0;
  const shippingFee = subtotalInr === 0 ? 0 : STANDARD_SHIPPING_FEE_INR;
  const totalInr = Math.max(1, subtotalInr - discountInr) + shippingFee;
  const payableNowInr =
    paymentMethod === "partial_cod"
      ? Math.min(PARTIAL_COD_ADVANCE_INR, totalInr)
      : totalInr;
  const codBalanceInr = Math.max(0, totalInr - payableNowInr);

  async function handleApplyCoupon(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setCouponError("");
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a coupon code.");
      return;
    }

    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalInr }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        coupon?: { code: string };
        discountInr?: number;
        error?: string;
      };
      if (!res.ok || !data.valid || !data.coupon) {
        setCouponError(data.error || "Invalid coupon code.");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({
          code: data.coupon.code,
          discountInr: data.discountInr || 0,
        });
        setCouponInput(data.coupon.code);
      }
    } catch {
      setCouponError("Could not validate coupon.");
    }
    setApplyingCoupon(false);
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const normalizedPhone = normalizeIndianPhone(customerPhone);
    if (!normalizedPhone) {
      setError(
        formatUserError(
          "Please enter a valid 10-digit Indian mobile number.",
          "checkout"
        )
      );
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone: normalizedPhone,
          shippingAddress: {
            line1,
            line2,
            city,
            state: stateName,
            postalCode,
            country: "India",
          },
          paymentMethod,
          couponCode: appliedCoupon?.code,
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
        payableNowInr?: number;
        codBalanceInr?: number;
        gateway?: {
          mode: PaymentMethod;
          razorpayOrderId: string | null;
          razorpayKeyId: string | null;
        };
      };

      if (!res.ok || !data.orderNumber) {
        setError(
          formatUserError(data.error || "Unable to create order.", "checkout")
        );
        setSubmitting(false);
        return;
      }

      const orderNumber = data.orderNumber;
      const chargeNowInr = data.payableNowInr || payableNowInr;
      const orderTotalInr = data.totalInr || totalInr;

      if (!data.gateway?.razorpayOrderId || !data.gateway?.razorpayKeyId) {
        setError(
          formatUserError(
            "Payment screen could not be initialized.",
            "payment"
          )
        );
        setSubmitting(false);
        return;
      }

      const ok = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!ok || !window.Razorpay) {
        setError(
          formatUserError(
            "Network error loading payment window. Check your internet and try again.",
            "payment"
          )
        );
        setSubmitting(false);
        return;
      }

      trackMetaInitiateCheckout({
        valueInr: orderTotalInr,
        numItems: items.reduce((sum, i) => sum + i.quantity, 0),
        contentIds: items.map((i) => i.slug || i.productId),
      });

      const rzp = new window.Razorpay({
        key: data.gateway.razorpayKeyId,
        amount: chargeNowInr * 100,
        currency: "INR",
        name: "BOSKIN PERFUMES",
        description:
          paymentMethod === "partial_cod"
            ? `Order ${orderNumber} · ${formatINR(chargeNowInr)} COD Token`
            : `Order ${orderNumber}`,
        order_id: data.gateway.razorpayOrderId,
        config: {
          display: {
            blocks: {
              all_methods: {
                name: "Choose a Payment Method",
                instruments: [
                  { method: "upi" },
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                ],
              },
            },
            sequence: ["block.all_methods"],
            preferences: {
              show_default_blocks: false,
            },
          },
        },
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: `+91${extractIndianDigits(customerPhone)}`,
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
            setError(
              formatUserError(
                "Payment verification took too long or couldn't be confirmed. Refresh or email care@boskin.in if money was deducted.",
                "payment"
              )
            );
            setSubmitting(false);
            return;
          }
          trackMetaPurchase({
            orderNumber,
            valueInr: orderTotalInr,
            items,
          });
          clearCart();
          router.push(
            `/track?order=${encodeURIComponent(orderNumber)}&placed=1`
          );
        },
      });
      rzp.open();
    } catch {
      setError(
        formatUserError(
          "Network error while placing order. Please try again.",
          "checkout"
        )
      );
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
            {paymentMethod === "partial_cod"
              ? `${formatINR(payableNowInr)} now`
              : formatINR(totalInr)}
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
            <div className="mt-2.5 space-y-1.5 border-t border-[#2a241d] pt-2 text-[#a69984]">
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-300">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{formatINR(shippingFee)}</span>
              </div>
              {paymentMethod === "partial_cod" && (
                <>
                  <div className="flex justify-between font-semibold text-[#ead09a]">
                    <span>Payable Now (COD Token)</span>
                    <span>{formatINR(payableNowInr)}</span>
                  </div>
                  <div className="flex justify-between text-[#cbb896]">
                    <span>Balance on Delivery</span>
                    <span>{formatINR(codBalanceInr)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Mobile quick coupon bar */}
        <div className="border-t border-[#2a241d] bg-[#110f0d] px-4 py-3">
          {appliedCoupon ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
              <span className="flex items-center gap-1.5 font-semibold">
                <Tag className="h-3.5 w-3.5" />
                {appliedCoupon.code} applied (-{formatINR(discountInr)})
              </span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                aria-label="Remove coupon"
                className="text-emerald-200 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Have a coupon code?"
                className="min-w-0 flex-1 rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3 py-2 text-xs uppercase text-[#f5efe6] placeholder:normal-case focus:border-[#c8a46b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={applyingCoupon}
                className="shrink-0 rounded-xl border border-[#c8a46b] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#ead09a] hover:bg-[#c8a46b] hover:text-[#0b0a09] disabled:opacity-60"
              >
                {applyingCoupon ? "..." : "Apply"}
              </button>
            </form>
          )}
          {couponError && (
            <p className="mt-1.5 text-[11px] text-red-300">{couponError}</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <form
          onSubmit={handleCheckout}
          className="space-y-5 rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:p-6 lg:col-span-7"
        >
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
                Mobile Number (+91 India · Required at Checkout) *
              </label>
              <IndianPhoneInput
                value={customerPhone}
                onChange={setCustomerPhone}
                required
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

          <div className="space-y-3 border-t border-[#2a241d] pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#cbb896]">
              Choose Payment Method
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("razorpay")}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                  paymentMethod === "razorpay"
                    ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#f5efe6]"
                    : "border-[#2a241d] bg-[#0b0a09] text-[#a69984] hover:border-[#3e3428]"
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ead09a]">
                  <CreditCard className="h-4 w-4" />
                  Pay Full Online
                </span>
                <span className="mt-1 text-xs text-[#cbb896]">
                  UPI / Cards / Netbanking · {formatINR(totalInr)} now
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("partial_cod")}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                  paymentMethod === "partial_cod"
                    ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#f5efe6]"
                    : "border-[#2a241d] bg-[#0b0a09] text-[#a69984] hover:border-[#3e3428]"
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ead09a]">
                  <Banknote className="h-4 w-4" />
                  Cash on Delivery (Partial COD)
                </span>
                <span className="mt-1 text-xs text-[#cbb896]">
                  Pay {formatINR(PARTIAL_COD_ADVANCE_INR)} token now ·{" "}
                  {formatINR(Math.max(0, totalInr - Math.min(PARTIAL_COD_ADVANCE_INR, totalInr)))} on delivery
                </span>
              </button>
            </div>
          </div>

          <UserAlertBanner
            variant="inline"
            error={error}
            onDismiss={() => setError(null)}
          />

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-[#0b0a09] shadow-lg transition hover:bg-[#ead09a] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Opening Payment..."
              : paymentMethod === "partial_cod"
                ? `Pay ${formatINR(payableNowInr)} COD Token · Confirm Order`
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

          {/* Desktop Coupon Code Box */}
          <div className="mt-4 hidden border-t border-[#2a241d] pt-4 lg:block">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#cbb896]">
              <Tag className="h-3.5 w-3.5 text-[#c8a46b]" />
              Promo / Coupon Code
            </label>
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-200">
                <span className="font-semibold">
                  {appliedCoupon.code} · Saved {formatINR(discountInr)}
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-emerald-200 underline hover:text-white"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. BOSKIN10)"
                  className="min-w-0 flex-1 rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2 text-xs uppercase text-[#f5efe6] placeholder:normal-case focus:border-[#c8a46b] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={applyingCoupon}
                  className="shrink-0 rounded-xl border border-[#c8a46b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09] disabled:opacity-60"
                >
                  {applyingCoupon ? "Checking..." : "Apply"}
                </button>
              </form>
            )}
            {couponError && (
              <p className="mt-1.5 text-xs text-red-300">{couponError}</p>
            )}
          </div>

          <div className="mt-4 space-y-2 border-t border-[#2a241d] pt-4 text-sm">
            <div className="flex justify-between text-[#a69984]">
              <span>Subtotal</span>
              <span>{formatINR(subtotalInr)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-emerald-300">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>-{formatINR(discountInr)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#a69984]">
              <span>Express Surface Shipping</span>
              <span>{formatINR(shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[#2a241d] pt-3 text-base font-semibold text-[#f5efe6]">
              <span>
                {paymentMethod === "partial_cod" ? "Order Total" : "Total Payable"}
              </span>
              <span className="text-[#ead09a]">{formatINR(totalInr)}</span>
            </div>
            {paymentMethod === "partial_cod" && (
              <div className="space-y-1.5 rounded-xl border border-[#c8a46b]/30 bg-[#c8a46b]/10 p-3 text-xs">
                <div className="flex justify-between font-bold text-[#ead09a]">
                  <span>Advance Token Due Now</span>
                  <span>{formatINR(payableNowInr)}</span>
                </div>
                <div className="flex justify-between text-[#e6dccb]">
                  <span>Pay Cash / UPI on Delivery</span>
                  <span>{formatINR(codBalanceInr)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#2a241d] bg-[#0b0a09] p-3.5 text-xs text-[#a69984]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a46b]" />
            <span>
              Track your order anytime with your Order ID or phone number.
            </span>
          </div>
        </aside>
      </div>

      <UserAlertBanner
        variant="floating"
        error={error}
        onDismiss={() => setError(null)}
      />
    </div>
  );
}
