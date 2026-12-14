import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetAuthContext = vi.fn();

vi.mock("@/lib/auth/supabase-server", () => ({
  getAuthContext: () => mockGetAuthContext(),
}));

import { DELETE as clientDelete, PATCH as clientPatch } from "@/app/api/clients/[id]/route";
import { POST as clientsPost } from "@/app/api/clients/route";
import { DELETE as leadDelete, PATCH as leadPatch } from "@/app/api/leads/[id]/route";
import { DELETE as ledgerDelete } from "@/app/api/ledger/[id]/route";
import { POST as ledgerPost } from "@/app/api/ledger/route";

const VALID_UUID = "5f0c1d0e-0000-4000-8000-000000000001";

describe("CRUD API routes — validation, auth and demo guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated writes with 401 in supabase mode", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "supabase", user: null, client: null });

    expect(
      (
        await leadPatch(
          new Request("http://localhost/api/leads/id", {
            method: "PATCH",
            body: JSON.stringify({ stage: "proposta" }),
          }),
          { params: Promise.resolve({ id: VALID_UUID }) },
        )
      ).status,
    ).toBe(401);

    expect(
      (
        await clientsPost(
          new Request("http://localhost/api/clients", {
            method: "POST",
            body: JSON.stringify({}),
          }),
        )
      ).status,
    ).toBe(401);

    expect(
      (
        await ledgerPost(
          new Request("http://localhost/api/ledger", {
            method: "POST",
            body: JSON.stringify({}),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it("rejects invalid UUID params with 400", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "demo", user: null, client: null });

    expect(
      (
        await leadPatch(
          new Request("http://localhost/api/leads/bad-id", {
            method: "PATCH",
            body: JSON.stringify({ stage: "proposta" }),
          }),
          { params: Promise.resolve({ id: "not-a-uuid" }) },
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await clientDelete(new Request("http://localhost/api/clients/bad-id", { method: "DELETE" }), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);

    expect(
      (
        await ledgerDelete(new Request("http://localhost/api/ledger/bad-id", { method: "DELETE" }), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
  });

  it("validates payloads with Zod (400) and blocks server writes in demo mode (409)", async () => {
    mockGetAuthContext.mockResolvedValue({ mode: "demo", user: null, client: null });

    expect(
      (
        await clientsPost(
          new Request("http://localhost/api/clients", {
            method: "POST",
            body: JSON.stringify({ company: "X" }),
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await clientsPost(
          new Request("http://localhost/api/clients", {
            method: "POST",
            body: JSON.stringify({
              company: "Clínica Nova",
              service: "automacao",
              status: "ativo",
              startedOn: "2026-12-01",
              monthlyHoursSaved: 40,
              hourlyCost: 50,
              monthlyRecurring: 1800,
            }),
          }),
        )
      ).status,
    ).toBe(409);

    expect(
      (
        await clientPatch(
          new Request(`http://localhost/api/clients/${VALID_UUID}`, {
            method: "PATCH",
            body: JSON.stringify({ status: "pausado" }),
          }),
          { params: Promise.resolve({ id: VALID_UUID }) },
        )
      ).status,
    ).toBe(409);

    expect(
      (
        await leadDelete(new Request(`http://localhost/api/leads/${VALID_UUID}`, { method: "DELETE" }), {
          params: Promise.resolve({ id: VALID_UUID }),
        })
      ).status,
    ).toBe(409);

    expect(
      (
        await ledgerPost(
          new Request("http://localhost/api/ledger", {
            method: "POST",
            body: JSON.stringify({
              type: "custo",
              description: "Servidor",
              category: "Infraestrutura",
              amount: 0,
              occurredOn: "2026-12-10",
            }),
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await ledgerPost(
          new Request("http://localhost/api/ledger", {
            method: "POST",
            body: JSON.stringify({
              type: "custo",
              description: "Servidor",
              category: "Infraestrutura",
              amount: 350,
              occurredOn: "2026-12-10",
            }),
          }),
        )
      ).status,
    ).toBe(409);
  });
});
