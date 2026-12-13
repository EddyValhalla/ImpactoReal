import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");
const sql = readdirSync(MIGRATIONS_DIR)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf8"))
  .join("\n")
  .replace(/--.*$/gm, ""); // comments may mention forbidden patterns; only executable SQL counts

const tables = [...sql.matchAll(/create table public\.(\w+)/gi)].map((match) => match[1]);
const policiesFor = (table: string) =>
  [...sql.matchAll(/create policy (\w+) on public\.(\w+) for (\w+) to (\w+)/gi)].filter((m) => m[2] === table);

describe("access policy — migrations", () => {
  it("defines the five expected tables", () => {
    expect(tables.sort()).toEqual(["automacoes", "clientes", "execucoes", "lancamentos", "leads"]);
  });

  it.each(tables)("enables and forces RLS on %s", (table) => {
    expect(sql).toMatch(new RegExp(`alter table public\\.${table}\\s+enable row level security`, "i"));
    expect(sql).toMatch(new RegExp(`alter table public\\.${table}\\s+force row level security`, "i"));
  });

  it.each(tables)("has select/insert/update/delete policies for authenticated on %s", (table) => {
    const commands = policiesFor(table).map((m) => m[3].toLowerCase()).sort();
    expect(commands).toEqual(["delete", "insert", "select", "update"]);
    expect(policiesFor(table).every((m) => m[4].toLowerCase() === "authenticated")).toBe(true);
  });

  it("never uses a permissive true predicate", () => {
    expect(sql).not.toMatch(/using\s*\(\s*true\s*\)/i);
    expect(sql).not.toMatch(/with\s+check\s*\(\s*true\s*\)/i);
  });

  it("scopes every policy to the signed-in owner", () => {
    const policyBlocks = sql.split(/create policy/i).slice(1);
    expect(policyBlocks.length).toBe(tables.length * 4);
    for (const block of policyBlocks) expect(block).toContain("owner_id = (select auth.uid())");
  });

  it("does not expose tables to the anon role", () => {
    expect(sql).toMatch(/revoke all on .* from [^;]*\banon\b/is);
    expect(sql).not.toMatch(/grant [^;]* to anon/i);
  });

  it.each(tables)("gives %s a uuid primary key, owner FK and timestamps", (table) => {
    const body = sql.match(new RegExp(`create table public\\.${table} \\(([\\s\\S]*?)\\n\\);`, "i"))?.[1] ?? "";
    expect(body).toMatch(/id\s+uuid primary key/i);
    expect(body).toMatch(/owner_id\s+uuid not null default auth\.uid\(\) references auth\.users/i);
    expect(body).toMatch(/created_at\s+timestamptz/i);
    expect(body).toMatch(/updated_at\s+timestamptz/i);
  });
});
