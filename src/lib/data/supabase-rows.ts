import { z } from "zod";
import {
  AUTOMATION_STATUSES,
  CLIENT_STATUSES,
  ENTRY_TYPES,
  EXECUTION_STATUSES,
  LEAD_ORIGINS,
  LEAD_SEGMENTS,
  LEAD_STAGES,
  SERVICE_TYPES,
  type Automation,
  type Client,
  type Execution,
  type LedgerEntry,
  type Lead,
} from "@/types/dashboard";

/**
 * Row schemas for the Postgres tables (snake_case). Rows are validated at the
 * boundary so a drifting schema fails loudly instead of rendering broken data.
 * PostgREST may return `numeric` as number or string, hence the coercion.
 */
const num = z.union([
  z.number().finite(),
  z
    .string()
    .trim()
    .min(1)
    .transform((value) => Number(value))
    .pipe(z.number().finite()),
]);
const nullableText = z.string().nullable();
const nullableIso = z.string().nullable();

export const leadRowSchema = z.object({
  id: z.string(),
  company: z.string(),
  contact_name: z.string(),
  segment: z.enum(LEAD_SEGMENTS),
  origin: z.enum(LEAD_ORIGINS),
  stage: z.enum(LEAD_STAGES),
  estimated_value: num,
  created_at: z.string(),
  diagnostic_at: nullableIso,
  proposal_at: nullableIso,
  closed_at: nullableIso,
  last_contact_at: z.string(),
  next_action: nullableText,
  next_action_due_on: nullableIso,
});

export const clientRowSchema = z.object({
  id: z.string(),
  company: z.string(),
  service: z.enum(SERVICE_TYPES),
  status: z.enum(CLIENT_STATUSES),
  started_on: z.string(),
  monthly_hours_saved: num,
  hourly_cost: num,
  monthly_recurring: num,
  case_context: nullableText,
  case_automation: nullableText,
  case_result: nullableText,
});

export const automationRowSchema = z.object({
  id: z.string(),
  cliente_id: z.string().nullable(),
  name: z.string(),
  status: z.enum(AUTOMATION_STATUSES),
  n8n_workflow_id: nullableText,
});

export const executionRowSchema = z.object({
  id: z.string(),
  automacao_id: z.string(),
  status: z.enum(EXECUTION_STATUSES),
  started_at: z.string(),
  duration_ms: num,
  error_message: nullableText,
});

export const ledgerRowSchema = z.object({
  id: z.string(),
  cliente_id: z.string().nullable(),
  type: z.enum(ENTRY_TYPES),
  description: z.string(),
  category: z.string(),
  amount: num,
  occurred_on: z.string(),
});

export const mapLead = (input: unknown): Lead => {
  const row = leadRowSchema.parse(input);
  return {
    id: row.id,
    company: row.company,
    contactName: row.contact_name,
    segment: row.segment,
    origin: row.origin,
    stage: row.stage,
    estimatedValue: row.estimated_value,
    createdAt: row.created_at,
    diagnosticAt: row.diagnostic_at,
    proposalAt: row.proposal_at,
    closedAt: row.closed_at,
    lastContactAt: row.last_contact_at,
    nextAction: row.next_action,
    nextActionDueOn: row.next_action_due_on,
  };
};

export const mapClient = (input: unknown): Client => {
  const row = clientRowSchema.parse(input);
  return {
    id: row.id,
    company: row.company,
    service: row.service,
    status: row.status,
    startedOn: row.started_on,
    monthlyHoursSaved: row.monthly_hours_saved,
    hourlyCost: row.hourly_cost,
    monthlyRecurring: row.monthly_recurring,
    caseContext: row.case_context,
    caseAutomation: row.case_automation,
    caseResult: row.case_result,
  };
};

export const mapAutomation = (input: unknown): Automation => {
  const row = automationRowSchema.parse(input);
  return {
    id: row.id,
    clientId: row.cliente_id,
    name: row.name,
    status: row.status,
    n8nWorkflowId: row.n8n_workflow_id,
  };
};

export const mapExecution = (input: unknown): Execution => {
  const row = executionRowSchema.parse(input);
  return {
    id: row.id,
    automationId: row.automacao_id,
    status: row.status,
    startedAt: row.started_at,
    durationMs: row.duration_ms,
    errorMessage: row.error_message,
  };
};

export const mapLedgerEntry = (input: unknown): LedgerEntry => {
  const row = ledgerRowSchema.parse(input);
  return {
    id: row.id,
    clientId: row.cliente_id,
    type: row.type,
    description: row.description,
    category: row.category,
    amount: row.amount,
    occurredOn: row.occurred_on,
  };
};
