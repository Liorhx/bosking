import {
  createLocalCoupon,
  deleteLocalCoupon,
  getLocalCouponByCode,
  getLocalCoupons,
  incrementLocalCouponUsage,
  toggleLocalCoupon,
  updateLocalCoupon,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { Coupon, DiscountType } from "@/types";

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}

function isMissingOptionalCouponColumnError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = error.message || "";
  return (
    (error.code === "PGRST204" || error.code === "42703" || msg.includes("schema cache")) &&
    (msg.includes("expires_at") || msg.includes("max_uses"))
  );
}

export function calculateCouponDiscount(
  coupon: Coupon,
  subtotalInr: number
): { valid: boolean; discountInr: number; reason?: string } {
  if (!coupon.is_active) {
    return {
      valid: false,
      discountInr: 0,
      reason: "This coupon is currently inactive.",
    };
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return {
      valid: false,
      discountInr: 0,
      reason: `Coupon ${coupon.code} has expired.`,
    };
  }

  if (
    coupon.max_uses &&
    coupon.max_uses > 0 &&
    (coupon.used_count || 0) >= coupon.max_uses
  ) {
    return {
      valid: false,
      discountInr: 0,
      reason: `Coupon ${coupon.code} usage limit has been reached.`,
    };
  }

  if (subtotalInr < (coupon.min_order_inr || 0)) {
    return {
      valid: false,
      discountInr: 0,
      reason: `Minimum order of ₹${coupon.min_order_inr} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === "percent") {
    const pct = Math.max(1, Math.min(100, coupon.discount_value));
    discount = Math.round((subtotalInr * pct) / 100);
    if (coupon.max_discount_inr && coupon.max_discount_inr > 0) {
      discount = Math.min(discount, coupon.max_discount_inr);
    }
  } else {
    discount = Math.max(1, coupon.discount_value);
  }

  // Always leave at least ₹1 subtotal so Razorpay payment remains valid
  const safeDiscount = Math.min(discount, Math.max(0, subtotalInr - 1));
  return {
    valid: true,
    discountInr: safeDiscount,
  };
}

export async function listCoupons(): Promise<{
  coupons: Coupon[];
  tableMissing?: boolean;
  error?: string;
}> {
  if (!isSupabaseAdminConfigured()) {
    return { coupons: getLocalCoupons() };
  }

  const admin = createAdminSupabase()!;
  const { data, error } = await admin
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (
      error.code === "PGRST205" ||
      error.code === "42P01" ||
      error.code === "42501" ||
      error.message.includes("schema cache") ||
      error.message.includes("permission denied")
    ) {
      return { coupons: [], tableMissing: true, error: error.message };
    }
    return { coupons: [], error: error.message };
  }

  return { coupons: (data || []) as Coupon[] };
}

export async function findActiveCouponByCode(
  rawCode: string
): Promise<Coupon | null> {
  const code = normalizeCouponCode(rawCode);
  if (!code) return null;

  if (!isSupabaseAdminConfigured()) {
    return getLocalCouponByCode(code);
  }

  const admin = createAdminSupabase()!;
  const { data, error } = await admin
    .from("coupons")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error || !data) return null;
  return data as Coupon;
}

export async function createCoupon(params: {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderInr?: number;
  maxDiscountInr?: number | null;
  maxUses?: number | null;
  expiresAt?: string | null;
}): Promise<{ coupon?: Coupon; error?: string }> {
  const code = normalizeCouponCode(params.code);
  if (!code || code.length < 2) {
    return { error: "Coupon code must be at least 2 letters or numbers." };
  }

  const value = Math.floor(Number(params.discountValue));
  if (!Number.isFinite(value) || value <= 0) {
    return { error: "Discount amount must be greater than 0." };
  }
  if (params.discountType === "percent" && value > 95) {
    return { error: "Percentage discount must be between 1% and 95%." };
  }

  const minOrder = Math.max(0, Math.floor(Number(params.minOrderInr || 0)));
  const maxDiscount =
    params.discountType === "percent" &&
    params.maxDiscountInr &&
    Number(params.maxDiscountInr) > 0
      ? Math.floor(Number(params.maxDiscountInr))
      : null;
  const maxUses =
    params.maxUses && Number(params.maxUses) > 0
      ? Math.floor(Number(params.maxUses))
      : null;
  const expiresAt = params.expiresAt?.trim()
    ? new Date(params.expiresAt).toISOString()
    : null;

  if (!isSupabaseAdminConfigured()) {
    const created = createLocalCoupon({
      id: `cpn-${Date.now()}`,
      code,
      discount_type: params.discountType,
      discount_value: value,
      min_order_inr: minOrder,
      max_discount_inr: maxDiscount,
      max_uses: maxUses,
      expires_at: expiresAt,
      is_active: true,
      used_count: 0,
      created_at: new Date().toISOString(),
    });
    return { coupon: created };
  }

  const admin = createAdminSupabase()!;
  const basePayload: Record<string, unknown> = {
    code,
    discount_type: params.discountType,
    discount_value: value,
    min_order_inr: minOrder,
    max_discount_inr: maxDiscount,
    is_active: true,
  };
  const payload: Record<string, unknown> = { ...basePayload };
  if (maxUses !== null) payload.max_uses = maxUses;
  if (expiresAt !== null) payload.expires_at = expiresAt;

  let { data, error } = await admin
    .from("coupons")
    .insert(payload)
    .select("*")
    .single();

  if (isMissingOptionalCouponColumnError(error)) {
    if (maxUses !== null || expiresAt !== null) {
      return {
        error:
          "To save expiry dates or usage limits, run the 3-line coupons SQL update in Supabase Dashboard → SQL Editor and reload schema.",
      };
    }
    const retry = await admin
      .from("coupons")
      .insert(basePayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (error.code === "23505") {
      return { error: `Coupon "${code}" already exists.` };
    }
    if (error.code === "42501" || error.message.includes("permission denied")) {
      return {
        error:
          "Permission denied for table coupons. Run `grant all privileges on table public.coupons to service_role;` in Supabase SQL Editor.",
      };
    }
    if (
      error.code === "PGRST205" ||
      error.code === "42P01" ||
      error.message.includes("schema cache")
    ) {
      return {
        error:
          "Coupons table is not set up yet. Run the updated supabase/schema.sql in Supabase SQL Editor.",
      };
    }
    return { error: error.message };
  }

  return { coupon: data as Coupon };
}

export async function updateCoupon(params: {
  id: string;
  discountType?: DiscountType;
  discountValue?: number;
  minOrderInr?: number;
  maxDiscountInr?: number | null;
  maxUses?: number | null;
  expiresAt?: string | null;
  isActive?: boolean;
}): Promise<{ coupon?: Coupon; error?: string }> {
  const patch: Record<string, unknown> = {};
  if (params.isActive !== undefined) patch.is_active = params.isActive;
  if (params.discountType !== undefined) patch.discount_type = params.discountType;
  if (params.discountValue !== undefined) {
    const value = Math.floor(Number(params.discountValue));
    if (!Number.isFinite(value) || value <= 0) {
      return { error: "Discount amount must be greater than 0." };
    }
    if (params.discountType === "percent" && value > 95) {
      return { error: "Percentage discount must be between 1% and 95%." };
    }
    patch.discount_value = value;
  }
  if (params.minOrderInr !== undefined) {
    patch.min_order_inr = Math.max(0, Math.floor(Number(params.minOrderInr || 0)));
  }
  if (params.maxDiscountInr !== undefined) {
    patch.max_discount_inr =
      params.maxDiscountInr && Number(params.maxDiscountInr) > 0
        ? Math.floor(Number(params.maxDiscountInr))
        : null;
  }
  if (params.maxUses !== undefined) {
    patch.max_uses =
      params.maxUses && Number(params.maxUses) > 0
        ? Math.floor(Number(params.maxUses))
        : null;
  }
  if (params.expiresAt !== undefined) {
    patch.expires_at = params.expiresAt?.trim()
      ? new Date(params.expiresAt).toISOString()
      : null;
  }

  if (!isSupabaseAdminConfigured()) {
    const updated = updateLocalCoupon(params.id, patch as Partial<Coupon>);
    return updated ? { coupon: updated } : { error: "Coupon not found." };
  }

  const admin = createAdminSupabase()!;
  let { data, error } = await admin
    .from("coupons")
    .update(patch)
    .eq("id", params.id)
    .select("*")
    .single();

  if (isMissingOptionalCouponColumnError(error)) {
    const wantsOptionalValue =
      (patch.max_uses !== undefined && patch.max_uses !== null) ||
      (patch.expires_at !== undefined && patch.expires_at !== null);
    if (wantsOptionalValue) {
      return {
        error:
          "Your live Supabase coupons table is missing max_uses / expires_at columns. Run the coupons ALTER TABLE lines in supabase/schema.sql inside Supabase SQL Editor.",
      };
    }
    const fallbackPatch = { ...patch };
    delete fallbackPatch.max_uses;
    delete fallbackPatch.expires_at;
    const retry = await admin
      .from("coupons")
      .update(fallbackPatch)
      .eq("id", params.id)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) return { error: error.message };
  return { coupon: data as Coupon };
}

export async function toggleCoupon(
  id: string,
  isActive: boolean
): Promise<{ coupon?: Coupon; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    const updated = toggleLocalCoupon(id, isActive);
    return updated ? { coupon: updated } : { error: "Coupon not found." };
  }

  const admin = createAdminSupabase()!;
  const { data, error } = await admin
    .from("coupons")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return { error: error.message };
  return { coupon: data as Coupon };
}

export async function removeCoupon(
  id: string
): Promise<{ deleted: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) {
    return { deleted: deleteLocalCoupon(id) };
  }

  const admin = createAdminSupabase()!;
  const { error } = await admin.from("coupons").delete().eq("id", id);
  if (error) return { deleted: false, error: error.message };
  return { deleted: true };
}

export async function incrementCouponUsage(code: string): Promise<void> {
  if (!isSupabaseAdminConfigured()) {
    incrementLocalCouponUsage(code);
    return;
  }

  const admin = createAdminSupabase()!;
  const normalized = normalizeCouponCode(code);
  const { data } = await admin
    .from("coupons")
    .select("id, used_count")
    .eq("code", normalized)
    .maybeSingle();

  if (data) {
    await admin
      .from("coupons")
      .update({ used_count: (data.used_count || 0) + 1 })
      .eq("id", data.id);
  }
}
