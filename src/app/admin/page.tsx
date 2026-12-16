import { AdminClient } from "@/components/AdminClient";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const isLiveSupabase = isSupabaseConfigured();
  let isAuthorized = true;

  if (isLiveSupabase) {
    const user = await getCurrentUserSummary();
    isAuthorized = user?.role === "admin";
  }

  return (
    <AdminClient
      isAuthorized={isAuthorized}
      isLiveSupabase={isLiveSupabase}
    />
  );
}
