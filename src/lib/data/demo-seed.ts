import type {
  Automation,
  AutomationStatus,
  Client,
  Execution,
  LedgerEntry,
  Lead,
  LeadOrigin,
  LeadSegment,
  LeadStage,
  ServiceType,
} from "@/types/dashboard";

/**
 * Demo dataset for a solo-founder AI company in its first-clients phase.
 * Everything is derived from `now`, so "dias parado", overdue actions and
 * month buckets stay realistic and tests stay deterministic.
 * All companies and people are fictional.
 */

const DAY_MS = 86_400_000;

const daysAgo = (now: Date, days: number): string => new Date(now.getTime() - days * DAY_MS).toISOString();
const daysFromNow = (now: Date, days: number): string => new Date(now.getTime() + days * DAY_MS).toISOString();
const toDate = (iso: string): string => iso.slice(0, 10);

// ---------------------------------------------------------------- leads

type LeadSeed = readonly [
  company: string,
  contact: string,
  segment: LeadSegment,
  origin: LeadOrigin,
  stage: LeadStage,
  value: number,
  createdAgo: number,
  diagnosticAgo: number | null,
  proposalAgo: number | null,
  closedAgo: number | null,
  lastContactAgo: number,
  nextAction: string | null,
  dueInDays: number | null,
];

const LEAD_SEEDS: readonly LeadSeed[] = [
  ["Clínica Aurora Odontologia", "Dra. Helena Rocha", "clinica", "indicacao", "fechado", 9500, 168, 160, 154, 150, 20, null, null],
  ["Menezes & Prado Advocacia", "Dr. Rafael Menezes", "escritorio", "linkedin", "fechado", 6800, 140, 132, 126, 120, 12, null, null],
  ["Tempero Certo Distribuidora", "Marcos Tavares", "comercio", "whatsapp", "fechado", 11200, 110, 102, 96, 90, 9, null, null],
  ["Studio Vértice Arquitetura", "Camila Duarte", "servicos", "instagram", "fechado", 3000, 45, 38, 30, 22, 3, null, null],
  ["Clínica Sorriso Pleno", "Dr. Paulo Araújo", "clinica", "google", "proposta", 8400, 30, 24, 10, null, 9, "Enviar proposta revisada", -2],
  ["Contábil Nogueira & Filhos", "Sônia Nogueira", "escritorio", "indicacao", "proposta", 5200, 26, 20, 6, null, 4, "Reunião de fechamento", 2],
  ["Fisio Movimento", "Bruno Leite", "clinica", "instagram", "diagnostico", 4600, 18, 8, null, null, 8, "Agendar devolutiva do diagnóstico", -1],
  ["Pet Care Vila Nova", "Larissa Gomes", "servicos", "whatsapp", "diagnostico", 3800, 14, 5, null, null, 5, "Enviar resumo do diagnóstico", 1],
  ["Auto Peças Ribeiro", "Eduardo Ribeiro", "comercio", "google", "novo", 6000, 5, null, null, null, 5, "Primeira call de qualificação", 0],
  ["Imobiliária Casa Certa", "Fernanda Lopes", "servicos", "linkedin", "novo", 7500, 9, null, null, null, 9, "Retornar contato", -3],
  ["Odonto Prime Centro", "Dr. André Matos", "clinica", "evento", "novo", 5500, 3, null, null, null, 3, "Enviar material institucional", 2],
  ["Alves Contabilidade", "Rita Alves", "escritorio", "indicacao", "novo", 3200, 2, null, null, null, 2, "Agendar diagnóstico", 3],
  ["Loja Bella Casa", "Juliana Prado", "comercio", "instagram", "novo", 2400, 12, null, null, null, 12, "Verificar interesse", -5],
  ["Clínica Vida Plena", "Dr. Roberto Nunes", "clinica", "google", "perdido", 7000, 120, 112, 104, null, 95, null, null],
  ["Mercado Dois Irmãos", "Antônio Silva", "comercio", "whatsapp", "perdido", 4000, 100, 92, null, null, 85, null, null],
  ["Advocacia Torres", "Dra. Beatriz Torres", "escritorio", "linkedin", "perdido", 6000, 75, 70, 62, null, 55, null, null],
  ["Transportadora Rota Sul", "Paulo Fischer", "servicos", "evento", "perdido", 9000, 60, 50, null, null, 40, null, null],
  ["Clínica Dermavida", "Dra. Aline Prado", "clinica", "indicacao", "perdido", 5800, 40, 35, null, null, 28, null, null],
  ["Clínica Sorrir Bem", "Dr. Caio Mendes", "clinica", "indicacao", "perdido", 6500, 85, 80, null, null, 70, null, null],
  ["Studio Fit Pro", "Marina Costa", "servicos", "instagram", "perdido", 2800, 52, null, null, null, 45, null, null],
  ["Distribuidora Norte Frio", "José Barbosa", "comercio", "google", "perdido", 9500, 130, 122, 115, null, 105, null, null],
  ["Consultoria Pinheiro", "Lúcia Pinheiro", "servicos", "linkedin", "perdido", 4200, 155, null, null, null, 140, null, null],
];

