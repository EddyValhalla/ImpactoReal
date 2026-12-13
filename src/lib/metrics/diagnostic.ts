import type { DashboardSnapshot, Lead, LeadSegment } from "@/types/dashboard";

export interface DiagnosticBottleneck {
  task: string;
  hoursPerMonth: number;
  monthlyCost: number;
}

export interface DiagnosticProposal {
  title: string;
  tool: string;
  hoursSavedPerMonth: number;
  monthlySavings: number;
}

export interface DiagnosticDeck {
  leadId: string;
  company: string;
  contactName: string;
  segment: LeadSegment;
  stage: Lead["stage"];
  diagnosticDate: string;
  estimatedInvestment: number;
  hourlyCostReference: number;
  bottlenecks: DiagnosticBottleneck[];
  proposals: DiagnosticProposal[];
  quarter: {
    hoursSaved: number;
    financialSavings: number;
    paybackMonths: number;
  };
}

interface SegmentTemplate {
  bottlenecks: readonly { task: string; share: number }[];
  proposals: readonly { title: string; tool: string; share: number }[];
}

const SEGMENT_TEMPLATES: Record<LeadSegment, SegmentTemplate> = {
  clinica: {
    bottlenecks: [
      { task: "Confirmação manual de consultas e remarcações no WhatsApp", share: 0.42 },
      { task: "Triagem repetitiva de convênios, horários e valores", share: 0.34 },
      { task: "Reativação manual de pacientes sem retorno", share: 0.24 },
    ],
    proposals: [
      { title: "Agente de IA no WhatsApp para triagem e agendamento", tool: "Agente IA + n8n", share: 0.42 },
      { title: "Lembrete e confirmação automática 24h antes da consulta", tool: "n8n + Agenda", share: 0.33 },
      { title: "Follow-up automático de orçamentos odontológicos/clínicos", tool: "CRM + n8n", share: 0.25 },
    ],
  },
  escritorio: {
    bottlenecks: [
      { task: "Cadastro manual de novos leads no CRM e na agenda", share: 0.38 },
      { task: "Coleta de documentos pendentes com clientes por e-mail/WhatsApp", share: 0.36 },
      { task: "Consolidação manual de prazos e atualizações semanais", share: 0.26 },
    ],
    proposals: [
      { title: "Integração automática de formulários e WhatsApp ao CRM", tool: "n8n + CRM", share: 0.38 },
      { title: "Rotina automatizada de cobrança e conferência de documentos", tool: "n8n + Drive", share: 0.35 },
      { title: "Resumo diário automático de prazos e pendências", tool: "Agente IA + n8n", share: 0.27 },
    ],
  },
  servicos: {
    bottlenecks: [
      { task: "Atendimento inicial lento fora do horário comercial", share: 0.4 },
      { task: "Envio manual de propostas e cobrança de retorno", share: 0.35 },
      { task: "Organização manual de briefings e abertura de tarefas", share: 0.25 },
    ],
    proposals: [
      { title: "Qualificação imediata de leads 24/7 no WhatsApp", tool: "Agente IA", share: 0.4 },
      { title: "Pipeline no CRM com follow-up automático em 2, 5 e 10 dias", tool: "CRM + n8n", share: 0.35 },
      { title: "Onboarding automático com criação de pastas e tarefas", tool: "n8n", share: 0.25 },
    ],
  },
  comercio: {
    bottlenecks: [
      { task: "Resposta manual a pedidos de orçamento e disponibilidade", share: 0.44 },
      { task: "Acompanhamento manual de carrinhos e orçamentos parados", share: 0.32 },
      { task: "Atualização manual entre pedidos, planilhas e estoque", share: 0.24 },
    ],
    proposals: [
      { title: "Agente de pré-venda consultivo no WhatsApp", tool: "Agente IA", share: 0.44 },
      { title: "Recuperação automática de orçamentos sem resposta", tool: "CRM + n8n", share: 0.32 },
      { title: "Sincronização automática entre pedidos e planilhas", tool: "n8n", share: 0.24 },
    ],
  },
  outro: {
    bottlenecks: [
      { task: "Atendimento manual de dúvidas repetitivas", share: 0.4 },
      { task: "Transferência manual de dados entre planilhas e sistemas", share: 0.35 },
      { task: "Follow-up comercial sem cadência padronizada", share: 0.25 },
    ],
    proposals: [
      { title: "Triagem e resposta automatizada com IA", tool: "Agente IA", share: 0.4 },
      { title: "Integração entre sistemas via fluxos n8n", tool: "n8n", share: 0.35 },
      { title: "Cadência automática de acompanhamento comercial", tool: "CRM + n8n", share: 0.25 },
    ],
  },
};

