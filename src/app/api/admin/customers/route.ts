import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { getOrderPaymentSplit } from "@/lib/constants";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { CustomerProfile } from "@/types";

export async function GET() {
  const user = await getCurrentUserSummary();
  if (user?.role !== "admin") {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ customers: [] });
  }

  const admin = createAdminSupabase()!;
  const [{ data: profiles, error }, { data: orders }] = await Promise.all([
    admin
      .from("profiles")
      .select(
        "id, email, full_name, phone, avatar_url, role, default_address, last_login_at, created_at"
      )
      .order("last_login_at", { ascending: false }),
    admin
      .from("orders")
      .select("user_id, customer_email, total_inr, payment_status, payment_method, advance_paid_inr, cod_balance_inr"),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const statsByKey = new Map<string, { count: number; spent: number }>();
  for (const ord of orders || []) {
    const emailKey = (ord.customer_email || "").toLowerCase();
    if (!emailKey) continue;
    const prev = statsByKey.get(emailKey) || { count: 0, spent: 0 };
    prev.count += 1;
    if (ord.payment_status === "paid") {
      const split = getOrderPaymentSplit({
        payment_method: ord.payment_method || "razorpay",
        payment_status: ord.payment_status,
        total_inr: Number(ord.total_inr || 0),
        advance_paid_inr: ord.advance_paid_inr,
        cod_balance_inr: ord.cod_balance_inr,
      });
      prev.spent += split.paidOnlineInr;
    }
    statsByKey.set(emailKey, prev);
  }

  const customers: CustomerProfile[] = (profiles || []).map((p) => {
    const stat = statsByKey.get((p.email || "").toLowerCase()) || {
      count: 0,
      spent: 0,
    };
    return {
      ...(p as CustomerProfile),
      orders_count: stat.count,
      total_spent_inr: stat.spent,
    };
  });

  return NextResponse.json({ customers });
}
