import type { User } from "@supabase/supabase-js";
import { isAdminEmail, isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { ShippingAddress } from "@/types";

export async function syncUserProfile(user: User) {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminSupabase();
  if (!admin) return null;

  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const email = (user.email || "").trim().toLowerCase();
  const metaName =
    (meta.full_name as string) ||
    (meta.name as string) ||
    email.split("@")[0] ||
    "Boskin Member";
  const metaAvatar =
    (meta.avatar_url as string) || (meta.picture as string) || null;
  const metaPhone =
    (user.phone ||
      (meta.phone as string) ||
      (meta.phone_number as string) ||
      "")?.trim() || null;

  const { data: existing } = await admin
    .from("profiles")
    .select("full_name, phone, avatar_url, role, default_address")
    .eq("id", user.id)
    .maybeSingle();

  const role =
    existing?.role === "admin" || isAdminEmail(email) ? "admin" : "customer";

  const nowIso = new Date().toISOString();

  const { data: upserted, error: upsertError } = await admin
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email,
        full_name: existing?.full_name || metaName,
        phone: existing?.phone || metaPhone,
        avatar_url: metaAvatar || existing?.avatar_url || null,
        role,
        last_login_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "id" }
    )
    .select("full_name, phone, avatar_url, role, default_address")
    .maybeSingle();

  if (upsertError) {
    // Fallback for older profiles schema before running updated schema.sql
    await admin.from("profiles").upsert(
      {
        id: user.id,
        email,
        full_name: existing?.full_name || metaName,
        role,
        updated_at: nowIso,
      },
      { onConflict: "id" }
    );
  }

  return upserted;
}

export async function updateProfileContact(params: {
  userId: string;
  phone?: string | null;
  fullName?: string | null;
  defaultAddress?: ShippingAddress | null;
}) {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminSupabase();
  if (!admin) return null;

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (params.phone !== undefined && params.phone?.trim()) {
    patch.phone = params.phone.trim();
  }
  if (params.fullName !== undefined && params.fullName?.trim()) {
    patch.full_name = params.fullName.trim();
  }
  if (params.defaultAddress !== undefined) {
    patch.default_address = params.defaultAddress;
  }

  const { data } = await admin
    .from("profiles")
    .update(patch)
    .eq("id", params.userId)
    .select("full_name, phone, avatar_url, role, default_address")
    .maybeSingle();

  return data;
}
