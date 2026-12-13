import { describe, expect, it } from "vitest";
import { createLeadSchema, loginSchema, n8nTriggerSchema } from "@/lib/validation/schemas";

describe("server-side validation schemas", () => {
  it("validates login credentials", () => {
    expect(loginSchema.safeParse({ email: "fundador@impactoreal.com.br", password: "secret123" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "invalido", password: "secret123" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "123" }).success).toBe(false);
  });

  it("validates lead creation and rejects bad enums or negative values", () => {
    const valid = createLeadSchema.safeParse({
      company: "Clínica Exemplo",
      contactName: "Ana Paula",
      segment: "clinica",
      origin: "indicacao",
      estimatedValue: "6500",
      nextActionDueOn: "2026-12-20",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.stage).toBe("novo");
      expect(valid.data.estimatedValue).toBe(6500);
    }

    expect(createLeadSchema.safeParse({ company: "A", contactName: "B", segment: "clinica", origin: "google", estimatedValue: 1000 }).success).toBe(false);
    expect(createLeadSchema.safeParse({ company: "Empresa", contactName: "Ana", segment: "clinica", origin: "google", estimatedValue: -10 }).success).toBe(false);
    expect(createLeadSchema.safeParse({ company: "Empresa", contactName: "Ana", segment: "inexistente", origin: "google", estimatedValue: 100 }).success).toBe(false);
    expect(createLeadSchema.safeParse({ company: "Empresa", contactName: "Ana", segment: "clinica", origin: "google", estimatedValue: 100, nextActionDueOn: "20/12/2026" }).success).toBe(false);
    expect(createLeadSchema.safeParse({ company: "Empresa", contactName: "Ana", segment: "clinica", origin: "google", estimatedValue: 100, nextActionDueOn: "2026-02-31" }).success).toBe(false);
    expect(createLeadSchema.safeParse({ company: "Empresa", contactName: "Ana", segment: "clinica", origin: "google", estimatedValue: "" }).success).toBe(false);
  });

  it("validates n8n trigger payloads and caps metadata keys", () => {
    expect(
      n8nTriggerSchema.safeParse({
        event: "automation_retry",
        entityId: "demo-auto-4",
        metadata: { source: "dashboard", attempt: 1 },
      }).success,
    ).toBe(true);

    expect(n8nTriggerSchema.safeParse({ event: "arbitrary_exec", entityId: "1" }).success).toBe(false);

    const tooManyKeys = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, "v"]));
    expect(n8nTriggerSchema.safeParse({ event: "manual_sync", entityId: "1", metadata: tooManyKeys }).success).toBe(false);
  });
});
