import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createFetchHandler } from "../src/index";
import {
  createTenantEnvelope,
  resolveTenantContext,
  tenantKey,
  tenantObjectName,
  TenantResolutionError,
  withTenantPrompt,
  withTenantResource,
  withTenantTool,
  type TenantContext,
} from "../src/tenant";
import { getTenantRouting, setTenantRouting } from "../src/org-db";
import { forTenant, resolveTenantDbConnection } from "../src/db/tenant-router";
import type { QueryRunner } from "../src/db/sales-queries";
import { provisionUserAndMcpToken } from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

function parseMcpResponse(text: string): Record<string, unknown> {
  if (text.startsWith("event:") || text.includes("data:")) {
    const dataLine = text.split("\n").find((line) => line.startsWith("data:"));
    if (!dataLine) {
      throw new Error(`SSE response did not contain data line: ${text}`);
    }
    return JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
  }
  return JSON.parse(text) as Record<string, unknown>;
}

async function callMcp(
  app: { fetch: (req: Request, env: typeof testEnv, ctx: ExecutionContext) => Promise<Response> },
  token: string,
  body: Record<string, unknown>
): Promise<{ status: number; json: Record<string, unknown> }> {
  const request = new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${token}`,
      Host: "localhost",
    },
    body: JSON.stringify(body),
  });
  const ctx = createExecutionContext();
  const response = await app.fetch(request, testEnv, ctx);
  await waitOnExecutionContext(ctx);
  return {
    status: response.status,
    json: parseMcpResponse(await response.text()),
  };
}

class IsolatedDbMock {
  readonly label: string;
  readonly setConfigs: string[] = [];
  private activeTenant: string | null = null;
  readonly customers = new Map<string, { orgId: string; name: string; city: string }>();
  readonly products = new Map<string, { orgId: string; name: string; price: string }>();
  readonly orders: Array<{
    orgId: string;
    orderId: string;
    customerId: string;
    orderDate: string;
    status: string;
  }> = [];

  constructor(label: string) {
    this.label = label;
  }

  seed(orgId: string, suffix: string, price: string) {
    this.customers.set(`CUST-${suffix}`, {
      orgId,
      name: `Customer ${suffix}`,
      city: this.label === "shared" ? "Karachi" : "Lahore",
    });
    this.products.set(`PRD-${suffix}`, {
      orgId,
      name: `Product ${suffix}`,
      price,
    });
    this.orders.push({
      orgId,
      orderId: `ORD-INIT-${suffix}`,
      customerId: `CUST-${suffix}`,
      orderDate: "2025-11-01",
      status: "fulfilled",
    });
  }

  runner(): QueryRunner {
    return async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ): Promise<T[]> => {
      if (sqlText === "BEGIN") {
        return [] as T[];
      }
      if (sqlText === "COMMIT" || sqlText === "ROLLBACK") {
        this.activeTenant = null;
        return [] as T[];
      }
      if (sqlText.startsWith("SELECT set_config('app.tenant_id'")) {
        this.activeTenant = String(params[0] ?? "");
        this.setConfigs.push(this.activeTenant);
        return [{ set_config: this.activeTenant }] as unknown as T[];
      }

      const tenant = this.activeTenant;
      if (!tenant) {
        return [] as T[];
      }

      if (sqlText.includes("FROM public.orders o") && sqlText.includes("COUNT")) {
        const filtered = this.orders.filter((o) => o.orgId === tenant);
        return filtered.map((o) => {
          const c = this.customers.get(o.customerId);
          return {
            order_id: o.orderId,
            order_date: o.orderDate,
            status: o.status,
            customer_id: o.customerId,
            customer_name: c?.name ?? "Unknown",
            customer_city: c?.city ?? "Unknown",
            line_count: 1,
            total_units: 1,
            order_total: "25.00",
          };
        }) as unknown as T[];
      }

      if (sqlText.includes("FROM public.customers") && sqlText.includes("customer_id = $2")) {
        const cid = String(params[1] ?? "");
        const cust = this.customers.get(cid);
        if (!cust || cust.orgId !== tenant) return [] as T[];
        return [{ customer_id: cid, name: cust.name, city: cust.city }] as unknown as T[];
      }

      if (sqlText.includes("FROM public.products")) {
        const pids = (params[1] as string[] | undefined) ?? [];
        const rows = pids
          .map((pid) => {
            const p = this.products.get(pid);
            if (!p || p.orgId !== tenant) return null;
            return {
              product_id: pid,
              name: p.name,
              catalog_unit_price: p.price,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));
        return rows as unknown as T[];
      }

      if (sqlText.includes("INSERT INTO public.orders")) {
        const [orgId, orderId, customerId, orderDate, status] = params as string[];
        this.orders.push({ orgId, orderId, customerId, orderDate, status });
        return [] as T[];
      }

      if (sqlText.includes("INSERT INTO public.order_items")) {
        return [] as T[];
      }

      return [] as T[];
    };
  }
}

describe("Step 07 Tasks 1 & 2: Tenant Context Module & Hybrid Shared/Dedicated DB Router", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("builds strict tenantKey, tenantObjectName, and TenantEnvelope helpers and rejects invalid inputs", () => {
    const ctx: TenantContext = {
      orgId: "org-123",
      userId: "user-456",
      role: "admin",
      tier: "shared",
      companyName: "Stockroom Co",
      clientId: "client-1",
      scopes: ["sales:read"],
      requestId: "req-789",
      databaseBindingName: "HYPERDRIVE",
    };

    expect(tenantKey(ctx, "settings")).toBe("org:org-123:settings");
    expect(tenantKey(ctx, "drafts", "ORD-1")).toBe("org:org-123:drafts:ORD-1");
    expect(tenantObjectName(ctx)).toBe("org:org-123:user:user-456");
    expect(tenantObjectName(ctx, "org")).toBe("org:org-123");
    expect(createTenantEnvelope(ctx)).toEqual({
      orgId: "org-123",
      userId: "user-456",
      requestId: "req-789",
    });

    expect(() => tenantKey(ctx)).toThrow(/at least one key segment/i);
    expect(() => tenantKey(ctx, "  ")).toThrow(/Invalid tenant key/i);
    expect(() => tenantKey(ctx, "../other-org")).toThrow(/Invalid tenant key/i);
    expect(() => tenantKey({ orgId: "" }, "settings")).toThrow(/Invalid tenant key/i);
    expect(() => tenantObjectName({ orgId: "org-1", userId: "" })).toThrow(
      /Invalid tenant key/i
    );
  });

  it("passes resolved TenantContext to tool, resource, and prompt wrappers without tool inputs", async () => {
    const activeTenant: TenantContext = {
      orgId: "org-ctx",
      userId: "usr-ctx",
      role: "member",
      tier: "enterprise",
      companyName: "Enterprise Retail",
      clientId: "cli-1",
      scopes: ["sales:read"],
      requestId: "req-ctx",
      databaseBindingName: "ENTERPRISE_HYPERDRIVE",
    };
    const getCtx = () => activeTenant;

    const toolFn = withTenantTool(getCtx, (tenant, args: { limit: number }) => ({
      orgId: tenant.orgId,
      tier: tenant.tier,
      limit: args.limit,
    }));
    const resourceFn = withTenantResource(
      getCtx,
      (tenant, uri, vars: { itemId: string }) => ({
        orgId: tenant.orgId,
        uri: uri.toString(),
        itemId: vars.itemId,
      })
    );
    const promptFn = withTenantPrompt(getCtx, (tenant, args: { topic: string }) => ({
      orgId: tenant.orgId,
      role: tenant.role,
      topic: args.topic,
    }));

    expect(await toolFn({ limit: 5 })).toEqual({
      orgId: "org-ctx",
      tier: "enterprise",
      limit: 5,
    });
    expect(
      await resourceFn(new URL("stockroom://orders/1"), { itemId: "1" })
    ).toEqual({
      orgId: "org-ctx",
      uri: "stockroom://orders/1",
      itemId: "1",
    });
    expect(await promptFn({ topic: "revenue" })).toEqual({
      orgId: "org-ctx",
      role: "member",
      topic: "revenue",
    });
  });

  it("resolves { orgId, userId, role, tier } from D1, defaults new orgs to shared, and rejects missing/removed membership", async () => {
    const user = await provisionUserAndMcpToken(testEnv);

    const routing = await getTenantRouting(testEnv.AUTH_DB, user.orgId);
    expect(routing).toEqual({
      orgId: user.orgId,
      tier: "shared",
      databaseBindingName: "HYPERDRIVE",
    });

    const ctx = await resolveTenantContext(testEnv.AUTH_DB, {
      userId: user.userId,
      orgId: user.orgId,
      clientId: user.clientId,
      scopes: ["sales:read"],
      requestId: "req-1",
    });
    expect(ctx).toMatchObject({
      orgId: user.orgId,
      userId: user.userId,
      role: "admin",
      tier: "shared",
      databaseBindingName: "HYPERDRIVE",
    });

    await expect(
      resolveTenantContext(testEnv.AUTH_DB, {
        userId: "",
        orgId: user.orgId,
      })
    ).rejects.toBeInstanceOf(TenantResolutionError);

    await expect(
      resolveTenantContext(testEnv.AUTH_DB, {
        userId: user.userId,
        orgId: "nonexistent-org",
      })
    ).rejects.toThrow(/membership/i);
  });

  it("immediately blocks removed members and revokes admin privileges on demotion using the same JWT", async () => {
    const adminUser = await provisionUserAndMcpToken(testEnv);
    const app = createFetchHandler({
      runSalesQuery: new IsolatedDbMock("shared").runner(),
    });

    // Active admin can call admin-only list_company_members
    const adminCall = await callMcp(app, adminUser.accessToken, {
      jsonrpc: "2.0",
      id: "before-demotion",
      method: "tools/call",
      params: { name: "list_company_members", arguments: {} },
    });
    expect(adminCall.status).toBe(200);
    expect((adminCall.json.result as { isError?: boolean }).isError).toBeUndefined();

    // Demote user from admin -> member in D1 without issuing a new token
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'member' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(adminUser.userId, adminUser.orgId)
      .run();

    const demotedCall = await callMcp(app, adminUser.accessToken, {
      jsonrpc: "2.0",
      id: "after-demotion",
      method: "tools/call",
      params: { name: "list_company_members", arguments: {} },
    });
    expect(demotedCall.status).toBe(200);
    expect((demotedCall.json.result as { isError?: boolean }).isError).toBe(true);
    expect(
      (demotedCall.json.result as { structuredContent: { error: string } }).structuredContent
        .error
    ).toBe("FORBIDDEN");

    // Remove member completely from D1 -> next request fails at HTTP 403
    await testEnv.AUTH_DB.prepare(
      `DELETE FROM "member" WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(adminUser.userId, adminUser.orgId)
      .run();

    const removedCall = await callMcp(app, adminUser.accessToken, {
      jsonrpc: "2.0",
      id: "after-removal",
      method: "tools/call",
      params: { name: "describe_schema", arguments: {} },
    });
    expect(removedCall.status).toBe(403);
  });

  it("routes shared vs enterprise Hyperdrive bindings strictly and fails closed on misconfiguration", () => {
    const sharedEnv = {
      BETTER_AUTH_URL: "https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev",
      HYPERDRIVE: {
        connectionString: "postgresql://stockroom_app:pass@127.0.0.1:5432/shared_db",
      } as Hyperdrive,
      ENTERPRISE_RETAILER_HD: {
        connectionString: "postgresql://stockroom_app:pass@127.0.0.1:5432/enterprise_db",
      } as Hyperdrive,
    };

    const sharedConn = resolveTenantDbConnection(sharedEnv, {
      orgId: "org-shared",
      tier: "shared",
      databaseBindingName: "HYPERDRIVE",
    });
    expect(sharedConn).toEqual({
      connectionString: "postgresql://stockroom_app:pass@127.0.0.1:5432/shared_db",
      source: "hyperdrive",
      tier: "shared",
      bindingName: "HYPERDRIVE",
    });

    const enterpriseConn = resolveTenantDbConnection(sharedEnv, {
      orgId: "org-ent",
      tier: "enterprise",
      databaseBindingName: "ENTERPRISE_RETAILER_HD",
    });
    expect(enterpriseConn).toEqual({
      connectionString: "postgresql://stockroom_app:pass@127.0.0.1:5432/enterprise_db",
      source: "enterprise_hyperdrive",
      tier: "enterprise",
      bindingName: "ENTERPRISE_RETAILER_HD",
    });

    // Negative: enterprise cannot point to shared HYPERDRIVE or fall back when binding is missing
    expect(() =>
      resolveTenantDbConnection(sharedEnv, {
        orgId: "org-ent",
        tier: "enterprise",
        databaseBindingName: "HYPERDRIVE",
      })
    ).toThrow(/cannot fall back to shared/i);

    expect(() =>
      resolveTenantDbConnection(sharedEnv, {
        orgId: "org-ent",
        tier: "enterprise",
        databaseBindingName: "MISSING_ENTERPRISE_HD",
      })
    ).toThrow(/Dedicated Hyperdrive binding 'MISSING_ENTERPRISE_HD' is required/i);

    // Negative: shared cannot point to another binding name
    expect(() =>
      resolveTenantDbConnection(sharedEnv, {
        orgId: "org-shared",
        tier: "shared",
        databaseBindingName: "ENTERPRISE_RETAILER_HD",
      })
    ).toThrow(/Shared-tier tenants must use the 'HYPERDRIVE' binding/i);

    // Negative: enterprise Hyperdrive connectionString using neondb_owner must be rejected
    expect(() =>
      resolveTenantDbConnection(
        {
          ENTERPRISE_RETAILER_HD: {
            connectionString: "postgresql://neondb_owner:secret@host/db",
          } as Hyperdrive,
        },
        {
          orgId: "org-ent",
          tier: "enterprise",
          databaseBindingName: "ENTERPRISE_RETAILER_HD",
        }
      )
    ).toThrow(/stockroom_app/i);

    // Verify tool TenantTx hides infrastructure tier & binding details
    return forTenant(
      {
        env: sharedEnv,
        auth: {
          orgId: "org-ent",
          userId: "u-1",
          role: "admin",
          tier: "enterprise",
          databaseBindingName: "ENTERPRISE_RETAILER_HD",
        },
        runSalesQueryByBinding: {
          ENTERPRISE_RETAILER_HD: async () => [],
        },
      },
      async (tx) => {
        expect(Object.keys(tx).sort()).toEqual(["orgId", "query", "role", "userId"]);
      }
    );
  });

  it("isolates shared and enterprise tenants across separate databases behind the router while ignoring forged org arguments", async () => {
    const sharedUser = await provisionUserAndMcpToken(testEnv);
    const enterpriseUser = await provisionUserAndMcpToken(testEnv);

    await setTenantRouting(testEnv.AUTH_DB, {
      orgId: enterpriseUser.orgId,
      tier: "enterprise",
      databaseBindingName: "ENTERPRISE_ACME_HYPERDRIVE",
    });

    const sharedDb = new IsolatedDbMock("shared");
    sharedDb.seed(sharedUser.orgId, "SHARED", "25.00");

    const enterpriseDb = new IsolatedDbMock("enterprise");
    enterpriseDb.seed(enterpriseUser.orgId, "ENT", "199.00");

    const app = createFetchHandler({
      runSalesQueryByBinding: {
        HYPERDRIVE: sharedDb.runner(),
        ENTERPRISE_ACME_HYPERDRIVE: enterpriseDb.runner(),
      },
    });

    // Shared tenant queries hit sharedDb only, even if forged org_id is sent in arguments
    const sharedList = await callMcp(app, sharedUser.accessToken, {
      jsonrpc: "2.0",
      id: "shared-list",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { org_id: enterpriseUser.orgId },
      },
    });
    expect(sharedList.status).toBe(200);
    const sharedOrders = (
      sharedList.json.result as {
        structuredContent: { orders: Array<{ orderId: string }> };
      }
    ).structuredContent.orders;
    expect(sharedOrders.map((o) => o.orderId)).toEqual(["ORD-INIT-SHARED"]);
    expect(sharedDb.setConfigs).toContain(sharedUser.orgId);
    expect(enterpriseDb.setConfigs).not.toContain(sharedUser.orgId);

    // Enterprise tenant queries hit enterpriseDb only
    const entList = await callMcp(app, enterpriseUser.accessToken, {
      jsonrpc: "2.0",
      id: "ent-list",
      method: "tools/call",
      params: { name: "list_orders", arguments: {} },
    });
    expect(entList.status).toBe(200);
    const entOrders = (
      entList.json.result as {
        structuredContent: { orders: Array<{ orderId: string }> };
      }
    ).structuredContent.orders;
    expect(entOrders.map((o) => o.orderId)).toEqual(["ORD-INIT-ENT"]);
    expect(enterpriseDb.setConfigs).toContain(enterpriseUser.orgId);
    expect(sharedDb.setConfigs).not.toContain(enterpriseUser.orgId);

    // Enterprise write lands solely in enterpriseDb
    const entCreate = await callMcp(app, enterpriseUser.accessToken, {
      jsonrpc: "2.0",
      id: "ent-create",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-ENT",
          items: [{ productId: "PRD-ENT", quantity: 2 }],
        },
      },
    });
    expect(entCreate.status).toBe(200);
    expect(enterpriseDb.orders).toHaveLength(2);
    expect(sharedDb.orders).toHaveLength(1);
  });
});
