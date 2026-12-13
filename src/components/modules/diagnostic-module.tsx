"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Printer,
  Send,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { StateView } from "@/components/ui/state-view";
import { cn } from "@/lib/cn";
import {
  formatCurrency,
  formatDateBR,
  formatHours,
  formatNumber,
  SEGMENT_LABELS,
  STAGE_LABELS,
} from "@/lib/format";
import { buildDiagnosticDecks, type DiagnosticDeck } from "@/lib/metrics";
import { BRAND_SLOGAN } from "@/lib/navigation";
import type { DashboardSnapshot } from "@/types/dashboard";

interface DiagnosticModuleProps {
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
}

const SLIDE_TITLES = [
  "Diagnóstico",
  "Onde o time perde tempo",
  "O que propomos automatizar",
  "Resultado no 1º trimestre",
  "Piloto de 30 dias",
] as const;

const PILOT_WEEKS = [
  {
    week: "Semana 1",
    title: "Mapeamento e acessos",
    detail: "Validação dos fluxos prioritários, credenciais e regras de negócio com o time.",
  },
  {
    week: "Semana 2",
    title: "Construção e integração",
    detail: "Implementação das automações no n8n, agentes de IA e integrações com o CRM/agenda.",
  },
  {
    week: "Semana 3",
    title: "Operação assistida",
    detail: "Testes com casos reais, ajustes finos nas mensagens e treinamento prático da equipe.",
  },
  {
    week: "Semana 4",
    title: "Produção e medição",
    detail: "Fluxos rodando em produção com monitoramento de falhas e relatório de horas devolvidas.",
  },
] as const;

