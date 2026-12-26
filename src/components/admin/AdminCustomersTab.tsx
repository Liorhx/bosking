"use client";

import { useMemo, useState } from "react";
import { Mail, MapPin, Phone, Search, Shield, User } from "lucide-react";
import { formatINR } from "@/lib/constants";
import type { CustomerProfile } from "@/types";

interface AdminCustomersTabProps {
  customers: CustomerProfile[];
  loading: boolean;
}

export function AdminCustomersTab({
  customers,
  loading,
}: AdminCustomersTabProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => {
      return (
        (c.full_name || "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
      );
    });
  }, [customers, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="w-full rounded-xl border border-white/10 bg-zinc-900/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4af37] focus:outline-none"
          />
        </div>
        <p className="text-xs text-zinc-400">
          Showing {filtered.length} of {customers.length} registered accounts
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
          Loading customer directory...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
          No customer profiles found.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((customer) => {
            const addr = customer.default_address;
            return (
              <div
                key={customer.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#d4af37]">
                      {customer.role === "admin" ? (
                        <Shield className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-white">
                          {customer.full_name || "Boskin Member"}
                        </p>
                        {customer.role === "admin" && (
                          <span className="rounded-full bg-[#d4af37]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#d4af37]">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {customer.last_login_at
                          ? `Last active ${new Date(
                              customer.last_login_at
                            ).toLocaleDateString("en-IN")}`
                          : "Joined profile"}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-white">
                      {formatINR(customer.total_spent_inr ?? 0)}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {customer.orders_count ?? 0}{" "}
                      {(customer.orders_count ?? 0) === 1 ? "order" : "orders"}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-zinc-300">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-zinc-500" />
                    {customer.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-zinc-500" />
                    {customer.phone || "No phone saved"}
                  </p>
                  {addr?.line1 && (
                    <p className="flex items-start gap-2 text-zinc-400">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>
                        {addr.line1}, {addr.city}, {addr.state}{" "}
                        {addr.postalCode}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
