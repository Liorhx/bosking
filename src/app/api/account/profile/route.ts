import { NextResponse } from "next/server";
import { normalizeIndianPhone } from "@/lib/constants";
import { updateProfileContact } from "@/lib/profile-sync";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ profile: null });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ profile: null }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, avatar_url, default_address")
    .eq("id", user.id)
    .maybeSingle();

  return NextResponse.json({ profile });
}

export async function PATCH(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    phone?: string;
    fullName?: string;
  };

  let normalizedPhone: string | undefined;
  if (body.phone !== undefined) {
    const parsed = normalizeIndianPhone(body.phone);
    if (!parsed) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }
    normalizedPhone = parsed;
  }

  const updated = await updateProfileContact({
    userId: user.id,
    phone: normalizedPhone,
    fullName: body.fullName,
  });

  return NextResponse.json({ profile: updated });
}
