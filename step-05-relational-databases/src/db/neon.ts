import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export interface NeonEnv {
  DATABASE_URL?: string;
}

/**
 * Validates and returns the Neon Postgres connection string from Worker env.
 * Never embeds or echoes secret values in thrown error messages.
 */
export function getNeonDatabaseUrl(env: NeonEnv): string {
  const raw = env.DATABASE_URL?.trim();
  if (!raw) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .dev.vars for local development or via 'wrangler secret put DATABASE_URL'."
    );
  }
  if (!/^postgres(?:ql)?:\/\//i.test(raw)) {
    throw new Error(
      "DATABASE_URL must be a valid PostgreSQL connection URI starting with postgres:// or postgresql://."
    );
  }
  return raw;
}

/**
 * Creates a stateless HTTP Neon client suitable for Cloudflare Workers (`workerd`).
 */
export function createNeonClient(
  databaseUrl: string
): NeonQueryFunction<false, false> {
  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl.trim())) {
    throw new Error(
      "Invalid PostgreSQL connection URI passed to createNeonClient."
    );
  }
  return neon(databaseUrl);
}

/**
 * Runs a single fixed, parameterized SQL query against Neon over HTTP.
 * Always use `$1, $2, ...` placeholders for inputs rather than string interpolation.
 */
export async function queryRows<T extends Record<string, unknown>>(
  databaseUrl: string,
  sqlText: string,
  params: unknown[] = []
): Promise<T[]> {
  const sql = createNeonClient(databaseUrl);
  const rows = await sql.query(sqlText, params);
  return rows as T[];
}

/**
 * Minimal read-only health check against the connected Neon branch.
 */
export async function checkNeonHealth(
  databaseUrl: string
): Promise<{ ok: true; database: string }> {
  const rows = await queryRows<{ database: string }>(
    databaseUrl,
    "SELECT current_database() AS database"
  );
  return {
    ok: true,
    database: rows[0]?.database ?? "unknown",
  };
}
