export type ProviderKind = "demo" | "supabase";

export interface DataConfig {
  kind: ProviderKind;
  /** Why this kind was chosen. Shown to the operator, never secrets. */
  reason: "explicit-demo" | "not-configured" | "missing-credentials" | "supabase-configured";
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

type Env = Record<string, string | undefined>;

/**
 * Pure resolver: Supabase is used only when explicitly requested AND both
 * credentials exist. Anything else boots in demo mode without throwing.
 * Keys are server-only variables (no NEXT_PUBLIC_ prefix).
 */
export function resolveDataConfig(env: Env): DataConfig {
  const requested = env.DATA_PROVIDER?.trim().toLowerCase();
  if (requested === "demo") return { kind: "demo", reason: "explicit-demo" };
  if (requested !== "supabase") return { kind: "demo", reason: "not-configured" };

  const supabaseUrl = env.SUPABASE_URL?.trim();
  const supabaseAnonKey = env.SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) return { kind: "demo", reason: "missing-credentials" };

  return { kind: "supabase", reason: "supabase-configured", supabaseUrl, supabaseAnonKey };
}
