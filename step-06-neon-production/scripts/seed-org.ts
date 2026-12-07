import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";
import { seedOrganizationSalesData } from "../src/db/seed.ts";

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

function parseOrgIdArg(argv: string[]): string {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--org-id" && argv[i + 1]) {
      return argv[i + 1].trim();
    }
    if (arg.startsWith("--org-id=")) {
      return arg.slice("--org-id=".length).trim();
    }
  }
  if (process.env.SEED_ORG_ID?.trim()) {
    return process.env.SEED_ORG_ID.trim();
  }
  throw new Error(
    "Missing target organization ID. Usage: npm run db:seed -- --org-id <organization_id>"
  );
}

async function main(): Promise<void> {
  const orgId = parseOrgIdArg(process.argv.slice(2));
  const databaseUrl = loadDatabaseUrl();

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await seedOrganizationSalesData(
      async (sqlText, params = []) => {
        const res = await client.query<Record<string, unknown>>(sqlText, params);
        return res.rows;
      },
      orgId
    );
    await client.query("COMMIT");

    console.log(
      `Seeded company '${result.orgId}': ${result.categories} categories, ${result.customers} customers, ${result.products} products, ${result.orders} orders, ${result.orderItems} order_items (${result.stagingRows} staging rows).`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Seed failed.";
  console.error(`Neon seed error: ${message}`);
  process.exitCode = 1;
});