function buildLeads(now: Date): Lead[] {
  const at = (days: number | null) => (days === null ? null : daysAgo(now, days));
  return LEAD_SEEDS.map(
    (
      [company, contactName, segment, origin, stage, estimatedValue, created, diagnostic, proposal, closed, lastContact, nextAction, due],
      index,
    ) => ({
      id: `demo-lead-${String(index + 1).padStart(2, "0")}`,
      company,
      contactName,
      segment,
      origin,
      stage,
      estimatedValue,
      createdAt: daysAgo(now, created),
      diagnosticAt: at(diagnostic),
      proposalAt: at(proposal),
      closedAt: at(closed),
      lastContactAt: daysAgo(now, lastContact),
      nextAction,
      nextActionDueOn: due === null ? null : toDate(daysFromNow(now, due)),
    }),
  );
}

// -------------------------------------------------------------- clients

interface ClientSeed {
  id: string;
  company: string;
  service: ServiceType;
  status: Client["status"];
  startedAgo: number;
  monthlyHoursSaved: number;
  hourlyCost: number;
  monthlyRecurring: number;
  projectFee: number;
  caseContext: string;
  caseAutomation: string;
  caseResult: string;
}

const CLIENT_SEEDS: readonly ClientSeed[] = [
  {
    id: "demo-client-1",
    company: "Clínica Aurora Odontologia",
    service: "agente_ia",
    status: "ativo",
    startedAgo: 150,
    monthlyHoursSaved: 62,
    hourlyCost: 45,
    monthlyRecurring: 1800,
    projectFee: 9500,
    caseContext: "A recepção gastava horas por dia confirmando consultas e respondendo as mesmas dúvidas no WhatsApp.",
    caseAutomation: "Agente de IA no WhatsApp para triagem, agendamento e confirmação de consultas.",
    caseResult: "62 horas por mês devolvidas à recepção.",
  },
  {
    id: "demo-client-2",
    company: "Menezes & Prado Advocacia",
    service: "automacao",
    status: "ativo",
    startedAgo: 120,
    monthlyHoursSaved: 38,
    hourlyCost: 60,
    monthlyRecurring: 1500,
    projectFee: 6800,
    caseContext: "Novos contatos chegavam por e-mail e telefone e eram digitados à mão no CRM e na agenda.",
    caseAutomation: "Fluxo n8n que cadastra o contato no CRM, cria o compromisso na agenda e avisa o advogado responsável.",
    caseResult: "38 horas por mês sem digitação manual.",
  },
  {
    id: "demo-client-3",
    company: "Tempero Certo Distribuidora",
    service: "crm",
    status: "ativo",
    startedAgo: 90,
    monthlyHoursSaved: 45,
    hourlyCost: 38,
    monthlyRecurring: 2200,
    projectFee: 11200,
    caseContext: "Orçamentos enviados por WhatsApp ficavam sem retorno porque ninguém acompanhava os prazos.",
    caseAutomation: "CRM com pipeline de orçamentos e follow-up automático em 2, 5 e 10 dias.",
    caseResult: "45 horas por mês de acompanhamento manual eliminadas.",
  },
  {
    id: "demo-client-4",
    company: "Studio Vértice Arquitetura",
    service: "automacao",
    status: "onboarding",
    startedAgo: 22,
    monthlyHoursSaved: 12,
    hourlyCost: 70,
    monthlyRecurring: 0,
    projectFee: 3000,
    caseContext: "Briefings de clientes chegavam em formatos diferentes e precisavam ser reorganizados à mão.",
    caseAutomation: "Formulário de briefing integrado a pasta de projeto e tarefas, via n8n.",
    caseResult: "12 horas por mês estimadas em implantação.",
  },
];

