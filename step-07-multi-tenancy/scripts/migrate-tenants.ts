import {
  loadEnvOrDevVar,
  migrateDatabaseTarget,
  readDevVarsMap,
} from "./lib/neon-migrator.ts";

export interface TenantMigrationTarget {
  name: string;
  databaseUrl: string;
}

const EXCLUDED_URL_ENV_KEYS = new Set([
  "DATABASE_URL",
  "CONNECTOR_DATABASE_URL",
]);

/**
 * Collects the shared database URL (`DATABASE_URL`) plus any dedicated enterprise
 * database owner URLs defined via:
 *   1. `TENANT_DATABASE_URLS_JSON` (e.g. `{"ENTERPRISE_RETAILER_HYPERDRIVE":"postgresql://..."}`)
 *   2. Individual `<BINDING_NAME>_DATABASE_URL` env/.dev.vars entries
 *      (excluding `DATABASE_URL` and `CONNECTOR_DATABASE_URL`).
 */
export function collectTenantDatabaseTargets(): TenantMigrationTarget[] {
  const targets = new Map<string, string>();

  const sharedUrl = loadEnvOrDevVar("DATABASE_URL");
  if (!sharedUrl) {
    throw new Error(
      "DATABASE_URL is not set. Add shared owner DATABASE_URL to .dev.vars or environment."
    );
  }
  targets.set("shared:HYPERDRIVE", sharedUrl);

  const devVars = readDevVarsMap();
  const combined: Record<string, string | undefined> = {
    ...devVars,
    ...process.env,
  };

  const jsonRaw = combined.TENANT_DATABASE_URLS_JSON?.trim();
  if (jsonRaw) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonRaw);
    } catch {
      throw new Error(
        "TENANT_DATABASE_URLS_JSON must be valid JSON mapping binding names to PostgreSQL URIs."
      );
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(
        "TENANT_DATABASE_URLS_JSON must be a JSON object mapping binding names to PostgreSQL URIs."
      );
    }
    for (const [bindingName, uri] of Object.entries(parsed)) {
      if (typeof uri === "string" && uri.trim()) {
        targets.set(`enterprise:${bindingName.trim()}`, uri.trim());
      }
    }
  }

  for (const [key, val] of Object.entries(combined)) {
    if (
      !val?.trim() ||
      EXCLUDED_URL_ENV_KEYS.has(key) ||
      !key.endsWith("_DATABASE_URL")
    ) {
      continue;
    }
    const bindingName = key.slice(0, -"_DATABASE_URL".length);
    if (!bindingName) {
      continue;
    }
    const targetKey = `enterprise:${bindingName}`;
    if (!targets.has(targetKey)) {
      targets.set(targetKey, val.trim());
    }
  }

  return Array.from(targets.entries()).map(([name, databaseUrl]) => ({
    name,
    databaseUrl,
  }));
}

async function main(): Promise<void> {
  const isDryRun = process.argv.includes("--dry-run");
  const targets = collectTenantDatabaseTargets();

  console.log(
    `Running multi-tenant migrations across ${targets.length} database target(s)${isDryRun ? " (dry-run)" : ""}...`
  );

  let totalApplied = 0;
  let totalPending = 0;

  for (const target of targets) {
    const res = await migrateDatabaseTarget(target.name, target.databaseUrl, {
      dryRun: isDryRun,
    });
    totalApplied += res.appliedFiles.length;
    totalPending += res.pendingFiles.length;
  }

  if (isDryRun) {
    console.log(
      `Dry-run complete across ${targets.length} database(s): ${totalPending} pending migration execution(s).`
    );
  } else {
    console.log(
      `Multi-tenant migration complete across ${targets.length} database(s): ${totalApplied} migration(s) applied.`
    );
  }
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` ||
  process.argv[1]?.endsWith("migrate-tenants.ts")
) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : "Multi-tenant migration failed.";
    console.error(`Multi-tenant migration error: ${message}`);
    process.exitCode = 1;
  });
}
