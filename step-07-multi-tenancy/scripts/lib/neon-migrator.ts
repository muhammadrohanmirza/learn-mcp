import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";

export const DEV_VARS_PATH = path.resolve(import.meta.dirname, "../../.dev.vars");
export const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../../db/migrations");

/**
 * Loads `.dev.vars` key=value pairs without mutating `process.env` or logging values.
 */
export function readDevVarsMap(): Record<string, string> {
  const result: Record<string, string> = {};
  if (!fs.existsSync(DEV_VARS_PATH)) {
    return result;
  }

  const raw = fs.readFileSync(DEV_VARS_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eq = trimmed.indexOf("=");
    if (eq === -1) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key && val) {
      result[key] = val;
    }
  }
  return result;
}

export function loadEnvOrDevVar(name: string): string | undefined {
  const fromEnv = process.env[name]?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return readDevVarsMap()[name]?.trim();
}

export function listMigrationFiles(): string[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => /^\d+.*\.sql$/i.test(file))
    .sort((a, b) => a.localeCompare(b));
}

export interface MigrationRunResult {
  targetName: string;
  database: string;
  projectId: string | null;
  branchId: string | null;
  appliedFiles: string[];
  skippedFiles: string[];
  pendingFiles: string[];
}

/**
 * Applies all numbered `db/migrations/*.sql` files (or previews them in `--dry-run` mode)
 * to a single Neon Postgres database target, tracking state in `public.schema_migrations`.
 * Never logs credentials or connection strings.
 */
export async function migrateDatabaseTarget(
  targetName: string,
  databaseUrl: string,
  options?: { dryRun?: boolean }
): Promise<MigrationRunResult> {
  const isDryRun = Boolean(options?.dryRun);
  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl.trim())) {
    throw new Error(
      `Connection URI for target '${targetName}' must start with postgres:// or postgresql://.`
    );
  }

  const migrationFiles = listMigrationFiles();
  if (migrationFiles.length === 0) {
    return {
      targetName,
      database: "unknown",
      projectId: null,
      branchId: null,
      appliedFiles: [],
      skippedFiles: [],
      pendingFiles: [],
    };
  }

  const pool = new Pool({ connectionString: databaseUrl.trim() });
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
    const database = meta?.db ?? "unknown";
    const projectId = meta?.project_id ?? null;
    const branchId = meta?.branch_id ?? null;

    console.log(
      `[${targetName}] Connected Neon target -> db=${database}, project_id=${projectId ?? "unknown"}, branch_id=${branchId ?? "unknown"}`
    );

    if (isDryRun) {
      const tableCheck = await client.query<{ exists: string | null }>(
        `SELECT to_regclass('public.schema_migrations')::text AS exists`
      );
      let appliedVersions = new Set<string>();
      if (tableCheck.rows[0]?.exists) {
        const appliedResult = await client.query<{ version: string }>(
          `SELECT version FROM public.schema_migrations ORDER BY version ASC`
        );
        appliedVersions = new Set(appliedResult.rows.map((row) => row.version));
      }

      const pendingFiles: string[] = [];
      const skippedFiles: string[] = [];
      for (const fileName of migrationFiles) {
        const versionMatch = /^(\d+)/.exec(fileName);
        const version = versionMatch ? versionMatch[1] : fileName;
        if (appliedVersions.has(version)) {
          skippedFiles.push(fileName);
          console.log(`[${targetName}] [dry-run] APPLIED: ${fileName}`);
        } else {
          pendingFiles.push(fileName);
          console.log(`[${targetName}] [dry-run] PENDING: ${fileName}`);
        }
      }

      return {
        targetName,
        database,
        projectId,
        branchId,
        appliedFiles: [],
        skippedFiles,
        pendingFiles,
      };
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
    const appliedVersions = new Set(appliedResult.rows.map((row) => row.version));

    const appliedFiles: string[] = [];
    const skippedFiles: string[] = [];

    for (const fileName of migrationFiles) {
      const versionMatch = /^(\d+)/.exec(fileName);
      const version = versionMatch ? versionMatch[1] : fileName;
      if (appliedVersions.has(version)) {
        skippedFiles.push(fileName);
        console.log(`[${targetName}] Skipping already applied migration: ${fileName}`);
        continue;
      }

      const sqlPath = path.join(MIGRATIONS_DIR, fileName);
      const sqlText = fs.readFileSync(sqlPath, "utf8").trim();
      if (!sqlText) {
        skippedFiles.push(fileName);
        console.log(`[${targetName}] Skipping empty migration file: ${fileName}`);
        continue;
      }

      console.log(`[${targetName}] Applying Neon migration ${fileName}...`);
      await client.query("BEGIN");
      try {
        await client.query(sqlText);
        await client.query(
          `INSERT INTO public.schema_migrations (version, name) VALUES ($1, $2)`,
          [version, fileName]
        );
        await client.query("COMMIT");
        appliedFiles.push(fileName);
        console.log(`[${targetName}] Applied ${fileName}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    return {
      targetName,
      database,
      projectId,
      branchId,
      appliedFiles,
      skippedFiles,
      pendingFiles: [],
    };
  } finally {
    client.release();
    await pool.end();
  }
}