function SlideContent({ slideIndex, deck }: { slideIndex: number; deck: DiagnosticDeck }) {
  const totalManualHours = deck.bottlenecks.reduce((sum, item) => sum + item.hoursPerMonth, 0);
  const totalManualCost = deck.bottlenecks.reduce((sum, item) => sum + item.monthlyCost, 0);
  const totalSavedHours = deck.proposals.reduce((sum, item) => sum + item.hoursSavedPerMonth, 0);
  const totalSavedCost = deck.proposals.reduce((sum, item) => sum + item.monthlySavings, 0);

  if (slideIndex === 0) {
    return (
      <div className="flex min-h-[420px] flex-col justify-between gap-8 p-8 md:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Logo />
          <Badge tone="neutral">{SEGMENT_LABELS[deck.segment]}</Badge>
        </div>

        <div className="max-w-2xl space-y-4">
          <SectionLabel>Diagnóstico operacional de IA e automação</SectionLabel>
          <h2 className="text-32 font-bold leading-tight tracking-[-0.03em] text-fg md:text-44">
            {deck.company}
          </h2>
          <p className="text-16 text-muted">
            Preparado para <strong className="font-semibold text-fg">{deck.contactName}</strong> em{" "}
            <span className="tabular-nums">{formatDateBR(deck.diagnosticDate)}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="ir-label">{BRAND_SLOGAN}</p>
          <span className="text-13 text-muted tabular-nums">Etapa atual: {STAGE_LABELS[deck.stage]}</span>
        </div>
      </div>
    );
  }

  if (slideIndex === 1) {
    return (
      <div className="flex min-h-[420px] flex-col justify-between gap-6 p-8 md:p-12">
        <div className="space-y-2">
          <SectionLabel>Slide 02 · Gargalos atuais</SectionLabel>
          <h2 className="text-24 font-bold tracking-[-0.03em] md:text-32">
            Onde o time perde tempo hoje
          </h2>
        </div>

        <div className="space-y-3">
          {deck.bottlenecks.map((item) => (
            <div
              key={item.task}
              className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-graphite px-5 py-4"
            >
              <p className="max-w-xl text-16 font-medium text-fg">{item.task}</p>
              <div className="flex items-baseline gap-5 tabular-nums">
                <span className="text-20 font-bold text-fg">{formatHours(item.hoursPerMonth)}/mês</span>
                <span className="text-14 text-muted">{formatCurrency(item.monthlyCost)}/mês</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <span className="text-14 text-muted">
            Base de referência: {formatCurrency(deck.hourlyCostReference)}/hora operacional
          </span>
          <p className="text-20 font-bold tracking-[-0.02em] text-danger tabular-nums">
            Total manual: {formatHours(totalManualHours)}/mês ({formatCurrency(totalManualCost)})
          </p>
        </div>
      </div>
    );
  }

  if (slideIndex === 2) {
    return (
      <div className="flex min-h-[420px] flex-col justify-between gap-6 p-8 md:p-12">
        <div className="space-y-2">
          <SectionLabel>Slide 03 · Arquitetura proposta</SectionLabel>
          <h2 className="text-24 font-bold tracking-[-0.03em] md:text-32">
            O que propomos automatizar
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {deck.proposals.map((item, idx) => (
            <div
              key={item.title}
              className="flex flex-col justify-between gap-4 rounded-card border border-line bg-graphite p-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="ir-label">0{idx + 1}</span>
                  <Badge tone="neutral">{item.tool}</Badge>
                </div>
                <h3 className="text-16 font-bold leading-snug text-fg">{item.title}</h3>
              </div>

              <div className="border-t border-line pt-3 tabular-nums">
                <p className="text-24 font-bold text-positive">{formatHours(item.hoursSavedPerMonth)}/mês</p>
                <p className="mt-0.5 text-13 text-muted">{formatCurrency(item.monthlySavings)}/mês estimados</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <span className="text-14 text-muted">Impacto mensal estimado com taxa conservadora de 80%</span>
          <p className="text-20 font-bold tracking-[-0.02em] text-fg tabular-nums">
            {formatHours(totalSavedHours)}/mês · {formatCurrency(totalSavedCost)}/mês
          </p>
        </div>
      </div>
    );
  }

  if (slideIndex === 3) {
    return (
      <div className="flex min-h-[420px] flex-col justify-between gap-8 p-8 md:p-12">
        <div className="space-y-2">
          <SectionLabel>Slide 04 · Projeção conservadora</SectionLabel>
          <h2 className="text-24 font-bold tracking-[-0.03em] md:text-32">
            Resultado esperado no primeiro trimestre
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-card border border-line bg-graphite p-6">
            <SectionLabel>Horas devolvidas (90 dias)</SectionLabel>
            <p className="mt-3 text-44 font-bold leading-none tracking-[-0.04em] text-lime tabular-nums">
              {formatHours(deck.quarter.hoursSaved)}
            </p>
            <p className="mt-3 text-13 text-muted">Tempo operacional liberado para atendimento e vendas.</p>
          </div>

          <div className="rounded-card border border-line bg-graphite p-6">
            <SectionLabel>Economia estimada (90 dias)</SectionLabel>
            <p className="mt-3 text-44 font-bold leading-none tracking-[-0.04em] text-fg tabular-nums">
              {formatCurrency(deck.quarter.financialSavings)}
            </p>
            <p className="mt-3 text-13 text-muted">Valor equivalente em horas produtivas recuperadas.</p>
          </div>

          <div className="rounded-card border border-line bg-graphite p-6">
            <SectionLabel>Tempo de retorno</SectionLabel>
            <p className="mt-3 text-44 font-bold leading-none tracking-[-0.04em] text-positive tabular-nums">
              {formatNumber(deck.quarter.paybackMonths)}m
            </p>
            <p className="mt-3 text-13 text-muted">
              Sobre investimento estimado de {formatCurrency(deck.estimatedInvestment)}.
            </p>
          </div>
        </div>

        <div className="border-t border-line pt-5 text-13 text-muted">
          Projeção baseada nos processos levantados de <strong className="text-fg">{deck.company}</strong>.
        </div>
      </div>
    );
  }

  // Slide 5 — Next step: 30-day pilot
  return (
    <div className="flex min-h-[420px] flex-col justify-between gap-6 p-8 md:p-12">
      <div className="space-y-2">
        <SectionLabel>Slide 05 · Próximo passo</SectionLabel>
        <h2 className="text-24 font-bold tracking-[-0.03em] md:text-32">Piloto de 30 dias</h2>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {PILOT_WEEKS.map((step) => (
          <div key={step.week} className="space-y-2 rounded-card border border-line bg-graphite p-4">
            <span className="ir-label">{step.week}</span>
            <h3 className="text-16 font-bold text-fg">{step.title}</h3>
            <p className="text-13 leading-relaxed text-muted">{step.detail}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <div>
          <p className="text-13 text-muted">Investimento estimado do piloto</p>
          <p className="text-24 font-bold tracking-[-0.02em] text-fg tabular-nums">
            {formatCurrency(deck.estimatedInvestment)}
          </p>
        </div>
        <p className="ir-label">{BRAND_SLOGAN}</p>
      </div>
    </div>
  );
}

export function DiagnosticModule({ snapshot, onRefresh }: DiagnosticModuleProps) {
  const decks = useMemo(() => buildDiagnosticDecks(snapshot), [snapshot]);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(decks[0]?.leadId ?? "");
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sendingWebhook, setSendingWebhook] = useState(false);
  const [webhookMessage, setWebhookMessage] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const activeDeck = useMemo(
    () => decks.find((item) => item.leadId === selectedLeadId) ?? decks[0] ?? null,
    [decks, selectedLeadId],
  );

  const goPrev = useCallback(() => {
    setSlideIndex((current) => Math.max(0, current - 1));
  }, []);

  const goNext = useCallback(() => {
    setSlideIndex((current) => Math.min(SLIDE_TITLES.length - 1, current + 1));
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev]);

  useEffect(() => {
    function syncFullscreen() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Browser blocked fullscreen request; keep standard view cleanly.
    }
  }

  function handlePrint() {
    window.print();
  }

  async function handleSendToN8n() {
    if (!activeDeck) return;
    setSendingWebhook(true);
    setWebhookMessage(null);
    try {
      const response = await fetch("/api/n8n/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "diagnostic_ready",
          entityId: activeDeck.leadId,
          metadata: { company: activeDeck.company },
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setWebhookMessage(body.error ?? "Webhook n8n indisponível no momento.");
        return;
      }
      setWebhookMessage(`Resumo de ${activeDeck.company} enviado ao n8n.`);
    } catch {
      setWebhookMessage("Falha de conexão ao disparar webhook.");
    } finally {
      setSendingWebhook(false);
    }
  }

  if (!activeDeck) {
    return (
      <StateView
        kind="empty"
        title="Nenhum diagnóstico pronto para apresentação"
        description="Leads nas etapas de Diagnóstico ou Proposta aparecem aqui automaticamente para apresentação ao cliente."
        actionLabel="Atualizar dados"
        onAction={onRefresh}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Presentation controls (hidden when printing PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="diagnostic-client" className="ir-label">
            Cliente
          </label>
          <Select
            id="diagnostic-client"
            aria-label="Selecionar cliente do diagnóstico"
            value={activeDeck.leadId}
            onChange={(event) => {
              setSelectedLeadId(event.target.value);
              setSlideIndex(0);
              setWebhookMessage(null);
            }}
          >
            {decks.map((deck) => (
              <option key={deck.leadId} value={deck.leadId}>
                {deck.company} ({STAGE_LABELS[deck.stage]})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={handleSendToN8n} disabled={sendingWebhook}>
            <Send aria-hidden="true" className="h-4 w-4" />
            <span>{sendingWebhook ? "Enviando..." : "Enviar ao n8n"}</span>
          </Button>
          <Button variant="secondary" onClick={toggleFullscreen}>
            {isFullscreen ? (
              <Minimize2 aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Maximize2 aria-hidden="true" className="h-4 w-4" />
            )}
            <span>{isFullscreen ? "Sair da tela cheia" : "Tela cheia"}</span>
          </Button>
          <Button variant="primary" onClick={handlePrint}>
            <Printer aria-hidden="true" className="h-4 w-4" />
            <span>Imprimir PDF</span>
          </Button>
        </div>
      </div>

      {webhookMessage && (
        <p
          role="status"
          className="rounded-control border border-line bg-surface px-3 py-2 text-13 text-muted print:hidden"
        >
          {webhookMessage}
        </p>
      )}

      {/* Interactive slide stage (screen) */}
      <div
        ref={stageRef}
        className={cn(
          "space-y-4 print:hidden",
          isFullscreen && "flex min-h-dvh flex-col justify-center bg-void p-6 md:p-12",
        )}
      >
        <Card
          id="diagnostic-slide-panel"
          role="tabpanel"
          aria-label={`Slide ${slideIndex + 1}: ${SLIDE_TITLES[slideIndex]}`}
          className="overflow-hidden border-line bg-surface"
        >
          <SlideContent slideIndex={slideIndex} deck={activeDeck} />
        </Card>

        {/* Keyboard & button navigation bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={goPrev}
              disabled={slideIndex === 0}
              aria-label="Slide anterior"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              <span>Anterior</span>
            </Button>
            <Button
              variant="secondary"
              onClick={goNext}
              disabled={slideIndex === SLIDE_TITLES.length - 1}
              aria-label="Próximo slide"
            >
              <span>Próximo</span>
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1" role="tablist" aria-label="Etapas do diagnóstico">
            {SLIDE_TITLES.map((title, idx) => {
              const active = idx === slideIndex;
              return (
                <button
                  key={title}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="diagnostic-slide-panel"
                  aria-label={`Slide ${idx + 1}: ${title}`}
                  onClick={() => setSlideIndex(idx)}
                  className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-pill"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2 rounded-pill transition-all duration-150",
                      active ? "w-6 bg-fg" : "w-2 bg-chumbo hover:bg-muted",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <p className="text-12 text-muted tabular-nums">
            Slide {slideIndex + 1} de {SLIDE_TITLES.length} · use ← → no teclado
          </p>
        </div>
      </div>

      {/* Print-only deck: renders all 5 slides cleanly, 1 per page for PDF export */}
      <div className="hidden print:block">
        {SLIDE_TITLES.map((title, idx) => (
          <section key={title} className="ir-print-slide rounded-card border border-line bg-surface">
            <SlideContent slideIndex={idx} deck={activeDeck} />
          </section>
        ))}
      </div>
    </div>
  );
}
