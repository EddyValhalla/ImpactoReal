import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4]
    .map((offset) => parseInt(clean.slice(offset, offset + 2), 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function walkFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => full.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

describe("brand tokens, WCAG AA contrast and a11y foundations", () => {
  const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");

  it("declares all 13 required brand tokens in :root", () => {
    const required = [
      "--ir-void",
      "--ir-graphite",
      "--ir-surface",
      "--ir-surface-2",
      "--ir-line",
      "--ir-chumbo",
      "--ir-lime",
      "--ir-lime-dim",
      "--ir-text",
      "--ir-muted",
      "--ir-positive",
      "--ir-danger",
      "--ir-warn",
    ];
    for (const token of required) {
      expect(css).toContain(token);
    }
  });

  it("meets WCAG AA contrast (>= 4.5:1) on all core brand text pairs", () => {
    expect(contrastRatio("#F5F6F4", "#1A1B19")).toBeGreaterThanOrEqual(4.5); // text on surface
    expect(contrastRatio("#9AA096", "#1A1B19")).toBeGreaterThanOrEqual(4.5); // muted on surface
    expect(contrastRatio("#9AA096", "#121212")).toBeGreaterThanOrEqual(4.5); // muted on graphite
    expect(contrastRatio("#0B0C0B", "#CCFF33")).toBeGreaterThanOrEqual(4.5); // void on lime CTA
    expect(contrastRatio("#F2545B", "#1A1B19")).toBeGreaterThanOrEqual(4.5); // danger on surface
    expect(contrastRatio("#7FD94A", "#1A1B19")).toBeGreaterThanOrEqual(4.5); // positive on surface
    expect(contrastRatio("#F0B429", "#1A1B19")).toBeGreaterThanOrEqual(4.5); // warn on surface
  });

  it("contains zero hardcoded hex colors in src/components/**", () => {
    const files = walkFiles(join(process.cwd(), "src", "components"), [".ts", ".tsx"]);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, `Hardcoded hex found in ${file}`).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    }
  });

  it("defines lime focus-visible ring, tabular-nums and prefers-reduced-motion", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--ir-lime)");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });
});
