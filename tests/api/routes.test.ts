import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetAuthContext = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();

vi.mock("@/lib/auth/supabase-server", () => ({
  getAuthContext: () => mockGetAuthContext(),
  createSupabaseServerClient: () => mockCreateSupabaseServerClient(),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as dashboardGet } from "@/app/api/dashboard/route";
import { GET as leadsGet, POST as leadsPost } from "@/app/api/leads/route";
import { POST as n8nTriggerPost } from "@/app/api/n8n/trigger/route";

describe("BFF API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.DATA_PROVIDER;
    delete process.env.N8N_WEBHOOK_URL;
  });

  it("GET /api/dashboard returns demo snapshot with no-store header", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "demo", user: null, client: null });
    const res = await dashboardGet();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const body = await res.json();
    expect(body.provider).toBe("demo");
    expect(body.clients.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks unauthenticated requests in supabase mode with 401", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "supabase", user: null, client: {} });
    expect((await dashboardGet()).status).toBe(401);
    expect((await leadsGet()).status).toBe(401);
    expect(
      (
        await n8nTriggerPost(
          new Request("http://localhost/api/n8n/trigger", {
            method: "POST",
            body: JSON.stringify({ event: "manual_sync", entityId: "1" }),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it("POST /api/leads validates payload on the server and returns 409 in demo mode", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "demo", user: null, client: null });

    const invalid = await leadsPost(
      new Request("http://localhost/api/leads", {
        method: "POST",
        body: JSON.stringify({ company: "X" }),
      }),
    );
    expect(invalid.status).toBe(400);

    const validInDemo = await leadsPost(
      new Request("http://localhost/api/leads", {
        method: "POST",
        body: JSON.stringify({
          company: "Clínica Nova",
          contactName: "Dr. João",
          segment: "clinica",
          origin: "google",
          estimatedValue: 5000,
        }),
      }),
    );
    expect(validInDemo.status).toBe(409);
  });

  it("POST /api/n8n/trigger rejects invalid payloads with 400, blocks demo mode with 409, and returns 503 when unconfigured in supabase mode", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "demo", user: null, client: null });

    const invalid = await n8nTriggerPost(
      new Request("http://localhost/api/n8n/trigger", {
        method: "POST",
        body: JSON.stringify({ event: "unknown", entityId: "" }),
      }),
    );
    expect(invalid.status).toBe(400);

    const blockedInDemo = await n8nTriggerPost(
      new Request("http://localhost/api/n8n/trigger", {
        method: "POST",
        body: JSON.stringify({ event: "automation_retry", entityId: "demo-auto-4" }),
      }),
    );
    expect(blockedInDemo.status).toBe(409);

    mockGetAuthContext.mockResolvedValue({
      mode: "supabase",
      user: { id: "user-1", email: "fundador@impactoreal.com.br" },
      client: {},
    });

    const unconfigured = await n8nTriggerPost(
      new Request("http://localhost/api/n8n/trigger", {
        method: "POST",
        body: JSON.stringify({ event: "automation_retry", entityId: "demo-auto-4" }),
      }),
    );
    expect(unconfigured.status).toBe(503);
  });

  it("POST /api/auth/login rejects invalid input with 400 and demo mode with 409", async () => {
    mockCreateSupabaseServerClient.mockResolvedValue(null);

    const bad = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "not-an-email", password: "123" }),
      }),
    );
    expect(bad.status).toBe(400);

    const demo = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "fundador@impactoreal.com.br", password: "password123" }),
      }),
    );
    expect(demo.status).toBe(409);
  });
});