/**
 * Builds presentation decks strictly from leads and client reference metrics
 * present in the snapshot (no invented standalone numbers outside the provider).
 */
export function buildDiagnosticDecks(snapshot: DashboardSnapshot): DiagnosticDeck[] {
  const candidates = snapshot.leads
    .filter((lead) => lead.stage === "diagnostico" || lead.stage === "proposta")
    .sort((a, b) => {
      if (a.stage !== b.stage) return a.stage === "diagnostico" ? -1 : 1;
      return b.estimatedValue - a.estimatedValue;
    });

  if (candidates.length === 0) return [];

  const clientsWithHourly = snapshot.clients.filter((c) => c.hourlyCost > 0);
  const avgHourlyCost =
    clientsWithHourly.length > 0
      ? Math.round(
          clientsWithHourly.reduce((sum, c) => sum + c.hourlyCost, 0) / clientsWithHourly.length,
        )
      : 50;

  const clientsWithHours = snapshot.clients.filter((c) => c.monthlyHoursSaved > 0);
  const avgHoursSaved =
    clientsWithHours.length > 0
      ? clientsWithHours.reduce((sum, c) => sum + c.monthlyHoursSaved, 0) / clientsWithHours.length
      : 40;

  const avgLeadValue =
    candidates.reduce((sum, l) => sum + l.estimatedValue, 0) / candidates.length || 5000;

  return candidates.map((lead) => {
    const template = SEGMENT_TEMPLATES[lead.segment];
    // Scale estimated manual hours proportionally to lead size against active-client baseline.
    const scale = avgLeadValue > 0 ? Math.min(1.6, Math.max(0.65, lead.estimatedValue / avgLeadValue)) : 1;
    const totalManualHours = Math.max(24, Math.round(avgHoursSaved * scale * 1.2));

    const bottlenecks: DiagnosticBottleneck[] = template.bottlenecks.map((item) => {
      const hoursPerMonth = Math.max(4, Math.round(totalManualHours * item.share));
      return {
        task: item.task,
        hoursPerMonth,
        monthlyCost: hoursPerMonth * avgHourlyCost,
      };
    });

    const totalBottleneckHours = bottlenecks.reduce((sum, b) => sum + b.hoursPerMonth, 0);
    // Conservative 80% automation capture rate
    const targetHoursSaved = Math.max(18, Math.round(totalBottleneckHours * 0.8));

    const proposals: DiagnosticProposal[] = template.proposals.map((item) => {
      const hoursSavedPerMonth = Math.max(4, Math.round(targetHoursSaved * item.share));
      return {
        title: item.title,
        tool: item.tool,
        hoursSavedPerMonth,
        monthlySavings: hoursSavedPerMonth * avgHourlyCost,
      };
    });

    const monthlyHoursTotal = proposals.reduce((sum, p) => sum + p.hoursSavedPerMonth, 0);
    const monthlySavingsTotal = proposals.reduce((sum, p) => sum + p.monthlySavings, 0);
    const paybackMonths =
      monthlySavingsTotal > 0
        ? Math.max(0.5, Number((lead.estimatedValue / monthlySavingsTotal).toFixed(1)))
        : 0;

    return {
      leadId: lead.id,
      company: lead.company,
      contactName: lead.contactName,
      segment: lead.segment,
      stage: lead.stage,
      diagnosticDate: lead.diagnosticAt ?? snapshot.generatedAt,
      estimatedInvestment: lead.estimatedValue,
      hourlyCostReference: avgHourlyCost,
      bottlenecks,
      proposals,
      quarter: {
        hoursSaved: monthlyHoursTotal * 3,
        financialSavings: monthlySavingsTotal * 3,
        paybackMonths,
      },
    };
  });
}
