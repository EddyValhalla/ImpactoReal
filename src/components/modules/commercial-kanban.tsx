"use client";

import { useState } from "react";
import { AlertTriangle, GripVertical, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { formatCurrency, ORIGIN_LABELS, STAGE_LABELS } from "@/lib/format";
import type { EnrichedLead } from "@/lib/metrics";
import { LEAD_STAGES, type Lead, type LeadStage } from "@/types/dashboard";

interface CommercialKanbanProps {
  leads: EnrichedLead[];
  movingLeadId: string | null;
  onMoveStage: (leadId: string, nextStage: LeadStage) => Promise<void>;
  onEditLead: (lead: Lead) => void;
}

export function CommercialKanban({
  leads,
  movingLeadId,
  onMoveStage,
  onEditLead,
}: CommercialKanbanProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<LeadStage | null>(null);

  async function handleDrop(stage: LeadStage) {
    const id = draggingId;
    setDraggingId(null);
    setOverStage(null);
    if (!id) return;
    const current = leads.find((item) => item.id === id);
    if (!current || current.stage === stage) return;
    await onMoveStage(id, stage);
  }

  return (
    <div
      aria-label="Pipeline kanban de leads"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5"
    >
      {LEAD_STAGES.map((stage) => {
        const columnLeads = leads.filter((lead) => lead.stage === stage);
        const totalValue = columnLeads.reduce((sum, lead) => sum + lead.estimatedValue, 0);
        const isDropTarget = overStage === stage;

        return (
          <section
            key={stage}
            aria-label={`Coluna ${STAGE_LABELS[stage]}`}
            onDragOver={(event) => {
              event.preventDefault();
              if (overStage !== stage) setOverStage(stage);
            }}
            onDragLeave={() => {
              if (overStage === stage) setOverStage(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              void handleDrop(stage);
            }}
            className={cn(
              "flex min-h-[260px] flex-col rounded-card border bg-graphite p-3 transition-colors duration-150",
              isDropTarget ? "border-lime bg-surface" : "border-line",
            )}
          >
            <header className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2.5">
              <div>
                <h3 className="ir-label text-fg">{STAGE_LABELS[stage]}</h3>
                <p className="mt-0.5 text-12 text-muted tabular-nums">{formatCurrency(totalValue)}</p>
              </div>
              <Badge tone="neutral">{columnLeads.length}</Badge>
            </header>

            {columnLeads.length === 0 ? (
              <p className="flex flex-1 items-center justify-center rounded-control border border-dashed border-line p-4 text-center text-12 text-muted">
                Arraste um lead para cá
              </p>
            ) : (
              <ul className="space-y-2.5">
                {columnLeads.map((lead) => {
                  const isMoving = movingLeadId === lead.id;
                  return (
                    <li
                      key={lead.id}
                      draggable={!isMoving}
                      onDragStart={(event) => {
                        setDraggingId(lead.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", lead.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOverStage(null);
                      }}
                      className={cn(
                        "space-y-2.5 rounded-control border border-line bg-surface p-3 shadow-card transition-[border-color,opacity] duration-150 hover:border-chumbo",
                        lead.isStalled && "border-l-2 border-l-danger",
                        (draggingId === lead.id || isMoving) && "opacity-60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-1.5">
                          <GripVertical
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 cursor-grab text-muted"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-14 font-semibold text-fg">{lead.company}</p>
                            <p className="truncate text-12 text-muted">{lead.contactName}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Editar ${lead.company}`}
                          onClick={() => onEditLead(lead)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface-2 hover:text-fg"
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-12">
                        <span className="font-semibold text-fg tabular-nums">
                          {formatCurrency(lead.estimatedValue)}
                        </span>
                        <span className="text-muted">{ORIGIN_LABELS[lead.origin]}</span>
                      </div>

                      {lead.isStalled && (
                        <div>
                          <Badge tone="danger">
                            <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                            Parado {lead.daysStalled}d
                          </Badge>
                        </div>
                      )}

                      {/* Keyboard-accessible stage switcher */}
                      <Select
                        aria-label={`Mover etapa de ${lead.company}`}
                        value={lead.stage}
                        disabled={isMoving}
                        onChange={(event) => void onMoveStage(lead.id, event.target.value as LeadStage)}
                        className="h-8 w-full text-12"
                      >
                        {LEAD_STAGES.map((option) => (
                          <option key={option} value={option}>
                            {STAGE_LABELS[option]}
                          </option>
                        ))}
                      </Select>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