function buildClients(now: Date): Client[] {
  return CLIENT_SEEDS.map((seed) => ({
    id: seed.id,
    company: seed.company,
    service: seed.service,
    status: seed.status,
    startedOn: toDate(daysAgo(now, seed.startedAgo)),
    monthlyHoursSaved: seed.monthlyHoursSaved,
    hourlyCost: seed.hourlyCost,
    monthlyRecurring: seed.monthlyRecurring,
    caseContext: seed.caseContext,
    caseAutomation: seed.caseAutomation,
    caseResult: seed.caseResult,
  }));
}

// ----------------------------------------------------------- automations

interface AutomationSeed {
  id: string;
  clientId: string | null;
  name: string;
  status: AutomationStatus;
  perDay: number;
  successRate: number;
  avgMs: number;
  /** Days with no executions at the tail (paused flows). */
  silentDays: number;
  /** Leading executions forced to fail (flows currently in error). */
  failingRecently: number;
}

const AUTOMATION_SEEDS: readonly AutomationSeed[] = [
  { id: "demo-auto-1", clientId: "demo-client-1", name: "Triagem de atendimento no WhatsApp", status: "ativa", perDay: 8, successRate: 0.985, avgMs: 3200, silentDays: 0, failingRecently: 0 },
  { id: "demo-auto-2", clientId: "demo-client-1", name: "Confirmação automática de consultas", status: "ativa", perDay: 4, successRate: 0.99, avgMs: 1400, silentDays: 0, failingRecently: 0 },
  { id: "demo-auto-3", clientId: "demo-client-2", name: "Novo contato → CRM e agenda", status: "ativa", perDay: 3, successRate: 0.97, avgMs: 2100, silentDays: 0, failingRecently: 0 },
  { id: "demo-auto-4", clientId: "demo-client-2", name: "Resumo diário de prazos processuais", status: "erro", perDay: 2, successRate: 0.9, avgMs: 5200, silentDays: 0, failingRecently: 6 },
  { id: "demo-auto-5", clientId: "demo-client-3", name: "Follow-up automático de orçamentos", status: "ativa", perDay: 2, successRate: 0.96, avgMs: 1800, silentDays: 0, failingRecently: 0 },
  { id: "demo-auto-6", clientId: "demo-client-3", name: "Sincronização de estoque → planilha", status: "pausada", perDay: 3, successRate: 0.98, avgMs: 4100, silentDays: 12, failingRecently: 0 },
  { id: "demo-auto-7", clientId: null, name: "Qualificação de leads da Impacto Real", status: "ativa", perDay: 4, successRate: 0.98, avgMs: 2600, silentDays: 0, failingRecently: 0 },
];

const ERROR_MESSAGES = [
  "Timeout ao chamar a API do serviço externo",
  "Credencial expirada na integração com a agenda",
  "Campo obrigatório ausente no payload do webhook",
] as const;

/** Small deterministic PRNG so the demo data never changes between runs. */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EXECUTION_WINDOW_DAYS = 30;

