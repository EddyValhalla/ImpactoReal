import { describe, expect, it } from "vitest";
import { resolveDataConfig } from "@/lib/data/config";

describe("resolveDataConfig", () => {
  it("boots in demo with an empty environment", () => {
    expect(resolveDataConfig({})).toEqual({ kind: "demo", reason: "not-configured" });
  });

  it("honours an explicit demo choice even with credentials present", () => {
    const config = resolveDataConfig({ DATA_PROVIDER: "demo", SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "k" });
    expect(config.kind).toBe("demo");
    expect(config.reason).toBe("explicit-demo");
  });

  it("falls back to demo (no throw) when supabase is requested without credentials", () => {
    expect(resolveDataConfig({ DATA_PROVIDER: "supabase" })).toEqual({ kind: "demo", reason: "missing-credentials" });
    expect(resolveDataConfig({ DATA_PROVIDER: "supabase", SUPABASE_URL: "https://x.supabase.co" }).kind).toBe("demo");
    expect(resolveDataConfig({ DATA_PROVIDER: "supabase", SUPABASE_URL: " ", SUPABASE_ANON_KEY: " " }).kind).toBe("demo");
  });

  it("selects supabase only when requested and fully configured", () => {
    const config = resolveDataConfig({
      DATA_PROVIDER: " Supabase ",
      SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_ANON_KEY: "anon",
    });
    expect(config.kind).toBe("supabase");
    expect(config.supabaseUrl).toBe("https://x.supabase.co");
  });

  it("ignores unknown provider names", () => {
    expect(resolveDataConfig({ DATA_PROVIDER: "firebase" }).kind).toBe("demo");
  });
});
