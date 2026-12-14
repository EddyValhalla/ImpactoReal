import { z } from "zod";
import {
  CLIENT_STATUSES,
  ENTRY_TYPES,
  LEAD_ORIGINS,
  LEAD_SEGMENTS,
  LEAD_STAGES,
  SERVICE_TYPES,
} from "@/types/dashboard";

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const isoDateOnly = z
  .string()
  .refine(isValidCalendarDate, "Data inválida (use AAAA-MM-DD com data real no calendário)");

const uuidSchema = z.string().uuid("Identificador inválido");

const strictNumber = z.union([
  z.number().finite(),
  z
    .string()
    .trim()
    .min(1, "Informe um número válido")
    .transform((value) => Number(value))
    .pipe(z.number().finite("Informe um número válido")),
]);

const optionalTrimmedText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional();

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido").max(254),
  password: z.string().min(6, "A senha deve ter ao menos 6 caracteres").max(128),
});

export const createLeadSchema = z.object({
  company: z.string().trim().min(2, "Informe o nome da empresa").max(120),
  contactName: z.string().trim().min(2, "Informe o nome do contato").max(120),
  segment: z.enum(LEAD_SEGMENTS),
  origin: z.enum(LEAD_ORIGINS),
  stage: z.enum(LEAD_STAGES).default("novo"),
  estimatedValue: strictNumber.pipe(z.number().min(0, "Valor estimado inválido").max(10_000_000)),
  nextAction: optionalTrimmedText(240),
  nextActionDueOn: isoDateOnly.nullable().optional(),
});

export const updateLeadSchema = z
  .object({
    company: z.string().trim().min(2, "Informe o nome da empresa").max(120).optional(),
    contactName: z.string().trim().min(2, "Informe o nome do contato").max(120).optional(),
    segment: z.enum(LEAD_SEGMENTS).optional(),
    origin: z.enum(LEAD_ORIGINS).optional(),
    stage: z.enum(LEAD_STAGES).optional(),
    estimatedValue: strictNumber
      .pipe(z.number().min(0, "Valor estimado inválido").max(10_000_000))
      .optional(),
    nextAction: optionalTrimmedText(240),
    nextActionDueOn: isoDateOnly.nullable().optional(),
    touchLastContact: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Envie ao menos um campo para atualizar");

export const createClientSchema = z.object({
  company: z.string().trim().min(2, "Informe o nome do cliente").max(120),
  service: z.enum(SERVICE_TYPES),
  status: z.enum(CLIENT_STATUSES).default("onboarding"),
  startedOn: isoDateOnly,
  monthlyHoursSaved: strictNumber.pipe(z.number().min(0, "Horas inválidas").max(10_000)),
  hourlyCost: strictNumber.pipe(z.number().min(0, "Custo por hora inválido").max(10_000)),
  monthlyRecurring: strictNumber.pipe(z.number().min(0, "Valor recorrente inválido").max(1_000_000)),
  caseContext: optionalTrimmedText(500),
  caseAutomation: optionalTrimmedText(500),
  caseResult: optionalTrimmedText(300),
});

export const updateClientSchema = createClientSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Envie ao menos um campo para atualizar");

export const createLedgerEntrySchema = z.object({
  clientId: uuidSchema.nullable().optional(),
  type: z.enum(ENTRY_TYPES),
  description: z.string().trim().min(2, "Informe a descrição do lançamento").max(200),
  category: z.string().trim().min(2, "Informe a categoria").max(80),
  amount: strictNumber.pipe(z.number().gt(0, "O valor deve ser maior que zero").max(10_000_000)),
  occurredOn: isoDateOnly,
});

export const n8nTriggerSchema = z.object({
  event: z.enum(["lead_created", "diagnostic_ready", "automation_retry", "manual_sync"]),
  entityId: z.string().trim().min(1, "Identificador obrigatório").max(120),
  metadata: z
    .record(z.string().max(40), z.union([z.string().max(240), z.number().finite(), z.boolean()]))
    .refine((obj) => Object.keys(obj).length <= 12, "Máximo de 12 campos em metadata")
    .optional(),
});

export const entityIdParamSchema = uuidSchema;

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateLedgerEntryInput = z.infer<typeof createLedgerEntrySchema>;
export type N8nTriggerInput = z.infer<typeof n8nTriggerSchema>;
