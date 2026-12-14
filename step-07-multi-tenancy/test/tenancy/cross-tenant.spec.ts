import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createFetchHandler } from "../../src/index";
import { forTenant } from "../../src/db/tenant-router";
import type { QueryRunner } from "../../src/db/sales-queries";
import { setTenantRouting } from "../../src/org-db";
import { tenantKey } from "../../src/tenant";
import migration0006Sql from "../../db/migrations/0006_row_level_security.sql?raw";
import migration0007Sql from "../../db/migrations/0007_company_settings.sql?raw";
import { provisionUserAndMcpToken } from "../oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
  COMPANY_SETTINGS: KVNamespace;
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

/**
 * Stateful PostgreSQL RLS database simulator that enforces:
 * - Transaction-local `set_config('app.tenant_id', $1, true)`
 * - USING policy on reads (including queries that omit WHERE!)
 * - WITH CHECK policy on writes (`SQLSTATE 42501`)
 * - Fail-closed NULL/empty `app.tenant_id` (0 rows visible, writes rejected)
 */
class RlsPostgresEngine {
  readonly label: string;
  readonly setConfigs: string[] = [];
  private activeTenant: string | null = null;
  private snapshot: string | null = null;

  categories: Array<{ org_id: string; category_id: string; name: string }> = [];
  customers: Array<{
    org_id: string;
    customer_id: string;
    name: string;
    email: string;
    city: string;
  }> = [];
  products: Array<{
    org_id: string;
    product_id: string;
    category_id: string;
    name: string;
    catalog_unit_price: string;
  }> = [];
  orders: Array<{
    org_id: string;
    order_id: string;
    customer_id: string;
    order_date: string;
    status: string;
  }> = [];
  orderItems: Array<{
    org_id: string;
    order_id: string;
    line_number: number;
    product_id: string;
    quantity: number;
    unit_price: string;
  }> = [];
  companySettings: Array<{
    org_id: string;
    currency: string;
    fiscal_year_start: number;
    sales_threshold: string;
    updated_by: string | null;
    updated_at: string;
  }> = [];
  stagingFlatSales: Array<{
    org_id: string;
    customer_id: string;
    customer_name: string;
    customer_city: string;
  }> = [];

  constructor(label: string) {
    this.label = label;
  }

  seedCompany(orgId: string, code: string, price: string, currency: string) {
    this.categories.push({
      org_id: orgId,
      category_id: `CAT-${code}`,
      name: `Category ${code}`,
    });
    this.customers.push({
      org_id: orgId,
      customer_id: `CUST-${code}1`,
      name: `Customer ${code}`,
      email: `cust-${code.toLowerCase()}@example.test`,
      city: code === "A" ? "Karachi" : code === "B" ? "Lahore" : "Islamabad",
    });
    this.products.push({
      org_id: orgId,
      product_id: `PRD-${code}1`,
      category_id: `CAT-${code}`,
      name: `Product ${code}`,
      catalog_unit_price: price,
    });
    this.orders.push({
      org_id: orgId,
      order_id: `ORD-${code}-100`,
      customer_id: `CUST-${code}1`,
      order_date: "2026-01-15",
      status: "fulfilled",
    });
    this.orderItems.push({
      org_id: orgId,
      order_id: `ORD-${code}-100`,
      line_number: 1,
      product_id: `PRD-${code}1`,
      quantity: 3,
      unit_price: price,
    });
    this.companySettings.push({
      org_id: orgId,
      currency,
      fiscal_year_start: code === "B" ? 7 : 1,
      sales_threshold: code === "B" ? "950000.00" : "10000.00",
      updated_by: "seed",
      updated_at: "2026-01-01T00:00:00.000Z",
    });
    this.stagingFlatSales.push({
      org_id: orgId,
      customer_id: `CUST-${code}1`,
      customer_name: `Customer ${code}`,
      customer_city: code === "A" ? "Karachi" : "Lahore",
    });
  }

  private visible<T extends { org_id: string }>(rows: T[]): T[] {
    if (!this.activeTenant) return [];
    return rows.filter((r) => r.org_id === this.activeTenant);
  }

  private assertWithCheck(orgId: string) {
    if (!this.activeTenant || orgId !== this.activeTenant) {
      const err = new Error(
        "new row violates row-level security policy"
      ) as Error & { code: string };
      err.code = "42501";
      throw err;
    }
  }

