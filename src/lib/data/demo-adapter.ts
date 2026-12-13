import { buildDemoData, type DemoData } from "@/lib/data/demo-seed";
import type { DataProvider } from "@/lib/data/provider";

/** Local, credential-free adapter. Returns fresh copies so callers cannot mutate the seed. */
export function createDemoProvider(now: Date = new Date()): DataProvider {
  const data: DemoData = buildDemoData(now);
  const copy = <T>(rows: T[]): T[] => rows.map((row) => ({ ...row }));
  return {
    kind: "demo",
    listLeads: async () => copy(data.leads),
    listClients: async () => copy(data.clients),
    listAutomations: async () => copy(data.automations),
    listExecutions: async () => copy(data.executions),
    listLedger: async () => copy(data.ledger),
  };
}
