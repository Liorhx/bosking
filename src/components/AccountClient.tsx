"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, LogOut, Package, Phone, Shield, User } from "lucide-react";
import { IndianPhoneInput } from "@/components/IndianPhoneInput";
import { UserAlertBanner } from "@/components/UserAlertBanner";
import { UserAvatar } from "@/components/UserAvatar";
import {
  extractIndianDigits,
  formatINR,
  getOrderPaymentSplit,
  normalizeIndianPhone,
} from "@/lib/constants";
import { formatUserError, type UserFriendlyError } from "@/lib/friendly-error";
import { createClient } from "@/lib/supabase/client";
import type { AuthUserSummary, Order } from "@/types";

export function AccountClient({
  initialUser,
  initialOrders,
}: {
  initialUser: AuthUserSummary | null;
  initialOrders: Order[];
  isLiveSupabase?: boolean;
}) {
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState(
    extractIndianDigits(initialUser?.phone || "")
  );
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [phoneError, setPhoneError] = useState<UserFriendlyError | null>(null);

  async function handleSignOut() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    setPhoneError(null);
    setPhoneSaved(false);

    const normalizedPhone = normalizeIndianPhone(phoneInput);
    if (!normalizedPhone) {
      setPhoneError(
        formatUserError(
          "Please enter a valid 10-digit Indian mobile number.",
          "profile"
        )
      );
      return;
    }

    setSavingPhone(true);

    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPhoneError(
          formatUserError(data.error || "Could not save phone number.", "profile")
        );
      } else {
        setPhoneSaved(true);
      }
    } catch {
      setPhoneError(
        formatUserError("Network error saving phone number.", "profile")
      );
    }
    setSavingPhone(false);
  }

  if (!initialUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <User className="mx-auto h-10 w-10 text-[#c8a46b]" />
        <h1 className="mt-3 font-display text-2xl font-bold uppercase text-[#f5efe6]">
          Sign In to Your Account
        </h1>
        <p className="mt-1.5 text-xs text-[#a69984]">
          View your orders and shipment status.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-full bg-[#c8a46b] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2a241d] pb-5">
        <div className="flex items-center gap-3.5">
          <UserAvatar
            avatarUrl={initialUser.avatarUrl}
            fullName={initialUser.fullName}
            email={initialUser.email}
            size="lg"
          />
          <div>
            <h1 className="font-display text-2xl font-bold uppercase text-[#f5efe6] sm:text-3xl">
              {initialUser.fullName}
            </h1>
            <p className="mt-0.5 text-xs text-[#a69984]">{initialUser.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {initialUser.role === "admin" && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-full border border-[#c8a46b] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#ead09a]"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] px-4 py-2 text-xs text-[#cbb896] hover:border-red-400 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Saved Contact Phone Card */}
      <form
        onSubmit={handleSavePhone}
        className={`mt-6 flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
          phoneInput.trim()
            ? "border-[#2a241d] bg-[#141210]"
            : "border-[#c8a46b]/60 bg-[#1a150f]"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Phone className="h-4 w-4 shrink-0 text-[#c8a46b]" />
          <div>
            <p className="text-xs font-semibold text-[#f5efe6]">
              Delivery Phone Number
            </p>
            <p className="text-[11px] text-[#a69984]">
              {phoneInput.trim()
                ? "Saved to your profile for faster checkout & order tracking."
                : "Google did not share a phone number for this account. Save your mobile number once for checkout & order updates."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-52">
            <IndianPhoneInput
              value={phoneInput}
              onChange={(digits) => {
                setPhoneInput(digits);
                setPhoneSaved(false);
              }}
              inputClassName="w-full min-w-0 bg-transparent px-3 py-2 text-xs text-[#f5efe6] placeholder:text-[#6d6253] focus:outline-none"
              prefixClassName="shrink-0 select-none border-r border-[#2a241d] bg-[#141210] px-2.5 py-2 text-xs font-semibold text-[#ead09a]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPhone}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#c8a46b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
          >
            {phoneSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved
              </>
            ) : savingPhone ? (
              "Saving..."
            ) : (
              "Save Phone"
            )}
          </button>
        </div>
      </form>
      <div className="mt-3">
        <UserAlertBanner
          variant="inline"
          error={phoneError}
          onDismiss={() => setPhoneError(null)}
        />
      </div>
      <UserAlertBanner
        variant="floating"
        error={phoneError}
        onDismiss={() => setPhoneError(null)}
      />

      <div className="mt-6">
        <h2 className="font-display text-xl font-bold uppercase text-[#ead09a]">
          My Orders
        </h2>

        {initialOrders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-8 text-center">
            <Package className="mx-auto h-9 w-9 text-[#3b3227]" />
            <p className="mt-2.5 text-sm text-[#a69984]">No orders yet.</p>
            <Link
              href="/#collection"
              className="mt-4 inline-block rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-[#0b0a09]"
            >
              Shop Perfumes
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {initialOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#ead09a]">
                      {order.order_number}
                    </span>
                    <span className="rounded-full border border-[#c8a46b]/40 bg-[#c8a46b]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ead09a]">
                      {order.tracking_status.replaceAll("_", " ")}
                    </span>
                    <span className="text-xs text-[#a69984]">
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#f5efe6]">
                    {(order.items || [])
                      .map((i) => `${i.product_name} (${i.size_ml}) × ${i.quantity}`)
                      .join(", ") || "Boskin Order"}
                  </p>
                  <p className="mt-1 text-xs text-[#a69984]">
                    {(() => {
                      const split = getOrderPaymentSplit(order);
                      if (split.isPartialCod) {
                        return `${formatINR(order.total_inr)} · PARTIAL COD (Paid ${formatINR(split.paidOnlineInr)}, Due ${formatINR(split.codBalanceInr)})`;
                      }
                      return `${formatINR(order.total_inr)} · ${order.payment_method.toUpperCase()}`;
                    })()}
                  </p>
                </div>

                <Link
                  href={`/track?order=${encodeURIComponent(order.order_number)}`}
                  className="shrink-0 rounded-full border border-[#c8a46b] px-5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09]"
                >
                  Track
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
