import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../db/migrations");
const DEV_VARS_PATH = path.resolve(import.meta.dirname, "../.dev.vars");

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }

  if (fs.existsSync(DEV_VARS_PATH)) {
    const raw = fs.readFileSync(DEV_VARS_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const match = /^DATABASE_URL\s*=\s*(.+)$/.exec(trimmed);
      if (match) {
        return match[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  }

  throw new Error(
    "DATABASE_URL is not set. Add DATABASE_URL to .dev.vars or pass it in the environment."
  );
}

async function runMigrations(): Promise<void> {
  const isDryRun = process.argv.includes("--dry-run");
  const databaseUrl = loadDatabaseUrl();
  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
    throw new Error(
      "DATABASE_URL must start with postgres:// or postgresql://."
    );
  }

  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.log("No db/migrations/ directory found; nothing to apply.");
    return;
  }

  const migrationFiles = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => /^\d+.*\.sql$/i.test(file))
    .sort((a, b) => a.localeCompare(b));

  if (migrationFiles.length === 0) {
    console.log("No numbered .sql migrations found in db/migrations/.");
    return;
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    const metaResult = await client.query<{
      db: string;
      project_id: string | null;
      branch_id: string | null;
    }>(
      `SELECT
         current_database() AS db,
         current_setting('neon.project_id', true) AS project_id,
         current_setting('neon.branch_id', true) AS branch_id`
    );
    const meta = metaResult.rows[0];
    console.log(
      `Connected Neon target -> db=${meta?.db ?? "unknown"}, project_id=${meta?.project_id ?? "unknown"}, branch_id=${meta?.branch_id ?? "unknown"}`
    );

    if (isDryRun) {
      const tableCheck = await client.query<{ exists: string | null }>(
        `SELECT to_regclass('public.schema_migrations')::text AS exists`
      );
      const hasTrackingTable = Boolean(tableCheck.rows[0]?.exists);
      let appliedVersions = new Set<string>();
      if (hasTrackingTable) {
        const appliedResult = await client.query<{ version: string }>(
          `SELECT version FROM public.schema_migrations ORDER BY version ASC`
        );
        appliedVersions = new Set(
          appliedResult.rows.map((row) => row.version)
        );
      }
      for (const fileName of migrationFiles) {
        const versionMatch = /^(\d+)/.exec(fileName);
        const version = versionMatch ? versionMatch[1] : fileName;
        const status = appliedVersions.has(version) ? "APPLIED" : "PENDING";
        console.log(`[dry-run] ${status}: ${fileName}`);
      }
      return;
    }

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        version TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    const appliedResult = await client.query<{ version: string }>(
      `SELECT version FROM public.schema_migrations ORDER BY version ASC`
    );
    const appliedVersions = new Set(
      appliedResult.rows.map((row) => row.version)
    );

    let appliedCount = 0;

    for (const fileName of migrationFiles) {
      const versionMatch = /^(\d+)/.exec(fileName);
      const version = versionMatch ? versionMatch[1] : fileName;
      if (appliedVersions.has(version)) {
        console.log(`Skipping already applied migration: ${fileName}`);
        continue;
      }

      const sqlPath = path.join(MIGRATIONS_DIR, fileName);
      const sqlText = fs.readFileSync(sqlPath, "utf8").trim();
      if (!sqlText) {
        console.log(`Skipping empty migration file: ${fileName}`);
        continue;
      }

      console.log(`Applying Neon migration ${fileName}...`);
      await client.query("BEGIN");
      try {
        await client.query(sqlText);
        await client.query(
          `INSERT INTO public.schema_migrations (version, name) VALUES ($1, $2)`,
          [version, fileName]
        );
        await client.query("COMMIT");
        appliedCount++;
        console.log(`Applied ${fileName}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    console.log(
      appliedCount === 0
        ? "All Neon migrations are already up to date."
        : `Successfully applied ${appliedCount} Neon migration(s).`
    );
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Migration failed.";
  console.error(`Neon migration error: ${message}`);
  process.exitCode = 1;
});
