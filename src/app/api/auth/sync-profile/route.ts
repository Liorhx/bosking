import { NextResponse } from "next/server";
import { syncUserProfile } from "@/lib/profile-sync";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ synced: false });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await syncUserProfile(user);
  return NextResponse.json({ synced: true, profile });
}
