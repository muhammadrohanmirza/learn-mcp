import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { Client as PgClient } from "pg";

export interface NeonEnv {
  DATABASE_URL?: string;
  CONNECTOR_DATABASE_URL?: string;
  BETTER_AUTH_URL?: string;
  HYPERDRIVE?: Hyperdrive;
}

export interface RuntimeDbConnection {
  connectionString: string;
  source: "hyperdrive" | "direct_dev";
}

function isProductionWorkerEnv(env: NeonEnv): boolean {
  const authUrl = env.BETTER_AUTH_URL?.trim();
  if (!authUrl) {
    return false;
  }
  try {
    const parsed = new URL(authUrl);
    const isLoopback =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]";
    return parsed.protocol === "https:" && !isLoopback;
  } catch {
    return false;
  }
}

function assertConnectorRuntimeUri(uri: string, sourceLabel: string): string {
  const trimmed = uri.trim();
  if (!/^postgres(?:ql)?:\/\//i.test(trimmed)) {
    throw new Error(
      `${sourceLabel} must be a valid PostgreSQL connection URI starting with postgres:// or postgresql://.`
    );
  }
  if (isPrivilegedOwnerUri(trimmed)) {
    throw new Error(
      "Worker runtime must not connect using privileged owner role 'neondb_owner'. Use the least-privilege connector role ('stockroom_app')."
    );
  }
  return trimmed;
}

/**
 * Resolves the runtime database connection for the Worker.
 * Prefers Cloudflare Hyperdrive everywhere, fails closed in production when HYPERDRIVE
 * is absent (never falling back to DATABASE_URL or CONNECTOR_DATABASE_URL), and in
 * local development prefers CONNECTOR_DATABASE_URL then DATABASE_URL while rejecting
 * privileged `neondb_owner` connections.
 */
export function getRuntimeDbConnection(env: NeonEnv): RuntimeDbConnection {
  const hyperdriveUrl = env.HYPERDRIVE?.connectionString?.trim();
  if (hyperdriveUrl) {
    return {
      connectionString: assertConnectorRuntimeUri(
        hyperdriveUrl,
        "HYPERDRIVE connectionString"
      ),
      source: "hyperdrive",
    };
  }

  if (isProductionWorkerEnv(env)) {
    throw new Error(
      "Production Worker requires the HYPERDRIVE binding. Direct DATABASE_URL and CONNECTOR_DATABASE_URL fallbacks are disabled in production."
    );
  }

  const connectorUrl = env.CONNECTOR_DATABASE_URL?.trim();
  if (connectorUrl) {
    return {
      connectionString: assertConnectorRuntimeUri(
        connectorUrl,
        "CONNECTOR_DATABASE_URL"
      ),
      source: "direct_dev",
    };
  }

  const directUrl = getNeonDatabaseUrl(env);
  return {
    connectionString: assertConnectorRuntimeUri(directUrl, "DATABASE_URL"),
    source: "direct_dev",
  };
}

export type TenantQueryRunner = <T extends Record<string, unknown>>(
  sqlText: string,
  params?: unknown[]
) => Promise<T[]>;

export interface TenantTx {
  orgId: string;
  userId: string;
  role: string;
  query: TenantQueryRunner;
}

export interface TenantExecutionContext {
  env: NeonEnv;
  auth: {
    orgId: string;
    userId: string;
    role: string;
  };
  runSalesQuery?: TenantQueryRunner;
}

/**
 * Mandatory tenant transaction wrapper (Book Lesson 19.9).
 * Opens a transaction, binds `app.tenant_id` strictly from the verified OAuth token's
 * organization via `set_config('app.tenant_id', $1, true)` (transaction-local so pooled
 * Hyperdrive connections never carry tenant state across calls), executes `fn`, and commits
 * or rolls back cleanly.
 */
export async function forTenant<T>(
  ctx: TenantExecutionContext,
  fn: (tx: TenantTx) => Promise<T>
): Promise<T> {
  const orgId = ctx.auth.orgId?.trim();
  if (!orgId) {
    throw new Error(
      "Verified tenant organization ID (auth.orgId) is required before querying sales data."
    );
  }

  if (ctx.runSalesQuery) {
    const query = ctx.runSalesQuery;
    await query("BEGIN", []);
    try {
      await query("SELECT set_config('app.tenant_id', $1, true)", [orgId]);
      const result = await fn({
        orgId,
        userId: ctx.auth.userId,
        role: ctx.auth.role,
        query,
      });
      await query("COMMIT", []);
      return result;
    } catch (err) {
      try {
        await query("ROLLBACK", []);
      } catch {
        // Preserve original failure when rollback itself fails.
      }
      throw err;
    }
  }

  const { connectionString } = getRuntimeDbConnection(ctx.env);
  const client = createPgClient(connectionString);
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [orgId]);

    const txQuery: TenantQueryRunner = async <Row extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      const result = await client.query<Row>(sqlText, params);
      return result.rows;
    };

    const result = await fn({
      orgId,
      userId: ctx.auth.userId,
      role: ctx.auth.role,
      query: txQuery,
    });
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve original failure when rollback itself fails.
    }
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Inspects only the URI username (never logging credentials) to detect whether a
 * connection string targets the privileged migration owner role.
 */
export function isPrivilegedOwnerUri(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    return decodeURIComponent(parsed.username) === "neondb_owner";
  } catch {
    return false;
  }
}

/**
 * Creates a standard `pg` client for Hyperdrive-backed or direct PostgreSQL queries.
 * Never embeds credentials in thrown errors.
 */
export function createPgClient(connectionString: string): PgClient {
  if (!/^postgres(?:ql)?:\/\//i.test(connectionString.trim())) {
    throw new Error(
      "Invalid PostgreSQL connection URI passed to createPgClient."
    );
  }
  return new PgClient({ connectionString });
}

/**
 * Runs a single fixed, parameterized SQL query through `pg` (used with Hyperdrive at runtime).
 * Creates and closes a short-lived Client per query so Hyperdrive manages connection pooling
 * cleanly without holding idle socket state in the Worker.
 */
export async function queryRowsPg<T extends Record<string, unknown>>(
  connectionString: string,
  sqlText: string,
  params: unknown[] = []
): Promise<T[]> {
  const client = createPgClient(connectionString);
  await client.connect();
  try {
    const result = await client.query<T>(sqlText, params);
    return result.rows;
  } finally {
    await client.end();
  }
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
