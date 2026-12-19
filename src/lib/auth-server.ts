import { isAdminEmail, isSupabaseConfigured } from "@/lib/env";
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, default_address")
    .eq("id", user.id)
    .maybeSingle();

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
    avatarUrl:
      (user.user_metadata?.avatar_url as string) ||
      (user.user_metadata?.picture as string) ||
      null,
    role: profile?.role === "admin" || isEnvAdmin ? "admin" : "customer",
    defaultAddress: profile?.default_address ?? null,
    isDemo: false,
  };
}
