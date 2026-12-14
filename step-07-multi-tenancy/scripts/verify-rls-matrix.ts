import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

const DEV_VARS_PATH = path.resolve(import.meta.dirname, "../.dev.vars");

function loadEnvVar(name: string): string | undefined {
  const fromEnv = process.env[name]?.trim();
  if (fromEnv) return fromEnv;
  if (fs.existsSync(DEV_VARS_PATH)) {
    const raw = fs.readFileSync(DEV_VARS_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      if (trimmed.slice(0, idx).trim() === name) {
        return trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return undefined;
}

async function expectSqlError(
  client: Client,
  savepoint: string,
  sql: string,
  params: unknown[],
  expectedCode: string,
  label: string
): Promise<void> {
  await client.query(`SAVEPOINT ${savepoint}`);
  try {
    await client.query(sql, params);
    throw new Error(
      `Expected SQLSTATE ${expectedCode} for '${label}', but query succeeded.`
    );
  } catch (err) {
    await client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
    await client.query(`RELEASE SAVEPOINT ${savepoint}`);
    const code = (err as { code?: string }).code;
    if (code !== expectedCode) {
      throw new Error(
        `Expected SQLSTATE ${expectedCode} for '${label}', got ${code ?? "none"}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }
}

async function main(): Promise<void> {
  const ownerUrl = loadEnvVar("DATABASE_URL");
  if (!ownerUrl) {
    throw new Error("DATABASE_URL is not set.");
  }

  const client = new Client({ connectionString: ownerUrl });
  await client.connect();

  try {
    const meta = await client.query<{
      project_id: string | null;
      branch_id: string | null;
    }>(
      "SELECT current_setting('neon.project_id', true) AS project_id, current_setting('neon.branch_id', true) AS branch_id"
    );
    console.log(
      "Verifying PostgreSQL RLS catalog state on:",
      JSON.stringify(meta.rows[0])
    );

    // 1. Verify pg_class relrowsecurity & relforcerowsecurity across all 11 tables
    const rlsFlags = await client.query<{
      fqname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(`
      SELECT
        n.nspname || '.' || c.relname AS fqname,
        c.relrowsecurity,
        c.relforcerowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE (n.nspname = 'public' AND c.relname IN ('categories', 'customers', 'products', 'orders', 'order_items', 'company_settings'))
         OR (n.nspname = 'staging' AND c.relname IN ('flat_sales', 'sales_1nf', 'orders_2nf', 'products_2nf', 'order_items_2nf'))
      ORDER BY fqname ASC
    `);
    if (rlsFlags.rows.length !== 11) {
      throw new Error(`Expected 11 RLS-protected tables, found ${rlsFlags.rows.length}.`);
    }
    for (const row of rlsFlags.rows) {
      if (!row.relrowsecurity || !row.relforcerowsecurity) {
        throw new Error(`RLS not enabled & forced on ${row.fqname}`);
      }
    }
    console.log(`Confirmed ENABLE + FORCE RLS on ${rlsFlags.rows.length} tables.`);

    // 2. Verify pg_policies has permissive USING + WITH CHECK for stockroom_app on all 11 tables
    const policies = await client.query<{
      fqname: string;
      policyname: string;
      permissive: string;
      roles: string[] | string;
      cmd: string;
      qual: string | null;
      with_check: string | null;
    }>(`
      SELECT
        schemaname || '.' || tablename AS fqname,
        policyname,
        permissive,
        roles::text[] AS roles,
        cmd,
        qual,
        with_check
      FROM pg_policies
      WHERE (schemaname = 'public' AND tablename IN ('categories', 'customers', 'products', 'orders', 'order_items', 'company_settings'))
         OR (schemaname = 'staging' AND tablename IN ('flat_sales', 'sales_1nf', 'orders_2nf', 'products_2nf', 'order_items_2nf'))
      ORDER BY fqname ASC
    `);
    if (policies.rows.length !== 11) {
      throw new Error(`Expected 11 tenant_isolation policies, found ${policies.rows.length}.`);
    }
    for (const p of policies.rows) {
      const rolesText = Array.isArray(p.roles) ? p.roles.join(",") : String(p.roles);
      if (
        p.policyname !== "tenant_isolation" ||
        p.cmd !== "ALL" ||
        !rolesText.includes("stockroom_app") ||
        !p.qual?.includes("current_setting('app.tenant_id'") ||
        !p.with_check?.includes("current_setting('app.tenant_id'")
      ) {
        throw new Error(`Invalid RLS policy configuration on ${p.fqname}: ${JSON.stringify(p)}`);
      }
    }
    console.log("Confirmed pg_policies USING + WITH CHECK clauses for stockroom_app across all 11 tables.");

    // 3. Optional live connector-session execution when CONNECTOR_DATABASE_URL is configured
    const connectorUrl = loadEnvVar("CONNECTOR_DATABASE_URL");
    if (!connectorUrl) {
      console.log(
        "Live connector-role SQL matrix skipped: CONNECTOR_DATABASE_URL is not configured yet (stockroom_app LOGIN pending out-of-band setup)."
      );
      return;
    }

    const orgA = "__rls_live_a";
    const orgB = "__rls_live_b";
    const appClient = new Client({ connectionString: connectorUrl });
    await appClient.connect();
    try {
      await client.query(
        "INSERT INTO public.categories (org_id, category_id, name) VALUES ($1, 'CAT-A', 'Live A'), ($2, 'CAT-B', 'Live B') ON CONFLICT DO NOTHING",
        [orgA, orgB]
      );

      await appClient.query("BEGIN");
      const unsetRes = await appClient.query<{ c: number }>(
        "SELECT COUNT(*)::int AS c FROM public.categories WHERE org_id IN ($1, $2)",
        [orgA, orgB]
      );
      if (unsetRes.rows[0]?.c !== 0) {
        throw new Error("Fail-closed check failed: unset app.tenant_id returned rows!");
      }

      await appClient.query("SELECT set_config('app.tenant_id', $1, true)", [orgA]);
      const scopedRes = await appClient.query<{ org_id: string }>(
        "SELECT org_id FROM public.categories"
      );
      if (scopedRes.rows.some((r) => r.org_id === orgB)) {
        throw new Error("Cross-tenant leak detected for stockroom_app!");
      }
      await expectSqlError(
        appClient,
        "sp_live_cross_insert",
        "INSERT INTO public.categories (org_id, category_id, name) VALUES ($1, 'CAT-SPOOF', 'Spoof')",
        [orgB],
        "42501",
        "live cross-tenant INSERT"
      );
      await appClient.query("ROLLBACK");
      console.log("PASSED: Live stockroom_app SQL RLS matrix verified against Neon.");
    } finally {
      await client.query("DELETE FROM public.categories WHERE org_id IN ($1, $2)", [
        orgA,
        orgB,
      ]);
      await appClient.end();
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
