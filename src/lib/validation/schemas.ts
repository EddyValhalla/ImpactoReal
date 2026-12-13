import { z } from "zod";
import { LEAD_ORIGINS, LEAD_SEGMENTS, LEAD_STAGES } from "@/types/dashboard";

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

const strictNumber = z.union([
  z.number().finite(),
  z
    .string()
    .trim()
    .min(1, "Informe um número válido")
    .transform((value) => Number(value))
    .pipe(z.number().finite("Informe um número válido")),
]);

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
  nextAction: z
    .string()
    .trim()
    .max(240)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional(),
  nextActionDueOn: isoDateOnly.nullable().optional(),
});

export const n8nTriggerSchema = z.object({
  event: z.enum(["lead_created", "diagnostic_ready", "automation_retry", "manual_sync"]),
  entityId: z.string().trim().min(1, "Identificador obrigatório").max(120),
  metadata: z
    .record(z.string().max(40), z.union([z.string().max(240), z.number().finite(), z.boolean()]))
    .refine((obj) => Object.keys(obj).length <= 12, "Máximo de 12 campos em metadata")
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type N8nTriggerInput = z.infer<typeof n8nTriggerSchema>;
