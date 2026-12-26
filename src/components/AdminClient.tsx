"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  IndianRupee,
  Package,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Ticket,
  Users,
} from "lucide-react";
import { formatINR, getOrderPaymentSplit } from "@/lib/constants";
import type { Coupon, CustomerProfile, Order, Product } from "@/types";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminCouponsTab } from "@/components/admin/AdminCouponsTab";
import { AdminCustomersTab } from "@/components/admin/AdminCustomersTab";

type AdminTab = "orders" | "products" | "coupons" | "customers";

interface AdminClientProps {
  isAuthorized: boolean;
  isLiveSupabase: boolean;
}

export function AdminClient({
  isAuthorized,
  isLiveSupabase,
}: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponTableMissing, setCouponTableMissing] = useState(false);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [ordersRes, productsRes, couponsRes, customersRes] =
        await Promise.all([
          fetch("/api/admin/orders"),
          fetch("/api/admin/products"),
          fetch("/api/admin/coupons"),
          fetch("/api/admin/customers"),
        ]);

      const [ordersJson, productsJson, couponsJson, customersJson] =
        await Promise.all([
          ordersRes.json(),
          productsRes.json(),
          couponsRes.json(),
          customersRes.json(),
        ]);

      if (ordersJson.orders) setOrders(ordersJson.orders);
      if (productsJson.products) setProducts(productsJson.products);
      if (couponsJson.coupons) setCoupons(couponsJson.coupons);
      setCouponTableMissing(Boolean(couponsJson.tableMissing));
      if (customersJson.customers) setCustomers(customersJson.customers);

      const firstError =
        ordersJson.error ||
        productsJson.error ||
        couponsJson.error ||
        customersJson.error ||
        null;
      setLoadError(firstError);
    } catch {
      setLoadError("Unable to reach admin APIs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthorized) return;
    let active = true;

    Promise.all([
      fetch("/api/admin/orders").then((r) => r.json()),
      fetch("/api/admin/products").then((r) => r.json()),
      fetch("/api/admin/coupons").then((r) => r.json()),
      fetch("/api/admin/customers").then((r) => r.json()),
    ])
      .then(([ordersJson, productsJson, couponsJson, customersJson]) => {
        if (!active) return;
        if (ordersJson.orders) setOrders(ordersJson.orders);
        if (productsJson.products) setProducts(productsJson.products);
        if (couponsJson.coupons) setCoupons(couponsJson.coupons);
        setCouponTableMissing(Boolean(couponsJson.tableMissing));
        if (customersJson.customers) setCustomers(customersJson.customers);
        const firstError =
          ordersJson.error ||
          productsJson.error ||
          couponsJson.error ||
          customersJson.error ||
          null;
        setLoadError(firstError);
      })
      .catch(() => {
        if (active) setLoadError("Unable to load dashboard data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthorized]);

  const kpis = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment_status === "paid");
    const unpaidCount = orders.length - paidOrders.length;
    let paidRevenue = 0;
    let codPendingRevenue = 0;
    for (const o of paidOrders) {
      const split = getOrderPaymentSplit(o);
      paidRevenue += split.paidOnlineInr;
      codPendingRevenue += split.codBalanceInr;
    }
    const toPackCount = paidOrders.filter(
      (o) =>
        o.tracking_status === "placed" ||
        o.tracking_status === "confirmed" ||
        o.tracking_status === "packed"
    ).length;
    const activeCouponsCount = coupons.filter((c) => c.is_active).length;

    return {
      paidRevenue,
      codPendingRevenue,
      paidOrdersCount: paidOrders.length,
      unpaidCount,
      toPackCount,
      activeCouponsCount,
    };
  }, [orders, coupons]);

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-8 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-zinc-400">
            Sign in with an authorized Boskin admin account to manage orders,
            perfumes, coupons, and customers.
          </p>
          <div className="pt-2">
            <Link
              href="/login?redirect=/admin"
              className="inline-flex rounded-xl bg-[#d4af37] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#e5c158]"
            >
              Sign In as Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; count: number; icon: typeof Package }[] =
    [
      { id: "orders", label: "Orders", count: orders.length, icon: ShoppingBag },
      { id: "products", label: "Products", count: products.length, icon: Package },
      { id: "coupons", label: "Coupons", count: coupons.length, icon: Ticket },
      { id: "customers", label: "Customers", count: customers.length, icon: Users },
    ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#d4af37]">
              Boskin Command Center
            </p>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                isLiveSupabase
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
              }`}
            >
              {isLiveSupabase ? "Live Supabase" : "Local Demo Store"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Store Operations & Fulfillment
          </h1>
        </div>

        <button
          type="button"
          onClick={() => loadAllData(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#d4af37] hover:text-[#d4af37] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Notice: {loadError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Paid Revenue</span>
            <IndianRupee className="h-4 w-4 text-[#d4af37]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {formatINR(kpis.paidRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            From {kpis.paidOrdersCount} paid orders
            {kpis.codPendingRevenue > 0
              ? ` (+ ${formatINR(kpis.codPendingRevenue)} COD balance)`
              : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Orders To Pack</span>
            <Package className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {kpis.toPackCount}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Paid & awaiting dispatch
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>All Orders</span>
            <ShoppingBag className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{orders.length}</p>
          <p className="mt-1 text-[11px] text-zinc-400">
            {kpis.paidOrdersCount} paid · {kpis.unpaidCount} pending/failed
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Customers & Promos</span>
            <Users className="h-4 w-4 text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {customers.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            {kpis.activeCouponsCount} active coupons
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#d4af37] text-black"
                  : "border border-white/10 bg-zinc-900/80 text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-black/20 text-black" : "bg-white/10 text-zinc-300"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "orders" && (
        <AdminOrdersTab
          orders={orders}
          loading={loading}
          onOrderUpdated={(updated) =>
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
            )
          }
          onOrderDeleted={(orderId) =>
            setOrders((prev) => prev.filter((o) => o.id !== orderId))
          }
        />
      )}

      {activeTab === "products" && (
        <AdminProductsTab
          products={products}
          loading={loading}
          onProductsChanged={() => void loadAllData(true)}
        />
      )}

      {activeTab === "coupons" && (
        <AdminCouponsTab
          coupons={coupons}
          tableMissing={couponTableMissing}
          loading={loading}
          onCouponsChanged={() => void loadAllData(true)}
        />
      )}

      {activeTab === "customers" && (
        <AdminCustomersTab customers={customers} loading={loading} />
      )}
    </div>
  );
}
