import { formatMonthShort } from "@/lib/format";

export const DAY_MS = 86_400_000;

export interface MonthBucket {
  monthKey: string;
  label: string;
}

export function getMonthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getLastMonths(now: Date, count: number): MonthBucket[] {
  const buckets: MonthBucket[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const monthKey = getMonthKey(d);
    buckets.push({ monthKey, label: formatMonthShort(monthKey) });
  }
  return buckets;
}

export function toUtcMs(iso: string | null): number | null {
  if (!iso) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00.000Z` : iso;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

export function isWithinDays(iso: string | null, now: Date, startDaysAgo: number, endDaysAgo = 0): boolean {
  const ms = toUtcMs(iso);
  if (ms === null) return false;
  const nowMs = now.getTime();
  const from = nowMs - startDaysAgo * DAY_MS;
  const to = nowMs - endDaysAgo * DAY_MS;
  return ms >= from && ms <= to;
}

export function daysSince(iso: string | null, now: Date): number {
  const ms = toUtcMs(iso);
  if (ms === null) return 0;
  return Math.max(0, Math.floor((now.getTime() - ms) / DAY_MS));
}

export function daysUntilDate(dateOnly: string, now: Date): number {
  const targetMs = toUtcMs(dateOnly);
  const todayKey = now.toISOString().slice(0, 10);
  const todayMs = toUtcMs(todayKey);
  if (targetMs === null || todayMs === null) return 0;
  return Math.round((targetMs - todayMs) / DAY_MS);
}

/** Percentage delta between current and previous period. Returns null when no baseline exists. */
export function computeDeltaPercent(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}