function buildExecutions(now: Date): Execution[] {
  const executions: Execution[] = [];
  AUTOMATION_SEEDS.forEach((seed, seedIndex) => {
    const random = mulberry32(1000 + seedIndex);
    let forcedFailures = seed.failingRecently;
    // Walk from the most recent day backwards so forced failures are the latest runs.
    for (let day = seed.silentDays; day < EXECUTION_WINDOW_DAYS; day += 1) {
      for (let run = 0; run < seed.perDay; run += 1) {
        const minutesIntoDay = Math.floor(((run + random() * 0.8) / seed.perDay) * 1440);
        const startedMs = now.getTime() - day * DAY_MS - minutesIntoDay * 60_000;
        if (startedMs > now.getTime()) continue;
        const failed = forcedFailures > 0 || random() > seed.successRate;
        if (forcedFailures > 0) forcedFailures -= 1;
        executions.push({
          id: `demo-exec-${seed.id.split("-").pop()}-${day}-${run}`,
          automationId: seed.id,
          status: failed ? "erro" : "sucesso",
          startedAt: new Date(startedMs).toISOString(),
          durationMs: Math.round(seed.avgMs * (0.7 + random() * 0.6)),
          errorMessage: failed ? ERROR_MESSAGES[Math.floor(random() * ERROR_MESSAGES.length)] : null,
        });
      }
    }
  });
  return executions.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function buildAutomations(): Automation[] {
  return AUTOMATION_SEEDS.map((seed) => ({
    id: seed.id,
    clientId: seed.clientId,
    name: seed.name,
    status: seed.status,
    n8nWorkflowId: `wf_${seed.id.split("-").pop()}`,
  }));
}

// --------------------------------------------------------------- ledger

const SERVICE_LABEL: Record<ServiceType, string> = {
  automacao: "automação n8n",
  agente_ia: "agente de IA",
  crm: "implantação de CRM",
};

const AI_API_COSTS = [420, 510, 560, 610, 690, 640] as const;
const LEDGER_MONTHS = 6;

function buildLedger(now: Date): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  const clients = buildClients(now);
  const seedById = new Map(CLIENT_SEEDS.map((seed) => [seed.id, seed]));
  const push = (entry: Omit<LedgerEntry, "id">) => {
    if (new Date(`${entry.occurredOn}T12:00:00Z`).getTime() > now.getTime()) return;
    entries.push({ ...entry, id: `demo-ledger-${String(entries.length + 1).padStart(3, "0")}` });
  };

  for (const client of clients) {
    const seed = seedById.get(client.id);
    if (!seed) continue;
    push({
      clientId: client.id,
      type: "receita_projeto",
      description: `Projeto de ${SERVICE_LABEL[client.service]} — ${client.company}`,
      category: "Projeto",
      amount: seed.projectFee,
      occurredOn: client.startedOn,
    });
  }

  for (let offset = LEDGER_MONTHS - 1; offset >= 0; offset -= 1) {
    const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const iso = (day: number) => toDate(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), day)).toISOString());
    const monthStart = iso(1);

    for (const client of clients) {
      if (client.monthlyRecurring <= 0) continue;
      const startedMonth = `${client.startedOn.slice(0, 7)}-01`;
      if (monthStart <= startedMonth) continue; // recurring starts the month after kickoff
      push({
        clientId: client.id,
        type: "receita_recorrente",
        description: `Mensalidade de operação — ${client.company}`,
        category: "Recorrência",
        amount: client.monthlyRecurring,
        occurredOn: iso(5),
      });
    }

    const apiCost = AI_API_COSTS[LEDGER_MONTHS - 1 - offset];
    push({ clientId: null, type: "custo", description: "Hospedagem do n8n e banco de dados", category: "Infraestrutura", amount: 380, occurredOn: iso(10) });
    push({ clientId: null, type: "custo", description: "Consumo de APIs de IA", category: "Ferramentas de IA", amount: apiCost, occurredOn: iso(12) });
    push({ clientId: null, type: "custo", description: "Contabilidade", category: "Administrativo", amount: 350, occurredOn: iso(15) });
  }

  return entries.sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
}

// --------------------------------------------------------------- public

export interface DemoData {
  leads: Lead[];
  clients: Client[];
  automations: Automation[];
  executions: Execution[];
  ledger: LedgerEntry[];
}

export function buildDemoData(now: Date = new Date()): DemoData {
  return {
    leads: buildLeads(now),
    clients: buildClients(now),
    automations: buildAutomations(),
    executions: buildExecutions(now),
    ledger: buildLedger(now),
  };
}