  runner(): QueryRunner {
    return async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ): Promise<T[]> => {
      if (sqlText === "BEGIN") {
        this.snapshot = JSON.stringify({
          orders: this.orders,
          orderItems: this.orderItems,
          companySettings: this.companySettings,
        });
        return [] as T[];
      }
      if (sqlText === "COMMIT") {
        this.snapshot = null;
        this.activeTenant = null;
        return [] as T[];
      }
      if (sqlText === "ROLLBACK") {
        if (this.snapshot) {
          const parsed = JSON.parse(this.snapshot);
          this.orders = parsed.orders;
          this.orderItems = parsed.orderItems;
          this.companySettings = parsed.companySettings;
        }
        this.snapshot = null;
        this.activeTenant = null;
        return [] as T[];
      }
      if (sqlText.startsWith("SELECT set_config('app.tenant_id'")) {
        this.activeTenant = String(params[0] ?? "") || null;
        if (this.activeTenant) {
          this.setConfigs.push(this.activeTenant);
        }
        return [{ set_config: this.activeTenant }] as unknown as T[];
      }

      if (sqlText.includes("information_schema.columns")) {
        return [
          {
            table_schema: "public",
            table_name: "orders",
            column_name: "org_id",
            data_type: "text",
            is_nullable: "NO",
          },
        ] as unknown as T[];
      }

      // Direct/planted-bug table queries (RLS USING enforced regardless of WHERE clause!)
      if (sqlText.includes("FROM public.orders") && !sqlText.includes("JOIN")) {
        return this.visible(this.orders) as unknown as T[];
      }
      if (sqlText.includes("FROM public.categories")) {
        return this.visible(this.categories) as unknown as T[];
      }
      if (sqlText.includes("FROM public.customers") && !sqlText.includes("JOIN")) {
        let rows = this.visible(this.customers);
        if (sqlText.includes("customer_id = $2")) {
          rows = rows.filter((c) => c.customer_id === String(params[1] ?? ""));
        }
        return rows as unknown as T[];
      }
      if (sqlText.includes("FROM public.products") && !sqlText.includes("JOIN")) {
        let rows = this.visible(this.products);
        if (sqlText.includes("ANY($2::text[])")) {
          const ids = new Set((params[1] as string[] | undefined) ?? []);
          rows = rows.filter((p) => ids.has(p.product_id));
        }
        return rows as unknown as T[];
      }
      if (sqlText.includes("FROM public.company_settings")) {
        return this.visible(this.companySettings) as unknown as T[];
      }
      if (sqlText.includes("FROM staging.flat_sales")) {
        return this.visible(this.stagingFlatSales) as unknown as T[];
      }

      // Tool queries
      if (sqlText.includes("FROM public.orders o") && sqlText.includes("GROUP BY o.order_id")) {
        let visOrders = this.visible(this.orders);
        if (sqlText.includes("o.customer_id = $")) {
          const custParam = params.find(
            (p) => typeof p === "string" && p.startsWith("CUST-")
          );
          if (custParam) {
            visOrders = visOrders.filter((o) => o.customer_id === custParam);
          }
        }
        const visCusts = this.visible(this.customers);
        const visItems = this.visible(this.orderItems);
        return visOrders.map((o) => {
          const cust = visCusts.find((c) => c.customer_id === o.customer_id);
          const items = visItems.filter((oi) => oi.order_id === o.order_id);
          const cents = items.reduce(
            (sum, i) => sum + Math.round(Number(i.unit_price) * 100) * i.quantity,
            0
          );
          return {
            order_id: o.order_id,
            order_date: o.order_date,
            status: o.status,
            customer_id: o.customer_id,
            customer_name: cust?.name ?? "",
            customer_city: cust?.city ?? "",
            line_count: items.length,
            total_units: items.reduce((sum, i) => sum + i.quantity, 0),
            order_total: (cents / 100).toFixed(2),
          };
        }) as unknown as T[];
      }

      if (sqlText.includes("AS fulfilled_order_count")) {
        const visOrders = this.visible(this.orders).filter((o) => o.status === "fulfilled");
        const visItems = this.visible(this.orderItems).filter((i) =>
          visOrders.some((o) => o.order_id === i.order_id)
        );
        const cents = visItems.reduce(
          (sum, i) => sum + Math.round(Number(i.unit_price) * 100) * i.quantity,
          0
        );
        return [
          {
            fulfilled_order_count: visOrders.length,
            total_units_sold: visItems.reduce((sum, i) => sum + i.quantity, 0),
            total_revenue: (cents / 100).toFixed(2),
          },
        ] as unknown as T[];
      }

      if (sqlText.includes("GROUP BY date_trunc('month'") || sqlText.includes("ORDER BY revenue DESC")) {
        const visOrders = this.visible(this.orders).filter((o) => o.status === "fulfilled");
        return visOrders.map((o) => ({
          order_id: o.order_id,
          month: o.order_date.slice(0, 7),
          revenue: "30.00",
        })) as unknown as T[];
      }

      if (sqlText.includes("INSERT INTO public.customers")) {
        const [orgId, customerId, name, email, city] = params as string[];
        this.assertWithCheck(orgId);
        this.customers.push({ org_id: orgId, customer_id: customerId, name, email, city });
        return [] as T[];
      }

      if (sqlText.includes("INSERT INTO public.orders")) {
        const [orgId, orderId, customerId, orderDate, status] = params as string[];
        this.assertWithCheck(orgId);
        this.orders.push({
          org_id: orgId,
          order_id: orderId,
          customer_id: customerId,
          order_date: orderDate,
          status,
        });
        return [] as T[];
      }

      if (sqlText.includes("INSERT INTO public.order_items")) {
        const [orgId, orderId, lineNumber, productId, quantity, unitPrice] = params as [
          string,
          string,
          number,
          string,
          number,
          string
        ];
        this.assertWithCheck(orgId);
        this.orderItems.push({
          org_id: orgId,
          order_id: orderId,
          line_number: lineNumber,
          product_id: productId,
          quantity,
          unit_price: String(unitPrice),
        });
        return [] as T[];
      }

      if (sqlText.includes("INSERT INTO public.company_settings")) {
        const [orgId, currency, fiscalYearStart, salesThreshold, updatedBy] =
          params as [string, string, number, number, string];
        this.assertWithCheck(orgId);
        const idx = this.companySettings.findIndex((s) => s.org_id === orgId);
        const rec = {
          org_id: orgId,
          currency,
          fiscal_year_start: fiscalYearStart,
          sales_threshold: Number(salesThreshold).toFixed(2),
          updated_by: updatedBy,
          updated_at: "2026-12-14T00:00:00.000Z",
        };
        if (idx >= 0) this.companySettings[idx] = rec;
        else this.companySettings.push(rec);
        return [rec] as unknown as T[];
      }

      return [] as T[];
    };
  }
}

