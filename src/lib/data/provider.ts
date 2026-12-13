import type {
  Automation,
  Client,
  DashboardSnapshot,
  Execution,
  LedgerEntry,
  Lead,
} from "@/types/dashboard";

/** Stable contract every data source implements. UI and API never see the source. */
export interface DataProvider {
  readonly kind: DashboardSnapshot["provider"];
  listLeads(): Promise<Lead[]>;
  listClients(): Promise<Client[]>;
  listAutomations(): Promise<Automation[]>;
  listExecutions(): Promise<Execution[]>;
  listLedger(): Promise<LedgerEntry[]>;
}

export async function loadSnapshot(provider: DataProvider, now: Date = new Date()): Promise<DashboardSnapshot> {
  const [leads, clients, automations, executions, ledger] = await Promise.all([
    provider.listLeads(),
    provider.listClients(),
    provider.listAutomations(),
    provider.listExecutions(),
    provider.listLedger(),
  ]);
  return {
    provider: provider.kind,
    generatedAt: now.toISOString(),
    leads,
    clients,
    automations,
    executions,
    ledger,
  };
}
