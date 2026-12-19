import { isAdminEmail, isSupabaseConfigured } from "@/lib/env";
import { syncUserProfile } from "@/lib/profile-sync";
import { createServerSupabase } from "@/lib/supabase/server";
import type { AuthUserSummary } from "@/types";

export async function getCurrentUserSummary(): Promise<AuthUserSummary | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabase();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: initialProfile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, phone, avatar_url, role, default_address")
    .eq("id", user.id)
    .maybeSingle();

  let profile = initialProfile;

  // Fallback if phone/avatar_url columns haven't been added via schema.sql yet
  if (profileError) {
    const basic = await supabase
      .from("profiles")
      .select("full_name, role, default_address")
      .eq("id", user.id)
      .maybeSingle();
    if (basic.data) {
      profile = {
        ...basic.data,
        phone: null,
        avatar_url: null,
      };
    }
  }

  // Ensure profile row exists and is synced live in Supabase
  if (!profile && !profileError) {
    const synced = await syncUserProfile(user);
    if (synced) {
      profile = synced;
    }
  }

  const email = user.email || "";
  const isEnvAdmin = isAdminEmail(email);

  return {
    id: user.id,
    email,
    fullName:
      profile?.full_name ||
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      email.split("@")[0] ||
      "Boskin Member",
    phone:
      profile?.phone ||
      user.phone ||
      (user.user_metadata?.phone as string) ||
      (user.user_metadata?.phone_number as string) ||
      null,
    avatarUrl:
      profile?.avatar_url ||
      (user.user_metadata?.avatar_url as string) ||
      (user.user_metadata?.picture as string) ||
      null,
    role: profile?.role === "admin" || isEnvAdmin ? "admin" : "customer",
    defaultAddress: profile?.default_address ?? null,
    isDemo: false,
  };
}
