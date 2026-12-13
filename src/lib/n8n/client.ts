import "server-only";
import type { N8nTriggerInput } from "@/lib/validation/schemas";

export interface N8nConfig {
  webhookUrl: string;
  webhookSecret?: string;
}

export interface N8nTriggerResult {
  ok: boolean;
  status: number;
  reason?: "not-configured" | "upstream-error" | "network-error";
}

type Env = Record<string, string | undefined>;
type FetchLike = typeof fetch;

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Resolves server-only n8n webhook credentials. Never reads NEXT_PUBLIC_ vars.
 */
export function resolveN8nConfig(env: Env): N8nConfig | null {
  const rawUrl = env.N8N_WEBHOOK_URL?.trim();
  if (!rawUrl) return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const secret = env.N8N_WEBHOOK_SECRET?.trim();
  return {
    webhookUrl: parsed.toString(),
    webhookSecret: secret || undefined,
  };
}

/**
 * Triggers an n8n webhook from the backend. Never leaks the target URL or secret
 * back to callers in return values or errors.
 */
export async function triggerN8nWebhook(
  input: N8nTriggerInput,
  options: { env?: Env; fetchImpl?: FetchLike; timeoutMs?: number } = {},
): Promise<N8nTriggerResult> {
  const config = resolveN8nConfig(options.env ?? process.env);
  if (!config) {
    return { ok: false, status: 503, reason: "not-configured" };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "ImpactoReal-Dashboard/1.0",
  };
  if (config.webhookSecret) {
    headers["X-Webhook-Secret"] = config.webhookSecret;
  }

  try {
    const response = await fetchImpl(config.webhookUrl, {
      method: "POST",
      headers,
      redirect: "error",
      body: JSON.stringify({
        event: input.event,
        entityId: input.entityId,
        metadata: input.metadata ?? {},
        sentAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { ok: false, status: 502, reason: "upstream-error" };
    }
    return { ok: true, status: response.status };
  } catch {
    return { ok: false, status: 502, reason: "network-error" };
  }
}
