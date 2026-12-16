import { AccountClient } from "@/components/AccountClient";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { getUserOrders } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const isLiveSupabase = isSupabaseConfigured();
  const user = await getCurrentUserSummary();
  const orders = user ? await getUserOrders(user.id, user.email) : [];

  return (
    <AccountClient
      initialUser={user}
      initialOrders={orders}
      isLiveSupabase={isLiveSupabase}
    />
  );
}
