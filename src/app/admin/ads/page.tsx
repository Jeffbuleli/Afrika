import { redirect } from "next/navigation";
import { AdsDashboard } from "@/components/admin/AdsDashboard";
import { ensureAdsSchema } from "@/lib/ads-analytics";
import { getSession } from "@/lib/auth";

export default async function AdminAdsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  ensureAdsSchema();
  return <AdsDashboard />;
}