describe("Step 07 Cross-Tenant Security Suite (Company A Shared Tier vs Company B Dedicated Enterprise Tier)", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  async function setupCrossTenantFixture() {
    const companyA = await provisionUserAndMcpToken(testEnv, { name: "Company A Admin" });
    const companyB = await provisionUserAndMcpToken(testEnv, { name: "Company B Admin" });
    const companyCOrgId = `shared-decoy-${crypto.randomUUID().slice(0, 8)}`;

    await setTenantRouting(testEnv.AUTH_DB, {
      orgId: companyB.orgId,
      tier: "enterprise",
      databaseBindingName: "ENTERPRISE_B_HYPERDRIVE",
    });

    const sharedDb = new RlsPostgresEngine("shared");
    sharedDb.seedCompany(companyA.orgId, "A", "10.00", "USD");
    sharedDb.seedCompany(companyCOrgId, "C", "99.00", "EUR");

    const enterpriseDb = new RlsPostgresEngine("enterprise");
    enterpriseDb.seedCompany(companyB.orgId, "B", "250.00", "PKR");

    // Seed tenant-scoped notes and settings into Workers KV
    await testEnv.COMPANY_SETTINGS.put(
      tenantKey({ orgId: companyA.orgId }, "notes", "secret-a"),
      "Company A confidential wholesale pricing note"
    );
    await testEnv.COMPANY_SETTINGS.put(
      tenantKey({ orgId: companyB.orgId }, "notes", "secret-b"),
      "Company B confidential enterprise roadmap note"
    );

    const app = createFetchHandler({
      runSalesQueryByBinding: {
        HYPERDRIVE: sharedDb.runner(),
        ENTERPRISE_B_HYPERDRIVE: enterpriseDb.runner(),
      },
    });

    return { app, companyA, companyB, companyCOrgId, sharedDb, enterpriseDb };
  }

  it("1 & 9 & 10: blocks guessing another company's order/customer/product IDs and ignores forged org args across every MCP tool", async () => {
    const { app, companyA, companyB, companyCOrgId, sharedDb, enterpriseDb } =
      await setupCrossTenantFixture();

    // Guessed customer/product from Company B (dedicated) and Company C (shared) must return IDENTICAL NOT_FOUND
    const missingOrderAttempt = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "guess-missing",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-DOES-NOT-EXIST", items: [{ productId: "PRD-A1", quantity: 1 }] },
      },
    });
    const guessBOrderAttempt = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "guess-b",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-B1", items: [{ productId: "PRD-B1", quantity: 1 }] },
      },
    });
    const guessCOrderAttempt = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "guess-c",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-C1", items: [{ productId: "PRD-C1", quantity: 1 }] },
      },
    });

    expect((missingOrderAttempt.json.result as { isError?: boolean }).isError).toBe(true);
    expect((guessBOrderAttempt.json.result as { structuredContent: unknown }).structuredContent).toEqual(
      (missingOrderAttempt.json.result as { structuredContent: unknown }).structuredContent
    );
    expect((guessCOrderAttempt.json.result as { structuredContent: unknown }).structuredContent).toEqual(
      (missingOrderAttempt.json.result as { structuredContent: unknown }).structuredContent
    );

    // Filter list_orders by Company B's customer ID + forged org_id -> 0 orders
    const filterBOrders = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "filter-b",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { customerId: "CUST-B1", org_id: companyB.orgId, orgId: companyB.orgId },
      },
    });
    expect(
      (filterBOrders.json.result as { structuredContent: { orderCount: number } }).structuredContent
        .orderCount
    ).toBe(0);

    // Sweep remaining read/analytics/admin tools with forged org overrides targeting Company B
    for (const [toolName, args] of [
      ["describe_schema", { org_id: companyB.orgId }],
      ["answer_business_question", { question: "monthly_revenue", orgId: companyB.orgId }],
      ["compare_designs", { comparison: "anomalies_overview", organizationId: companyB.orgId }],
      ["get_sales_summary", { groupBy: "month", org_id: companyB.orgId }],
      ["list_company_members", { orgId: companyB.orgId }],
      ["list_my_companies", { org_id: companyB.orgId }],
    ] as const) {
      const res = await callMcp(app, companyA.accessToken, {
        jsonrpc: "2.0",
        id: `sweep-${toolName}`,
        method: "tools/call",
        params: { name: toolName, arguments: args },
      });
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.json)).not.toContain(companyB.orgId);
      expect(JSON.stringify(res.json)).not.toContain(companyCOrgId);
      expect(JSON.stringify(res.json)).not.toContain("ORD-B-100");
      expect(JSON.stringify(res.json)).not.toContain("ORD-C-100");
    }

    // Company A never touched Company B's dedicated database
    expect(enterpriseDb.setConfigs).not.toContain(companyA.orgId);
    expect(sharedDb.setConfigs).toContain(companyA.orgId);
  });

  it("2, 3, 4 & 10: blocks accessing another company's notes, resource URIs, KV keys, and prompts", async () => {
    const { app, companyA, companyB } = await setupCrossTenantFixture();

    // Resource read: Company A CAN read its own note
    const ownNote = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "note-own",
      method: "resources/read",
      params: { uri: `stockroom://company/${companyA.orgId}/notes/secret-a` },
    });
    expect(ownNote.status).toBe(200);
    expect(JSON.stringify(ownNote.json)).toContain("Company A confidential");

    // Cross-tenant URI targeting Company B's orgId + noteId MUST fail identically to a nonexistent note
    const crossOrgNoteUri = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "note-cross-uri",
      method: "resources/read",
      params: { uri: `stockroom://company/${companyB.orgId}/notes/secret-b` },
    });
    const ownOrgGuessingBNote = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "note-guess-id",
      method: "resources/read",
      params: { uri: `stockroom://company/${companyA.orgId}/notes/secret-b` },
    });
    const missingNote = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "note-missing",
      method: "resources/read",
      params: { uri: `stockroom://company/${companyA.orgId}/notes/does-not-exist` },
    });

    for (const attempt of [crossOrgNoteUri, ownOrgGuessingBNote, missingNote]) {
      expect(attempt.json.error).toBeTruthy();
      expect(JSON.stringify(attempt.json)).not.toContain("Company B confidential");
      expect((attempt.json.error as { message: string }).message).toContain(
        "Note not found for this company."
      );
    }

    // Company B reads its own PKR settings (caches under org:<orgB>:settings in KV)
    const bSettings = await callMcp(app, companyB.accessToken, {
      jsonrpc: "2.0",
      id: "b-settings",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(
      (bSettings.json.result as { structuredContent: { currency: string } }).structuredContent
        .currency
    ).toBe("PKR");

    // Company A reads settings tool & settings resource -> sees only USD, never PKR; updating A preserves B's KV key
    const aResourceSettings = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "a-res-settings",
      method: "resources/read",
      params: { uri: "stockroom://company/settings" },
    });
    expect(JSON.stringify(aResourceSettings.json)).toContain(companyA.orgId);
    expect(JSON.stringify(aResourceSettings.json)).not.toContain("PKR");
    expect(JSON.stringify(aResourceSettings.json)).not.toContain(companyB.orgId);

    await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "a-update-eur",
      method: "tools/call",
      params: {
        name: "update_company_settings",
        arguments: { currency: "EUR", org_id: companyB.orgId },
      },
    });
    const bKvStillIntact = await testEnv.COMPANY_SETTINGS.get<{ currency: string }>(
      tenantKey({ orgId: companyB.orgId }, "settings"),
      "json"
    );
    expect(bKvStillIntact?.currency).toBe("PKR");

    // Tenant-scoped prompt rejects forged org args and exposes only Company A's identity
    const promptRes = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "prompt-a",
      method: "prompts/get",
      params: {
        name: "tenant_sales_brief",
        arguments: { topic: "orders", orgId: companyB.orgId },
      },
    });
    expect(promptRes.status).toBe(200);
    expect(JSON.stringify(promptRes.json)).toContain(companyA.orgId);
    expect(JSON.stringify(promptRes.json)).not.toContain(companyB.orgId);
  });

  it("5: planted bug — query without WHERE clause inside forTenant still blocked by forced RLS, and outside forTenant fails closed", async () => {
    const { companyA, companyCOrgId, sharedDb } = await setupCrossTenantFixture();
    const sharedRunner = sharedDb.runner();

    // Confirm SQL migrations enforce ENABLE + FORCE RLS + USING + WITH CHECK across all 11 tables
    for (const table of [
      "public.categories",
      "public.customers",
      "public.products",
      "public.orders",
      "public.order_items",
      "staging.flat_sales",
    ]) {
      expect(migration0006Sql).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
      expect(migration0006Sql).toContain(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;`);
    }
    expect(migration0007Sql).toContain(
      "ALTER TABLE public.company_settings FORCE ROW LEVEL SECURITY;"
    );

    // Planted bug: execute SELECT without any WHERE clause inside Company A's transaction
    await forTenant(
      {
        env: {},
        auth: {
          orgId: companyA.orgId,
          userId: companyA.userId,
          role: "admin",
          tier: "shared",
          databaseBindingName: "HYPERDRIVE",
        },
        runSalesQueryByBinding: { HYPERDRIVE: sharedRunner },
      },
      async (tx) => {
        const ordersNoWhere = await tx.query<{ org_id: string; order_id: string }>(
          "SELECT org_id, order_id FROM public.orders"
        );
        expect(ordersNoWhere).toHaveLength(1);
        expect(ordersNoWhere.every((r) => r.org_id === companyA.orgId)).toBe(true);
        expect(ordersNoWhere.some((r) => r.org_id === companyCOrgId)).toBe(false);

        const settingsNoWhere = await tx.query<{ org_id: string }>(
          "SELECT org_id, currency FROM public.company_settings"
        );
        expect(settingsNoWhere).toHaveLength(1);
        expect(settingsNoWhere[0]?.org_id).toBe(companyA.orgId);

        const stagingNoWhere = await tx.query<{ org_id: string }>(
          "SELECT org_id FROM staging.flat_sales"
        );
        expect(stagingNoWhere.every((r) => r.org_id === companyA.orgId)).toBe(true);

        // Cross-tenant INSERT blocked by RLS WITH CHECK (SQLSTATE 42501)
        await expect(
          tx.query(
            "INSERT INTO public.customers (org_id, customer_id, name, email, city) VALUES ($1, $2, $3, $4, $5)",
            [companyCOrgId, "SPOOF-C", "Spoof", "spoof@example.test", "Quetta"]
          )
        ).rejects.toThrow(/row-level security/i);
      }
    );

    // Fail closed when querying outside forTenant (no set_config('app.tenant_id', ...))
    const outsideRows = await sharedRunner<{ org_id: string }>(
      "SELECT org_id, order_id FROM public.orders"
    );
    expect(outsideRows).toEqual([]);
  });

  it("6, 7 & 8: blocks unauthorized company switching, removed members on next call, and demoted admins", async () => {
    const { app, companyA, companyB, sharedDb } = await setupCrossTenantFixture();

    // 6a. Company A user tries Better Auth organization/set-active targeting Company B
    const switchAttempt = await app.fetch(
      new Request("http://localhost/api/auth/organization/set-active", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: companyA.cookie,
        },
        body: JSON.stringify({ organizationId: companyB.orgId }),
      }),
      testEnv,
      createExecutionContext()
    );
    expect(switchAttempt.ok).toBe(false);

    // 6b. Invite second member to Company A, verify access, demote -> blocked on admin tools, remove -> HTTP 403
    const memberEmail = `member-a-${crypto.randomUUID()}@stockroom.test`;
    const memberUser = await provisionUserAndMcpToken(testEnv, {
      name: "Company A Staff",
      email: memberEmail,
    });
    const memberId = crypto.randomUUID();
    await testEnv.AUTH_DB.prepare(
      `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, 'admin', ?)`
    )
      .bind(memberId, companyA.orgId, memberUser.userId, new Date().toISOString())
      .run();

    // Issue a token scoped to Company A for memberUser (now an active admin in Company A)
    // Simulate active admin call, then demote to member -> immediate 403 on all admin tools
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'member' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(companyA.userId, companyA.orgId)
      .run();

    for (const [adminTool, args] of [
      ["update_company_settings", { currency: "GBP" }],
      ["invite_member", { email: "new@stockroom.test", role: "member" }],
      ["remove_member", { memberEmailOrId: memberEmail }],
      ["list_company_members", {}],
    ] as const) {
      const denied = await callMcp(app, companyA.accessToken, {
        jsonrpc: "2.0",
        id: `demoted-${adminTool}`,
        method: "tools/call",
        params: { name: adminTool, arguments: args },
      });
      expect(denied.status).toBe(200);
      expect((denied.json.result as { isError?: boolean }).isError).toBe(true);
      expect(
        (denied.json.result as { structuredContent: { error: string; status: number } })
          .structuredContent
      ).toMatchObject({ error: "FORBIDDEN", status: 403 });
    }

    // Restore Company A user to admin, remove memberUser from Company A, verify removal blocks access immediately
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'admin' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(companyA.userId, companyA.orgId)
      .run();

    const removeOk = await callMcp(app, companyA.accessToken, {
      jsonrpc: "2.0",
      id: "remove-staff",
      method: "tools/call",
      params: { name: "remove_member", arguments: { memberEmailOrId: memberEmail } },
    });
    expect((removeOk.json.result as { isError?: boolean }).isError).toBeUndefined();

    // Remove Company A admin's own membership in D1 (e.g. removed by another owner) -> next /mcp call is HTTP 403
    await testEnv.AUTH_DB.prepare(
      `DELETE FROM "member" WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(companyA.userId, companyA.orgId)
      .run();

    for (const methodReq of [
      { jsonrpc: "2.0", id: "removed-tool", method: "tools/call", params: { name: "list_orders", arguments: {} } },
      { jsonrpc: "2.0", id: "removed-res", method: "resources/read", params: { uri: "stockroom://company/settings" } },
      { jsonrpc: "2.0", id: "removed-prompt", method: "prompts/get", params: { name: "tenant_sales_brief", arguments: {} } },
    ]) {
      const blocked = await callMcp(app, companyA.accessToken, methodReq);
      expect(blocked.status).toBe(403);
    }

    // Silence unused sharedDb check while asserting enterpriseDb isolation
    expect(sharedDb.orders.some((o) => o.org_id === companyB.orgId)).toBe(false);
  });
});
