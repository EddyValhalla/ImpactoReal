import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { resolveN8nConfig, triggerN8nWebhook } from "@/lib/n8n/client";

describe("n8n webhook client", () => {
  it("returns null when URL is missing or uses a forbidden protocol", () => {
    expect(resolveN8nConfig({})).toBeNull();
    expect(resolveN8nConfig({ N8N_WEBHOOK_URL: "not-a-url" })).toBeNull();
    expect(resolveN8nConfig({ N8N_WEBHOOK_URL: "file:///etc/passwd" })).toBeNull();
    expect(resolveN8nConfig({ N8N_WEBHOOK_URL: "https://n8n.exemplo.com/webhook/abc", N8N_WEBHOOK_SECRET: "s3cr3t" })).toEqual({
      webhookUrl: "https://n8n.exemplo.com/webhook/abc",
      webhookSecret: "s3cr3t",
    });
  });

  it("returns 503 when not configured without throwing", async () => {
    const result = await triggerN8nWebhook({ event: "manual_sync", entityId: "demo-auto-1" }, { env: {} });
    expect(result).toEqual({ ok: false, status: 503, reason: "not-configured" });
  });

  it("posts JSON with X-Webhook-Secret header on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    const result = await triggerN8nWebhook(
      { event: "automation_retry", entityId: "demo-auto-4", metadata: { manual: true } },
      {
        env: { N8N_WEBHOOK_URL: "https://n8n.exemplo.com/webhook/123", N8N_WEBHOOK_SECRET: "tok-xyz" },
        fetchImpl: fetchMock as unknown as typeof fetch,
      },
    );

    expect(result).toEqual({ ok: true, status: 200 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://n8n.exemplo.com/webhook/123");
    expect((init.headers as Record<string, string>)["X-Webhook-Secret"]).toBe("tok-xyz");
  });

  it("masks upstream and network failures without leaking target URL", async () => {
    const failFetch = vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED https://secret-n8n.internal/hook"));
    const result = await triggerN8nWebhook(
      { event: "manual_sync", entityId: "1" },
      {
        env: { N8N_WEBHOOK_URL: "https://secret-n8n.internal/hook" },
        fetchImpl: failFetch as unknown as typeof fetch,
      },
    );
    expect(result).toEqual({ ok: false, status: 502, reason: "network-error" });
    expect(JSON.stringify(result)).not.toContain("secret-n8n");
  });
});
