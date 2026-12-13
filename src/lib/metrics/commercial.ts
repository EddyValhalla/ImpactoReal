import { ORIGIN_LABELS, SEGMENT_LABELS, STAGE_LABELS } from "@/lib/format";
import { daysSince } from "@/lib/metrics/date-helpers";
import {
  LEAD_ORIGINS,
  LEAD_SEGMENTS,
  LEAD_STAGES,
  type DashboardSnapshot,
  type Lead,
  type LeadOrigin,
  type LeadSegment,
  type LeadStage,
} from "@/types/dashboard";

export const STALLED_THRESHOLD_DAYS = 7;

export interface EnrichedLead extends Lead {
  daysStalled: number;
  isStalled: boolean;
}

export interface StageSummary {
  stage: LeadStage;
  label: string;
  count: number;
  totalValue: number;
}

export interface OriginBreakdown {
  origin: LeadOrigin;
  label: string;
  count: number;
  totalValue: number;
}

export interface SegmentBreakdown {
  segment: LeadSegment;
  label: string;
  count: number;
  share: number;
}

export interface CommercialMetrics {
  stageSummary: StageSummary[];
  openPipelineValue: number;
  stalledCount: number;
  leads: EnrichedLead[];
  byOrigin: OriginBreakdown[];
  bySegment: SegmentBreakdown[];
}

export function computeCommercialMetrics(
  snapshot: DashboardSnapshot,
  now: Date = new Date(),
): CommercialMetrics {
  const leads: EnrichedLead[] = snapshot.leads.map((lead) => {
    const isOpen = lead.stage !== "fechado" && lead.stage !== "perdido";
    const daysStalled = isOpen ? daysSince(lead.lastContactAt, now) : 0;
    return {
      ...lead,
      daysStalled,
      isStalled: isOpen && daysStalled > STALLED_THRESHOLD_DAYS,
    };
  });

  const stageSummary: StageSummary[] = LEAD_STAGES.map((stage) => {
    const matching = leads.filter((lead) => lead.stage === stage);
    return {
      stage,
      label: STAGE_LABELS[stage],
      count: matching.length,
      totalValue: matching.reduce((sum, lead) => sum + lead.estimatedValue, 0),
    };
  });

  const openPipelineValue = leads
    .filter((lead) => lead.stage !== "fechado" && lead.stage !== "perdido")
    .reduce((sum, lead) => sum + lead.estimatedValue, 0);

  const stalledCount = leads.filter((lead) => lead.isStalled).length;

  const byOrigin: OriginBreakdown[] = LEAD_ORIGINS.map((origin) => {
    const matching = leads.filter((lead) => lead.origin === origin);
    return {
      origin,
      label: ORIGIN_LABELS[origin],
      count: matching.length,
      totalValue: matching.reduce((sum, lead) => sum + lead.estimatedValue, 0),
    };
  })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const total = leads.length;
  const bySegment: SegmentBreakdown[] = LEAD_SEGMENTS.map((segment) => {
    const count = leads.filter((lead) => lead.segment === segment).length;
    return {
      segment,
      label: SEGMENT_LABELS[segment],
      count,
      share: total > 0 ? (count / total) * 100 : 0,
    };
  })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    stageSummary,
    openPipelineValue,
    stalledCount,
    leads,
    byOrigin,
    bySegment,
  };
}
