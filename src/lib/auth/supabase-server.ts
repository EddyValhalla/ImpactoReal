import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { resolveDataConfig } from "@/lib/data/config";

export type AuthContext =
  | { mode: "demo"; user: null; client: null }
  | { mode: "supabase"; user: null; client: null }
  | { mode: "supabase"; user: User; client: SupabaseClient };

/**
 * Creates a per-request Supabase server client bound to Next.js cookies.
 * Returns null when the app is running in demo mode.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = resolveDataConfig(process.env);
  if (config.kind !== "supabase" || !config.supabaseUrl || !config.supabaseAnonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.supabaseUrl, config.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies; proxy.ts handles token refreshes.
        }
      },
    },
  });
}

/**
 * Verifies the signed-in user through Supabase Auth (never trusts getSession alone).
 * In demo mode, returns a non-blocking demo context.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const client = await createSupabaseServerClient();
  if (!client) {
    return { mode: "demo", user: null, client: null };
  }

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    return { mode: "supabase", user: null, client: null };
  }
  return { mode: "supabase", user: data.user, client };
}
