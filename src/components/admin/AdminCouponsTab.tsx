"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/constants";
import type { Coupon, DiscountType } from "@/types";

interface AdminCouponsTabProps {
  coupons: Coupon[];
  tableMissing: boolean;
  loading: boolean;
  onCouponsChanged: () => void;
}

export function AdminCouponsTab({
  coupons,
  tableMissing,
  loading,
  onCouponsChanged,
}: AdminCouponsTabProps) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("flat");
  const [discountValue, setDiscountValue] = useState("100");
  const [minOrderInr, setMinOrderInr] = useState("0");
  const [maxDiscountInr, setMaxDiscountInr] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState<DiscountType>("flat");
  const [editValue, setEditValue] = useState("");
  const [editMinOrder, setEditMinOrder] = useState("");
  const [editMaxDiscount, setEditMaxDiscount] = useState("");
  const [editMaxUses, setEditMaxUses] = useState("");
  const [editExpiresAt, setEditExpiresAt] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue) || 0,
          minOrderInr: Number(minOrderInr) || 0,
          maxDiscountInr: maxDiscountInr ? Number(maxDiscountInr) : null,
          maxUses: maxUses ? Number(maxUses) : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not create coupon." });
        return;
      }
      setCode("");
      setMaxDiscountInr("");
      setMaxUses("");
      setExpiresAt("");
      setFeedback({
        type: "success",
        text: `Coupon ${data.coupon?.code ?? ""} created.`,
      });
      onCouponsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error while creating coupon." });
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (coupon: Coupon) => {
    setEditingId(coupon.id);
    setEditType(coupon.discount_type);
    setEditValue(String(coupon.discount_value));
    setEditMinOrder(String(coupon.min_order_inr ?? 0));
    setEditMaxDiscount(
      coupon.max_discount_inr != null ? String(coupon.max_discount_inr) : ""
    );
    setEditMaxUses(coupon.max_uses != null ? String(coupon.max_uses) : "");
    setEditExpiresAt(
      coupon.expires_at ? coupon.expires_at.slice(0, 10) : ""
    );
    setFeedback(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          discountType: editType,
          discountValue: Number(editValue) || 0,
          minOrderInr: Number(editMinOrder) || 0,
          maxDiscountInr: editMaxDiscount ? Number(editMaxDiscount) : null,
          maxUses: editMaxUses ? Number(editMaxUses) : null,
          expiresAt: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not update coupon." });
        return;
      }
      setEditingId(null);
      setFeedback({ type: "success", text: "Coupon updated." });
      onCouponsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error while updating coupon." });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: coupon.id,
          isActive: !coupon.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to toggle coupon." });
        return;
      }
      setFeedback({
        type: "success",
        text: `${coupon.code} ${!coupon.is_active ? "activated" : "paused"}.`,
      });
      onCouponsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error toggling coupon." });
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: coupon.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not delete coupon." });
        return;
      }
      if (editingId === coupon.id) setEditingId(null);
      setFeedback({ type: "success", text: `Coupon ${coupon.code} deleted.` });
      onCouponsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error deleting coupon." });
    }
  };

  return (
    <div className="space-y-6">
      {tableMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">Coupons table setup required in Supabase</p>
            <p className="mt-1 text-amber-200/80">
              Run the latest <code>supabase/schema.sql</code> in Supabase SQL Editor to enable live coupons, usage limits (<code>max_uses</code>), and expiry dates (<code>expires_at</code>).
            </p>
          </div>
        </div>
      )}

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

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#d4af37]" />
          <h3 className="text-base font-semibold text-white">Create Coupon</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Coupon Code *</span>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="AVICHAL100"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-sm uppercase text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Discount Type</span>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            >
              <option value="flat">Flat (₹ Off)</option>
              <option value="percent">Percent (% Off)</option>
            </select>
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>
              Discount Value ({discountType === "flat" ? "₹" : "%"}) *
            </span>
            <input
              type="number"
              required
              min="1"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Min Order (₹)</span>
            <input
              type="number"
              min="0"
              value={minOrderInr}
              onChange={(e) => setMinOrderInr(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Max Discount Cap (₹, optional)</span>
            <input
              type="number"
              min="1"
              value={maxDiscountInr}
              onChange={(e) => setMaxDiscountInr(e.target.value)}
              placeholder="No cap"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Max Redemptions (optional)</span>
            <input
              type="number"
              min="1"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Unlimited"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Expiry Date (optional)</span>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-xl bg-[#d4af37] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#e5c158] disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create Coupon"}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4af37]">
          Active & Paused Coupons ({coupons.length})
        </h3>
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
            No coupons created yet.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {coupons.map((coupon) => {
              const isEditing = editingId === coupon.id;
              const isExpired =
                coupon.expires_at && new Date(coupon.expires_at) < new Date();
              return (
                <div
                  key={coupon.id}
                  className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#d4af37]">
                          {coupon.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            coupon.is_active && !isExpired
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-zinc-700/60 text-zinc-300"
                          }`}
                        >
                          {isExpired
                            ? "Expired"
                            : coupon.is_active
                              ? "Active"
                              : "Paused"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-200">
                        {coupon.discount_type === "flat"
                          ? `${formatINR(coupon.discount_value)} off`
                          : `${coupon.discount_value}% off`}
                        {coupon.min_order_inr > 0
                          ? ` · Min ${formatINR(coupon.min_order_inr)}`
                          : " · No minimum"}
                        {coupon.max_discount_inr
                          ? ` · Cap ${formatINR(coupon.max_discount_inr)}`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Used: {coupon.used_count}
                        {coupon.max_uses != null ? ` / ${coupon.max_uses}` : ""}
                        {coupon.expires_at
                          ? ` · Expires ${new Date(
                              coupon.expires_at
                            ).toLocaleDateString("en-IN")}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggle(coupon)}
                        title={coupon.is_active ? "Pause coupon" : "Activate coupon"}
                        className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:bg-white/10"
                      >
                        {coupon.is_active ? (
                          <PauseCircle className="h-4 w-4 text-amber-300" />
                        ) : (
                          <PlayCircle className="h-4 w-4 text-emerald-300" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingId(null) : startEdit(coupon)
                        }
                        title="Edit coupon"
                        className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:border-[#d4af37] hover:text-[#d4af37]"
                      >
                        {isEditing ? (
                          <X className="h-4 w-4" />
                        ) : (
                          <Edit3 className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(coupon)}
                        title="Delete coupon"
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <form
                      onSubmit={handleSaveEdit}
                      className="grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-2"
                    >
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as DiscountType)}
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      >
                        <option value="flat">Flat (₹)</option>
                        <option value="percent">Percent (%)</option>
                      </select>
                      <input
                        type="number"
                        required
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder="Value"
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={editMinOrder}
                        onChange={(e) => setEditMinOrder(e.target.value)}
                        placeholder="Min order ₹"
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={editMaxDiscount}
                        onChange={(e) => setEditMaxDiscount(e.target.value)}
                        placeholder="Max cap ₹"
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={editMaxUses}
                        onChange={(e) => setEditMaxUses(e.target.value)}
                        placeholder="Max uses"
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      />
                      <input
                        type="date"
                        value={editExpiresAt}
                        onChange={(e) => setEditExpiresAt(e.target.value)}
                        className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                      />
                      <div className="flex justify-end gap-2 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#d4af37] px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {savingEdit ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
