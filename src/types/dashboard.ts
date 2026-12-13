/** Domain types. Enum values mirror the Postgres enums in supabase/migrations. */

export const LEAD_STAGES = ["novo", "diagnostico", "proposta", "fechado", "perdido"] as const;
export const LEAD_ORIGINS = ["indicacao", "linkedin", "instagram", "google", "whatsapp", "evento", "outro"] as const;
export const LEAD_SEGMENTS = ["clinica", "escritorio", "servicos", "comercio", "outro"] as const;
export const SERVICE_TYPES = ["automacao", "agente_ia", "crm"] as const;
export const CLIENT_STATUSES = ["onboarding", "ativo", "pausado", "concluido"] as const;
export const AUTOMATION_STATUSES = ["ativa", "pausada", "erro"] as const;
export const EXECUTION_STATUSES = ["sucesso", "erro"] as const;
export const ENTRY_TYPES = ["receita_recorrente", "receita_projeto", "custo"] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];
export type LeadOrigin = (typeof LEAD_ORIGINS)[number];
export type LeadSegment = (typeof LEAD_SEGMENTS)[number];
export type ServiceType = (typeof SERVICE_TYPES)[number];
export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export type AutomationStatus = (typeof AUTOMATION_STATUSES)[number];
export type ExecutionStatus = (typeof EXECUTION_STATUSES)[number];
export type EntryType = (typeof ENTRY_TYPES)[number];

/** ISO-8601 string (timestamps) or YYYY-MM-DD (dates). Keeps snapshots serializable. */
export type IsoDate = string;

export interface Lead {
  id: string;
  company: string;
  contactName: string;
  segment: LeadSegment;
  origin: LeadOrigin;
  stage: LeadStage;
  /** BRL */
  estimatedValue: number;
  createdAt: IsoDate;
  diagnosticAt: IsoDate | null;
  proposalAt: IsoDate | null;
  closedAt: IsoDate | null;
  lastContactAt: IsoDate;
  nextAction: string | null;
  nextActionDueOn: IsoDate | null;
}

export interface Client {
  id: string;
  company: string;
  service: ServiceType;
  status: ClientStatus;
  startedOn: IsoDate;
  monthlyHoursSaved: number;
  /** BRL value of one hour of the client's team, used for ROI. */
  hourlyCost: number;
  /** BRL billed every month; 0 when the contract is project-only. */
  monthlyRecurring: number;
  caseContext: string | null;
  caseAutomation: string | null;
  caseResult: string | null;
}

export interface Automation {
  id: string;
  clientId: string | null;
  name: string;
  status: AutomationStatus;
  n8nWorkflowId: string | null;
}

export interface Execution {
  id: string;
  automationId: string;
  status: ExecutionStatus;
  startedAt: IsoDate;
  durationMs: number;
  errorMessage: string | null;
}

export interface LedgerEntry {
  id: string;
  clientId: string | null;
  type: EntryType;
  description: string;
  category: string;
  /** BRL, always positive; `type` carries the sign semantics. */
  amount: number;
  occurredOn: IsoDate;
}

export interface DashboardSnapshot {
  provider: "demo" | "supabase";
  generatedAt: IsoDate;
  leads: Lead[];
  clients: Client[];
  automations: Automation[];
  executions: Execution[];
  ledger: LedgerEntry[];
}
