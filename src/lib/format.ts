import type {
  AutomationStatus,
  ClientStatus,
  EntryType,
  ExecutionStatus,
  LeadOrigin,
  LeadSegment,
  LeadStage,
  ServiceType,
} from "@/types/dashboard";

const BRL_INTEGER = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const BRL_DECIMALS = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const NUMBER_BR = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});

const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

export function formatCurrency(value: number, withCents = false): string {
  if (!Number.isFinite(value)) return BRL_INTEGER.format(0);
  return withCents ? BRL_DECIMALS.format(value) : BRL_INTEGER.format(Math.round(value));
}

export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return "R$ 0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}R$ ${NUMBER_BR.format(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}R$ ${NUMBER_BR.format(abs / 1_000)}k`;
  }
  return formatCurrency(value);
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0%";
  const formatted = value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${formatted}%`;
}

export function formatSignedPercent(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatPercent(value, decimals)}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return NUMBER_BR.format(value);
}

export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return "0h";
  return `${NUMBER_BR.format(hours)}h`;
}

export function formatDurationMs(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs < 0) return "0ms";
  if (durationMs < 1000) return `${Math.round(durationMs)}ms`;
  return `${(durationMs / 1000).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}s`;
}

/** Formats YYYY-MM-DD or ISO timestamp as DD/MM/AAAA without timezone shift on date-only strings. */
export function formatDateBR(iso: string | null): string {
  if (!iso) return "—";
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) {
    return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTimeBR(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

/** Converts "YYYY-MM" to "dez/26" in pt-BR. */
export function formatMonthShort(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  const monthIdx = Number(match[2]) - 1;
  const label = MONTHS_PT[monthIdx];
  if (!label) return yearMonth;
  return `${label}/${match[1].slice(2)}`;
}

export const STAGE_LABELS: Record<LeadStage, string> = {
  novo: "Novo",
  diagnostico: "Diagnóstico",
  proposta: "Proposta",
  fechado: "Fechado",
  perdido: "Perdido",
};

export const ORIGIN_LABELS: Record<LeadOrigin, string> = {
  indicacao: "Indicação",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  google: "Google",
  whatsapp: "WhatsApp",
  evento: "Evento",
  outro: "Outro",
};

export const SEGMENT_LABELS: Record<LeadSegment, string> = {
  clinica: "Clínica",
  escritorio: "Escritório",
  servicos: "Serviços",
  comercio: "Comércio",
  outro: "Outro",
};

export const SERVICE_LABELS: Record<ServiceType, string> = {
  automacao: "Automação n8n",
  agente_ia: "Agente de IA",
  crm: "Implantação de CRM",
};

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  onboarding: "Onboarding",
  ativo: "Ativo",
  pausado: "Pausado",
  concluido: "Concluído",
};

export const AUTOMATION_STATUS_LABELS: Record<AutomationStatus, string> = {
  ativa: "Ativa",
  pausada: "Pausada",
  erro: "Erro",
};

export const EXECUTION_STATUS_LABELS: Record<ExecutionStatus, string> = {
  sucesso: "Sucesso",
  erro: "Erro",
};

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  receita_recorrente: "Recorrente",
  receita_projeto: "Projeto",
  custo: "Custo",
};
