import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveDataConfig, type DataConfig } from "@/lib/data/config";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import type { DataProvider } from "@/lib/data/provider";
import { createSupabaseProvider } from "@/lib/data/supabase-adapter";

export { loadSnapshot } from "@/lib/data/provider";
export type { DataProvider } from "@/lib/data/provider";

export function getDataConfig(): DataConfig {
  return resolveDataConfig(process.env);
}

/**
 * Server-only provider factory. Pass the cookie-authenticated SupabaseClient
 * from `getAuthContext()` when running in supabase mode so RLS scopes queries
 * to the signed-in user.
 */
export function getDataProvider(client?: SupabaseClient | null): DataProvider {
  const config = getDataConfig();
  if (config.kind !== "supabase") {
    return createDemoProvider();
  }
  if (!client) {
    throw new Error("Sessão Supabase obrigatória para acessar o provedor de dados.");
  }
  return createSupabaseProvider(client);
}
