import { describe, expect, it } from "vitest";
import {
  createNeonClient,
  createPgClient,
  forTenant,
  getNeonDatabaseUrl,
  getRuntimeDbConnection,
  isPrivilegedOwnerUri,
} from "../src/db/neon";

describe("Neon, Hyperdrive, and forTenant helpers (step-07)", () => {
  it("throws a clear non-secret error when DATABASE_URL is missing", () => {
    expect(() => getNeonDatabaseUrl({})).toThrow(/DATABASE_URL is not configured/i);
    expect(() => getNeonDatabaseUrl({ DATABASE_URL: "   " })).toThrow(
      /DATABASE_URL is not configured/i
    );
  });

  it("rejects non-postgres URIs without echoing input credentials", () => {
    const fakeSecret = "mysql://user:supersecret123@host/db";
    let caught = "";
    try {
      getNeonDatabaseUrl({ DATABASE_URL: fakeSecret });
    } catch (err) {
      caught = err instanceof Error ? err.message : String(err);
    }
    expect(caught).toMatch(/postgresql:\/\//i);
    expect(caught).not.toContain("supersecret123");
  });

  it("accepts and constructs a stateless Neon client and pg Client for valid URIs", () => {
    const uri = getNeonDatabaseUrl({
      DATABASE_URL: "postgresql://stockroom_app:pass@ep-demo.us-east-2.aws.neon.tech/neondb?sslmode=require",
    });
    const sql = createNeonClient(uri);
    expect(typeof sql).toBe("function");
    expect(typeof sql.query).toBe("function");

    const pgClient = createPgClient(uri);
    expect(typeof pgClient.query).toBe("function");
    expect(typeof pgClient.connect).toBe("function");
  });

  it("prefers Hyperdrive connectionString over CONNECTOR_DATABASE_URL and DATABASE_URL", () => {
    const hyperdriveUrl = "postgresql://stockroom_app:pass@127.0.0.1:5432/neondb";
    const resolved = getRuntimeDbConnection({
      HYPERDRIVE: { connectionString: hyperdriveUrl } as Hyperdrive,
      CONNECTOR_DATABASE_URL:
        "postgresql://stockroom_app:connpass@ep-dev.neon.tech/neondb?sslmode=require",
      DATABASE_URL:
        "postgresql://neondb_owner:ownerpass@ep-dev.neon.tech/neondb?sslmode=require",
    });
    expect(resolved.source).toBe("hyperdrive");
    expect(resolved.connectionString).toBe(hyperdriveUrl);
  });

  it("in local development prefers CONNECTOR_DATABASE_URL over DATABASE_URL fallback", () => {
    const connectorUrl =
      "postgresql://stockroom_app:connpass@ep-dev.neon.tech/neondb?sslmode=require";
    const ownerUrl =
      "postgresql://neondb_owner:ownerpass@ep-dev.neon.tech/neondb?sslmode=require";

    const resolvedUnsetAuth = getRuntimeDbConnection({
      CONNECTOR_DATABASE_URL: connectorUrl,
      DATABASE_URL: ownerUrl,
    });
    expect(resolvedUnsetAuth.source).toBe("direct_dev");
    expect(resolvedUnsetAuth.connectionString).toBe(connectorUrl);

    const resolvedLoopback = getRuntimeDbConnection({
      BETTER_AUTH_URL: "http://localhost:8787",
      CONNECTOR_DATABASE_URL: connectorUrl,
      DATABASE_URL: ownerUrl,
    });
    expect(resolvedLoopback.source).toBe("direct_dev");
    expect(resolvedLoopback.connectionString).toBe(connectorUrl);

    const devUrl =
      "postgresql://stockroom_app:devpass@ep-dev.neon.tech/neondb?sslmode=require";
    const resolvedDbOnly = getRuntimeDbConnection({
      DATABASE_URL: devUrl,
    });
    expect(resolvedDbOnly.source).toBe("direct_dev");
    expect(resolvedDbOnly.connectionString).toBe(devUrl);
  });

  it("fails closed in production when HYPERDRIVE is missing and refuses fallback to DATABASE_URL or CONNECTOR_DATABASE_URL", () => {
    const prodUrl = "https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev";
    const connectorUrl =
      "postgresql://stockroom_app:connpass@ep-prod.neon.tech/neondb?sslmode=require";
    const ownerUrl =
      "postgresql://neondb_owner:ownerpass@ep-prod.neon.tech/neondb?sslmode=require";

    expect(() =>
      getRuntimeDbConnection({
        BETTER_AUTH_URL: prodUrl,
        CONNECTOR_DATABASE_URL: connectorUrl,
        DATABASE_URL: ownerUrl,
      })
    ).toThrow(/Production Worker requires the HYPERDRIVE binding/i);

    const hyperdriveUrl = "postgresql://stockroom_app:pass@127.0.0.1:5432/neondb";
    const resolvedProd = getRuntimeDbConnection({
      BETTER_AUTH_URL: prodUrl,
      HYPERDRIVE: { connectionString: hyperdriveUrl } as Hyperdrive,
      CONNECTOR_DATABASE_URL: connectorUrl,
      DATABASE_URL: ownerUrl,
    });
    expect(resolvedProd.source).toBe("hyperdrive");
    expect(resolvedProd.connectionString).toBe(hyperdriveUrl);
  });

  it("detects and blocks privileged neondb_owner URIs at Worker runtime", () => {
    expect(
      isPrivilegedOwnerUri("postgresql://neondb_owner:secret@host/neondb")
    ).toBe(true);
    expect(
      isPrivilegedOwnerUri("postgresql://stockroom_app:secret@host/neondb")
    ).toBe(false);

    expect(() =>
      getRuntimeDbConnection({
        DATABASE_URL: "postgresql://neondb_owner:owner_secret@host/neondb?sslmode=require",
      })
    ).toThrow(/stockroom_app/i);

    expect(() =>
      getRuntimeDbConnection({
        CONNECTOR_DATABASE_URL:
          "postgresql://neondb_owner:owner_secret@host/neondb?sslmode=require",
      })
    ).toThrow(/stockroom_app/i);

    expect(() =>
      getRuntimeDbConnection({
        HYPERDRIVE: {
          connectionString: "postgresql://neondb_owner:owner_secret@127.0.0.1:5432/neondb",
        } as Hyperdrive,
      })
    ).toThrow(/stockroom_app/i);
  });

  it("forTenant wraps queries in BEGIN -> set_config('app.tenant_id', $1, true) -> COMMIT and rolls back on failure", async () => {
    const trace: Array<{ sql: string; params: unknown[] }> = [];
    const runner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      trace.push({ sql: sqlText, params });
      return [] as T[];
    };

    const ok = await forTenant(
      {
        env: {},
        auth: { orgId: "org_tx_a", userId: "usr_1", role: "admin" },
        runSalesQuery: runner,
      },
      async (tx) => {
        await tx.query("SELECT 1", []);
        return tx.orgId;
      }
    );
    expect(ok).toBe("org_tx_a");
    expect(trace.map((t) => t.sql)).toEqual([
      "BEGIN",
      "SELECT set_config('app.tenant_id', $1, true)",
      "SELECT 1",
      "COMMIT",
    ]);
    expect(trace[1]?.params).toEqual(["org_tx_a"]);

    trace.length = 0;
    await expect(
      forTenant(
        {
          env: {},
          auth: { orgId: "org_tx_a", userId: "usr_1", role: "admin" },
          runSalesQuery: runner,
        },
        async (tx) => {
          await tx.query("INSERT INTO public.orders ...", []);
          throw new Error("Simulated write failure");
        }
      )
    ).rejects.toThrow("Simulated write failure");

    expect(trace.map((t) => t.sql)).toEqual([
      "BEGIN",
      "SELECT set_config('app.tenant_id', $1, true)",
      "INSERT INTO public.orders ...",
      "ROLLBACK",
    ]);

    await expect(
      forTenant(
        {
          env: {},
          auth: { orgId: "   ", userId: "usr_1", role: "admin" },
          runSalesQuery: runner,
        },
        async () => "nope"
      )
    ).rejects.toThrow(/auth\.orgId/i);
  });
});
