import { describe, expect, it } from "vitest";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateBR,
  formatDurationMs,
  formatHours,
  formatMonthShort,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";

describe("format helpers (pt-BR)", () => {
  it("formats BRL currency with and without cents", () => {
    expect(formatCurrency(5500)).toMatch(/R\$\s?5\.500/);
    expect(formatCurrency(1234.56, true)).toMatch(/R\$\s?1\.234,56/);
    expect(formatCurrency(Number.NaN)).toMatch(/R\$\s?0/);
  });

  it("formats compact currency safely", () => {
    expect(formatCompactCurrency(5500)).toBe("R$ 5,5k");
    expect(formatCompactCurrency(1_200_000)).toBe("R$ 1,2M");
    expect(formatCompactCurrency(850)).toMatch(/R\$\s?850/);
  });

  it("formats percentages and signed deltas", () => {
    expect(formatPercent(18.18)).toBe("18,2%");
    expect(formatSignedPercent(12.4)).toBe("+12,4%");
    expect(formatSignedPercent(-5)).toBe("-5,0%");
    expect(formatSignedPercent(null)).toBe("—");
  });

  it("formats YYYY-MM-DD dates without timezone shift and month labels in pt-BR", () => {
    expect(formatDateBR("2026-12-13")).toBe("13/12/2026");
    expect(formatDateBR(null)).toBe("—");
    expect(formatMonthShort("2026-07")).toBe("jul/26");
    expect(formatMonthShort("2026-12")).toBe("dez/26");
  });

  it("formats durations and hours", () => {
    expect(formatDurationMs(450)).toBe("450ms");
    expect(formatDurationMs(2350)).toBe("2,4s");
    expect(formatHours(157)).toBe("157h");
  });
});
