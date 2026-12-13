import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DataProvider } from "@/lib/data/provider";
import {
  mapAutomation,
  mapClient,
  mapExecution,
  mapLead,
  mapLedgerEntry,
} from "@/lib/data/supabase-rows";

/** Upper bound per query. Keeps a runaway table from flooding the server. */
const ROW_LIMIT = 5000;

/**
 * Reads through an already-authenticated Supabase client. Row Level Security
 * does the per-user filtering, so no query here passes an owner id.
 */
export function createSupabaseProvider(client: SupabaseClient): DataProvider {
  async function read<T>(
    table: string,
    orderBy: string,
    map: (row: unknown) => T,
  ): Promise<T[]> {
    const { data, error } = await client
      .from(table)
      .select("*")
      .order(orderBy, { ascending: false })
      .limit(ROW_LIMIT);
    if (error) throw new Error(`Falha ao ler "${table}": ${error.message}`);
    return (data ?? []).map(map);
  }

  return {
    kind: "supabase",
    listLeads: () => read("leads", "created_at", mapLead),
    listClients: () => read("clientes", "started_on", mapClient),
    listAutomations: () => read("automacoes", "created_at", mapAutomation),
    listExecutions: () => read("execucoes", "started_at", mapExecution),
    listLedger: () => read("lancamentos", "occurred_on", mapLedgerEntry),
  };
}
