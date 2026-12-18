import { AdminClient } from "@/components/AdminClient";
import { getCurrentUserSummary } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUserSummary();
  const isAuthorized = user?.role === "admin";

  return (
    <AdminClient
      isAuthorized={isAuthorized}
      isLiveSupabase={true}
    />
  );
}
