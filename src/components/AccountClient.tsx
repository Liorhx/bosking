"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Package, Shield, User } from "lucide-react";
import { formatINR } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { AuthUserSummary, Order } from "@/types";

export function AccountClient({
  initialUser,
  initialOrders,
  isLiveSupabase,
}: {
  initialUser: AuthUserSummary | null;
  initialOrders: Order[];
  isLiveSupabase: boolean;
}) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserSummary | null>(initialUser);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [loading, setLoading] = useState(!initialUser && !isLiveSupabase);

  useEffect(() => {
    if (isLiveSupabase) return;

    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      try {
        const saved = localStorage.getItem("bosking_demo_user");
        if (saved) {
          const parsed = JSON.parse(saved) as {
            email: string;
            fullName: string;
          };
          setUser({
            id: "demo-user",
            email: parsed.email,
            fullName: parsed.fullName,
            role: "customer",
            isDemo: true,
          });

          const res = await fetch("/api/admin/orders");
          const data = (await res.json()) as { orders?: Order[] };
          if (!active) return;
          const matched = (data.orders || []).filter(
            (o) =>
              o.customer_email.toLowerCase() === parsed.email.toLowerCase() ||
              parsed.email.toLowerCase() === "demo@bosking.in"
          );
          setOrders(matched);
        }
      } catch {
        // ignore
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [isLiveSupabase]);

  async function handleSignOut() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem("bosking_demo_user");
    }
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#a69984]">
        Loading your Bosking account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <User className="mx-auto h-12 w-12 text-[#c8a46b]" />
        <h1 className="mt-4 font-display text-3xl text-[#f5efe6]">
          Sign In to View Your Orders
        </h1>
        <p className="mt-2 text-sm text-[#a69984]">
          Log in instantly with Google or a 6-Digit Email OTP.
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2a241d] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
            Member Account
          </p>
          <h1 className="mt-1 font-display text-4xl text-[#f5efe6]">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-[#a69984]">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-full border border-[#c8a46b] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#ead09a]"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Panel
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

      <div className="mt-8">
        <h2 className="font-display text-2xl text-[#ead09a]">
          Your Orders &amp; Tracking
        </h2>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-8 text-center">
            <Package className="mx-auto h-10 w-10 text-[#3b3227]" />
            <p className="mt-3 text-sm text-[#a69984]">
              You haven&apos;t placed any orders under {user.email} yet.
            </p>
            <Link
              href="/#collection"
              className="mt-5 inline-block rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#0b0a09]"
            >
              Shop Perfumes
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-5 sm:flex-row sm:items-center"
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
                  <p className="mt-2 text-sm text-[#f5efe6]">
                    {(order.items || [])
                      .map((i) => `${i.product_name} (${i.size_ml}) × ${i.quantity}`)
                      .join(", ") || "Bosking Order"}
                  </p>
                  <p className="mt-1 text-xs text-[#a69984]">
                    Total: {formatINR(order.total_inr)} · Payment:{" "}
                    {order.payment_method.toUpperCase()}
                  </p>
                </div>

                <Link
                  href={`/track?order=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(order.customer_email)}`}
                  className="shrink-0 rounded-full border border-[#c8a46b] px-5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09]"
                >
                  Track Shipment
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
