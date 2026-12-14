import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

const DEV_VARS_PATH = path.resolve(import.meta.dirname, "../.dev.vars");

function loadEnvVar(name: string): string | undefined {
  const fromEnv = process.env[name]?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  if (fs.existsSync(DEV_VARS_PATH)) {
    const raw = fs.readFileSync(DEV_VARS_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      if (key === name) {
        return trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return undefined;
}

async function main(): Promise<void> {
  const enableLogin = process.argv.includes("--enable-login");
  const databaseUrl = loadEnvVar("DATABASE_URL");
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Point DATABASE_URL in .dev.vars or env to the owner connection for your target branch."
    );
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const meta = await client.query<{
      db: string;
      current_role: string;
      project_id: string | null;
      branch_id: string | null;
    }>(`
      SELECT
        current_database() AS db,
        current_user AS current_role,
        current_setting('neon.project_id', true) AS project_id,
        current_setting('neon.branch_id', true) AS branch_id
    `);
    console.log("Connected Neon target:", JSON.stringify(meta.rows[0]));

    if (enableLogin) {
      const connectorPassword = loadEnvVar("CONNECTOR_PASSWORD");
      if (!connectorPassword || connectorPassword.length < 16) {
        throw new Error(
          "CONNECTOR_PASSWORD (at least 16 characters) is required with --enable-login."
        );
      }
      await client.query("BEGIN");
      try {
        await client.query("SELECT set_config('app._connector_pwd', $1, true)", [
          connectorPassword,
        ]);
        await client.query(`
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_app' AND rolsuper = true
            ) THEN
              RAISE EXCEPTION 'Refusing to alter stockroom_app: rolsuper must be false.';
            END IF;

            EXECUTE format(
              'ALTER ROLE stockroom_app WITH LOGIN PASSWORD %L NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT',
              current_setting('app._connector_pwd', true)
            );
          END
          $$;
        `);
        await client.query("COMMIT");
        console.log("Enabled LOGIN for least-privilege connector role stockroom_app.");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    const roleCheck = await client.query<{
      rolname: string;
      rolsuper: boolean;
      rolcreatedb: boolean;
      rolcreaterole: boolean;
      rolcanlogin: boolean;
      rolbypassrls: boolean;
    }>(`
      SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolcanlogin, rolbypassrls
      FROM pg_roles
      WHERE rolname IN (current_user, 'stockroom_app')
      ORDER BY rolname ASC
    `);
    console.log("Roles:", JSON.stringify(roleCheck.rows));

    const connector = roleCheck.rows.find((r) => r.rolname === "stockroom_app");
    if (!connector) {
      throw new Error(
        "Connector role stockroom_app does not exist yet. Run 'npm run db:migrate' first."
      );
    }

    if (
      connector.rolbypassrls ||
      connector.rolsuper ||
      connector.rolcreatedb ||
      connector.rolcreaterole
    ) {
      throw new Error(
        "Connector role stockroom_app violates least-privilege attributes."
      );
    }

    const schemaPrivs = await client.query<{
      can_create_public: boolean;
      can_create_staging: boolean;
      can_usage_public: boolean;
      can_usage_staging: boolean;
    }>(`
      SELECT
        pg_catalog.has_schema_privilege('stockroom_app', 'public', 'CREATE') AS can_create_public,
        pg_catalog.has_schema_privilege('stockroom_app', 'staging', 'CREATE') AS can_create_staging,
        pg_catalog.has_schema_privilege('stockroom_app', 'public', 'USAGE') AS can_usage_public,
        pg_catalog.has_schema_privilege('stockroom_app', 'staging', 'USAGE') AS can_usage_staging
    `);
    console.log("Connector schema privileges:", JSON.stringify(schemaPrivs.rows[0]));

    const tablePrivs = await client.query<{
      table_schema: string;
      table_name: string;
      privileges: string[];
    }>(`
      SELECT
        table_schema,
        table_name,
        ARRAY_AGG(privilege_type::text ORDER BY privilege_type ASC) AS privileges
      FROM information_schema.role_table_grants
      WHERE grantee = 'stockroom_app'
      GROUP BY table_schema, table_name
      ORDER BY table_schema ASC, table_name ASC
    `);
    console.log("Connector table privileges:", JSON.stringify(tablePrivs.rows));

    const sp = schemaPrivs.rows[0];
    if (sp?.can_create_public || sp?.can_create_staging) {
      throw new Error("Connector role unexpectedly holds CREATE on schema.");
    }
    for (const row of tablePrivs.rows) {
      if (row.privileges.includes("TRUNCATE") || row.privileges.includes("DELETE")) {
        throw new Error(
          `Connector role holds forbidden TRUNCATE/DELETE on ${row.table_schema}.${row.table_name}.`
        );
      }
      if (row.table_schema === "public" && row.table_name === "schema_migrations") {
        throw new Error("Connector role must not have privileges on schema_migrations.");
      }
    }
    console.log("Verified: stockroom_app satisfies least-privilege constraints.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
