import type { TenantTier } from "../org-db";
import {
  assertConnectorRuntimeUri,
  createPgClient,
  getRuntimeDbConnection,
  type NeonEnv,
} from "./neon";

export type TenantQueryRunner = <T extends Record<string, unknown>>(
  sqlText: string,
  params?: unknown[]
) => Promise<T[]>;

/**
 * Tool-facing transactional DB handle. Deliberately omits `tier` and
 * `databaseBindingName` so tools never know whether a company is hosted on
 * shared RLS tables or a dedicated Neon database.
 */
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
    tier?: TenantTier;
    databaseBindingName?: string;
  };
  runSalesQuery?: TenantQueryRunner;
  runSalesQueryByBinding?: Record<string, TenantQueryRunner>;
}

export interface RoutedDbConnection {
  connectionString: string;
  source: "hyperdrive" | "enterprise_hyperdrive" | "direct_dev";
  tier: TenantTier;
  bindingName: string;
}

const VALID_BINDING_NAME = /^[A-Z][A-Z0-9_]*$/;

function validateBindingForTier(
  tier: TenantTier,
  rawBindingName?: string
): string {
  const bindingName = rawBindingName?.trim() || "HYPERDRIVE";
  if (!VALID_BINDING_NAME.test(bindingName)) {
    throw new Error(
      `Invalid Hyperdrive binding name '${bindingName}' configured for tenant.`
    );
  }
  if (tier === "shared" && bindingName !== "HYPERDRIVE") {
    throw new Error(
      `Shared-tier tenants must use the 'HYPERDRIVE' binding, received '${bindingName}'.`
    );
  }
  if (tier === "enterprise" && bindingName === "HYPERDRIVE") {
    throw new Error(
      "Enterprise-tier tenants must specify a dedicated Hyperdrive binding name and cannot fall back to shared 'HYPERDRIVE'."
    );
  }
  return bindingName;
}

/**
 * Centralized tenant database connection router.
 * - `shared` tier routes through `HYPERDRIVE` (with local dev fallback via `getRuntimeDbConnection`).
 * - `enterprise` tier routes exclusively through the tenant's dedicated Hyperdrive binding
 *   and fails closed if missing (never falling back to shared `HYPERDRIVE` or `DATABASE_URL`).
 */
export function resolveTenantDbConnection(
  env: NeonEnv | (NeonEnv & Record<string, unknown>),
  tenant: {
    orgId: string;
    tier?: TenantTier;
    databaseBindingName?: string;
  }
): RoutedDbConnection {
  const tier: TenantTier = tenant.tier ?? "shared";
  const bindingName = validateBindingForTier(tier, tenant.databaseBindingName);

  if (tier === "shared") {
    const resolved = getRuntimeDbConnection(env);
    return {
      connectionString: resolved.connectionString,
      source: resolved.source,
      tier: "shared",
      bindingName: "HYPERDRIVE",
    };
  }

  const dedicatedBinding = (env as unknown as Record<string, unknown>)[
    bindingName
  ] as Hyperdrive | undefined;
  const dedicatedUrl = dedicatedBinding?.connectionString?.trim();
  if (!dedicatedUrl) {
    throw new Error(
      `Dedicated Hyperdrive binding '${bindingName}' is required for enterprise tenant database routing. Shared database and direct URL fallbacks are disabled.`
    );
  }

  return {
    connectionString: assertConnectorRuntimeUri(
      dedicatedUrl,
      `Hyperdrive binding '${bindingName}'`
    ),
    source: "enterprise_hyperdrive",
    tier: "enterprise",
    bindingName,
  };
}

async function runTransactionWithRunner<T>(
  query: TenantQueryRunner,
  auth: { orgId: string; userId: string; role: string },
  fn: (tx: TenantTx) => Promise<T>
): Promise<T> {
  await query("BEGIN", []);
  try {
    await query("SELECT set_config('app.tenant_id', $1, true)", [auth.orgId]);
    const result = await fn({
      orgId: auth.orgId,
      userId: auth.userId,
      role: auth.role,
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

/**
 * Single entry point for all tenant database access.
 * Routes shared-tier companies to the shared Hyperdrive connection and
 * enterprise companies to their dedicated Hyperdrive connection, always opening
 * a transaction and setting `app.tenant_id` transaction-locally for RLS.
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

  const tier: TenantTier = ctx.auth.tier ?? "shared";
  const bindingName = validateBindingForTier(
    tier,
    ctx.auth.databaseBindingName
  );

  if (ctx.runSalesQueryByBinding) {
    const runner = ctx.runSalesQueryByBinding[bindingName];
    if (!runner) {
      throw new Error(
        `Dedicated Hyperdrive test runner for binding '${bindingName}' is missing.`
      );
    }
    return runTransactionWithRunner(
      runner,
      { orgId, userId: ctx.auth.userId, role: ctx.auth.role },
      fn
    );
  }

  if (ctx.runSalesQuery) {
    if (tier === "enterprise") {
      throw new Error(
        `Enterprise tenant requires dedicated runner for binding '${bindingName}', not shared runSalesQuery fallback.`
      );
    }
    return runTransactionWithRunner(
      ctx.runSalesQuery,
      { orgId, userId: ctx.auth.userId, role: ctx.auth.role },
      fn
    );
  }

  const { connectionString } = resolveTenantDbConnection(ctx.env, {
    orgId,
    tier,
    databaseBindingName: bindingName,
  });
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
