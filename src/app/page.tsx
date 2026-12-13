import { redirect } from "next/navigation";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { getDataProvider, loadSnapshot } from "@/lib/data";
import type { DashboardSnapshot } from "@/types/dashboard";

export const dynamic = "force-dynamic";

export default async function Page() {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    redirect("/entrar");
  }

  let initialSnapshot: DashboardSnapshot | null = null;
  let initialError: string | null = null;

  try {
    const provider = getDataProvider(auth.client);
    initialSnapshot = await loadSnapshot(provider);
  } catch {
    initialError = "Não foi possível carregar os dados iniciais do painel.";
  }

  return (
    <DashboardApp
      initialSnapshot={initialSnapshot}
      initialError={initialError}
      providerMode={auth.mode}
      userEmail={auth.user?.email ?? null}
    />
  );
}
