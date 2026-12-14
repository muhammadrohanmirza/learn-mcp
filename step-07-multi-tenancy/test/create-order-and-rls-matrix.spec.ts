import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createFetchHandler } from "../src/index";
import { forTenant } from "../src/db/neon";
import type { QueryRunner } from "../src/db/sales-queries";
import { provisionUserAndMcpToken } from "./oauth-helper";
import migration0006Sql from "../db/migrations/0006_row_level_security.sql?raw";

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

async function callMcpWithWorker(
  app: { fetch: (req: Request, env: typeof testEnv, ctx: ExecutionContext) => Promise<Response> },
  token: string,
  body: Record<string, unknown>
) {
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
  expect(response.status).toBe(200);
  return parseMcpResponse(await response.text());
}

/**
 * Stateful in-memory PostgreSQL RLS simulator enforcing:
 * - Transaction lifecycle (BEGIN, set_config('app.tenant_id', $1, true), COMMIT, ROLLBACK)
 * - Row-level USING visibility and WITH CHECK write enforcement on every business/staging table
 * - Fail-closed NULL / '' behavior when `app.tenant_id` is unset
 */
class RlsMatrixDatabase {
  categories: Array<{ org_id: string; category_id: string; name: string }> = [];
  customers: Array<{ org_id: string; customer_id: string; name: string; email: string; city: string }> = [];
  products: Array<{
    org_id: string;
    product_id: string;
    category_id: string;
    name: string;
    catalog_unit_price: string;
  }> = [];
  orders: Array<{ org_id: string; order_id: string; customer_id: string; order_date: string; status: string }> = [];
  orderItems: Array<{
    org_id: string;
    order_id: string;
    line_number: number;
    product_id: string;
    quantity: number;
    unit_price: string;
  }> = [];
  stagingFlatSales: Array<{ org_id: string; customer_id: string; customer_name: string; customer_city: string }> = [];

  private currentTenantId: string | null = null;
  private snapshot: string | null = null;
  failOnOrderItemLineNumber: number | null = null;
  enforceWithCheck = true;

  private activeTenant(): string | null {
    return this.currentTenantId && this.currentTenantId.length > 0
      ? this.currentTenantId
      : null;
  }

  private filterVisible<T extends { org_id: string }>(rows: T[]): T[] {
    const tenant = this.activeTenant();
    if (!tenant) return [];
    return rows.filter((r) => r.org_id === tenant);
  }

  private assertWithCheck(rowOrgId: string): void {
    if (!this.enforceWithCheck) return;
    const tenant = this.activeTenant();
    if (!tenant || rowOrgId !== tenant) {
      const err = new Error(
        "new row violates row-level security policy for table"
      ) as Error & { code: string };
      err.code = "42501";
      throw err;
    }
  }

  seedTenant(orgId: string, label: string, customerId: string, productId: string, price: string) {
    this.categories.push({
      org_id: orgId,
      category_id: `CAT-${label}`,
      name: `Category ${label}`,
    });
    this.customers.push({
      org_id: orgId,
      customer_id: customerId,
      name: `Customer ${label}`,
      email: `${label.toLowerCase()}@example.test`,
      city: label === "A" ? "Karachi" : "Lahore",
    });
    this.products.push({
      org_id: orgId,
      product_id: productId,
      category_id: `CAT-${label}`,
      name: `Product ${label}`,
      catalog_unit_price: price,
    });
    this.orders.push({
      org_id: orgId,
      order_id: `ORD-SEED-${label}`,
      customer_id: customerId,
      order_date: "2025-06-15",
      status: "fulfilled",
    });
    this.orderItems.push({
      org_id: orgId,
      order_id: `ORD-SEED-${label}`,
      line_number: 1,
      product_id: productId,
      quantity: 2,
      unit_price: price,
    });
    this.stagingFlatSales.push({
      org_id: orgId,
      customer_id: customerId,
      customer_name: `Customer ${label}`,
      customer_city: label === "A" ? "Karachi" : "Lahore",
    });
  }

  createRunner(): QueryRunner {
    return async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ): Promise<T[]> => {
      if (sqlText === "BEGIN") {
        this.snapshot = JSON.stringify({
          categories: this.categories,
          customers: this.customers,
          products: this.products,
          orders: this.orders,
          orderItems: this.orderItems,
        });
        return [] as T[];
      }
      if (sqlText === "COMMIT") {
        this.snapshot = null;
        this.currentTenantId = null;
        return [] as T[];
      }
      if (sqlText === "ROLLBACK") {
        if (this.snapshot) {
          const parsed = JSON.parse(this.snapshot);
          this.categories = parsed.categories;
          this.customers = parsed.customers;
          this.products = parsed.products;
          this.orders = parsed.orders;
          this.orderItems = parsed.orderItems;
        }
        this.snapshot = null;
        this.currentTenantId = null;
        return [] as T[];
      }
      if (sqlText.includes("set_config('app.tenant_id'")) {
        this.currentTenantId = String(params[0] ?? "") || null;
        return [] as T[];
      }

      // RLS-filtered table reads (mirrors PG USING policy)
      if (sqlText.includes("FROM public.categories") && !sqlText.includes("public.products")) {
        const rows = this.filterVisible(this.categories);
        const matchOrg = sqlText.includes("org_id = $1") ? String(params[0] ?? "") : null;
        return (matchOrg ? rows.filter((r) => r.org_id === matchOrg) : rows) as unknown as T[];
      }
      if (sqlText.includes("FROM public.customers") && !sqlText.includes("JOIN public.orders")) {
        let rows = this.filterVisible(this.customers);
        if (sqlText.includes("org_id = $1")) {
          rows = rows.filter((r) => r.org_id === String(params[0] ?? ""));
        }
        if (sqlText.includes("AND customer_id = $2")) {
          rows = rows.filter((r) => r.customer_id === String(params[1] ?? ""));
        }
        return rows as unknown as T[];
      }
      if (sqlText.includes("FROM public.products") && !sqlText.includes("public.order_items")) {
        let rows = this.filterVisible(this.products);
        if (sqlText.includes("org_id = $1")) {
          rows = rows.filter((r) => r.org_id === String(params[0] ?? ""));
        }
        if (sqlText.includes("ANY($2::text[])")) {
          const wanted = new Set((params[1] as string[]) ?? []);
          rows = rows.filter((r) => wanted.has(r.product_id));
        }
        return rows as unknown as T[];
      }
      if (sqlText.includes("FROM public.orders o") && sqlText.includes("GROUP BY o.order_id")) {
        const visibleOrders = this.filterVisible(this.orders).filter(
          (o) => !sqlText.includes("o.org_id = $1") || o.org_id === String(params[0] ?? "")
        );
        const visibleCustomers = this.filterVisible(this.customers);
        const visibleItems = this.filterVisible(this.orderItems);
        return visibleOrders.map((o) => {
          const cust = visibleCustomers.find((c) => c.customer_id === o.customer_id)!;
          const items = visibleItems.filter((oi) => oi.order_id === o.order_id);
          const totalCents = items.reduce(
            (acc, it) => acc + Math.round(Number(it.unit_price) * 100) * it.quantity,
            0
          );
          return {
            order_id: o.order_id,
            order_date: o.order_date,
            status: o.status,
            customer_id: cust?.customer_id ?? o.customer_id,
            customer_name: cust?.name ?? "",
            customer_city: cust?.city ?? "",
            line_count: items.length,
            total_units: items.reduce((acc, it) => acc + it.quantity, 0),
            order_total: (totalCents / 100).toFixed(2),
          };
        }) as unknown as T[];
      }
      if (sqlText.includes("AS fulfilled_order_count")) {
        const visibleOrders = this.filterVisible(this.orders).filter(
          (o) => o.org_id === String(params[0] ?? "") && o.status === "fulfilled"
        );
        const visibleItems = this.filterVisible(this.orderItems);
        const matchingItems = visibleItems.filter((oi) =>
          visibleOrders.some((o) => o.order_id === oi.order_id)
        );
        const revenueCents = matchingItems.reduce(
          (acc, it) => acc + Math.round(Number(it.unit_price) * 100) * it.quantity,
          0
        );
        return [
          {
            fulfilled_order_count: visibleOrders.length,
            total_units_sold: matchingItems.reduce((acc, it) => acc + it.quantity, 0),
            total_revenue: (revenueCents / 100).toFixed(2),
          },
        ] as unknown as T[];
      }
      if (sqlText.includes("GROUP BY date_trunc('month'")) {
        const visibleOrders = this.filterVisible(this.orders).filter(
          (o) => o.org_id === String(params[0] ?? "") && o.status === "fulfilled"
        );
        const visibleItems = this.filterVisible(this.orderItems);
        const byMonth = new Map<string, { orders: Set<string>; units: number; cents: number }>();
        for (const o of visibleOrders) {
          const month = o.order_date.slice(0, 7);
          const bucket = byMonth.get(month) ?? { orders: new Set(), units: 0, cents: 0 };
          bucket.orders.add(o.order_id);
          for (const it of visibleItems.filter((i) => i.order_id === o.order_id)) {
            bucket.units += it.quantity;
            bucket.cents += Math.round(Number(it.unit_price) * 100) * it.quantity;
          }
          byMonth.set(month, bucket);
        }
        return Array.from(byMonth.entries()).map(([month, b]) => ({
          month,
          order_count: b.orders.size,
          units_sold: b.units,
          revenue: (b.cents / 100).toFixed(2),
        })) as unknown as T[];
      }
      if (sqlText.includes("FROM staging.flat_sales")) {
        const rows = this.filterVisible(this.stagingFlatSales);
        return (sqlText.includes("WHERE org_id = $1")
          ? rows.filter((r) => r.org_id === String(params[0] ?? ""))
          : rows) as unknown as T[];
      }
      if (sqlText.includes("INSERT INTO public.orders")) {
        const [orgId, orderId, customerId, orderDate, status] = params as [
          string,
          string,
          string,
          string,
          string
        ];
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
        if (this.failOnOrderItemLineNumber === lineNumber) {
          throw new Error("Simulated mid-transaction failure on order item insert");
        }
        this.orderItems.push({
          org_id: orgId,
          order_id: orderId,
          line_number: lineNumber,
          product_id: productId,
          quantity,
          unit_price: unitPrice,
        });
        return [] as T[];
      }
      if (sqlText.includes("INSERT INTO public.customers")) {
        const [orgId, customerId, name, email, city] = params as [
          string,
          string,
          string,
          string,
          string
        ];
        this.assertWithCheck(orgId);
        this.customers.push({
          org_id: orgId,
          customer_id: customerId,
          name,
          email,
          city,
        });
        return [] as T[];
      }
      if (sqlText.includes("FROM public.orders") && !sqlText.includes("GROUP BY")) {
        return this.filterVisible(this.orders) as unknown as T[];
      }
      if (sqlText.includes("FROM public.order_items") && !sqlText.includes("JOIN")) {
        return this.filterVisible(this.orderItems) as unknown as T[];
      }
      return [] as T[];
    };
  }
}

describe("Step 06 Task 5 & 6: Transactional create_order & RLS Data Matrix", () => {
  let orgA: Awaited<ReturnType<typeof provisionUserAndMcpToken>>;
  let orgB: Awaited<ReturnType<typeof provisionUserAndMcpToken>>;

  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
    orgA = await provisionUserAndMcpToken(testEnv, { name: "Tenant A Owner" });
    orgB = await provisionUserAndMcpToken(testEnv, { name: "Tenant B Owner" });
  });

  it("verifies migration 0006 enables + forces RLS on all 10 tables, sets USING + WITH CHECK, and closes outside-RLS gaps", () => {
    const tables = [
      "public.categories",
      "public.customers",
      "public.products",
      "public.orders",
      "public.order_items",
      "staging.flat_sales",
      "staging.sales_1nf",
      "staging.orders_2nf",
      "staging.products_2nf",
      "staging.order_items_2nf",
    ];
    for (const table of tables) {
      expect(migration0006Sql).toContain(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`);
      expect(migration0006Sql).toContain(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;`);
      expect(migration0006Sql).toContain(`CREATE POLICY tenant_isolation ON ${table}`);
    }
    expect(migration0006Sql).toContain("USING (org_id = nullif(current_setting('app.tenant_id', true), ''))");
    expect(migration0006Sql).toContain("WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''))");
    expect(migration0006Sql).toContain("REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public, staging FROM PUBLIC, stockroom_app, neondb_owner;");
    expect(migration0006Sql).toContain("SECURITY DEFINER functions are forbidden");
  });

  it("create_order inserts order + multiple order_items atomically copying catalog_unit_price into historical unit_price", async () => {
    const db = new RlsMatrixDatabase();
    db.seedTenant(orgA.orgId, "A", "CUST-A1", "PRD-A1", "48.00");
    db.products.push({
      org_id: orgA.orgId,
      product_id: "PRD-A2",
      category_id: "CAT-A",
      name: "Cooking Oil 5L",
      catalog_unit_price: "19.50",
    });

    const app = createFetchHandler({ runSalesQuery: db.createRunner() });

    const createRes = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "create-ok",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-A1",
          orderDate: "2025-12-01",
          status: "fulfilled",
          items: [
            { productId: "PRD-A1", quantity: 2 },
            { productId: "PRD-A2", quantity: 3 },
          ],
        },
      },
    });
    const sc = (
      createRes.result as {
        isError?: boolean;
        structuredContent: {
          organizationId: string;
          orderId: string;
          status: string;
          lineCount: number;
          totalUnits: number;
          orderTotal: string;
          items: Array<{
            lineNumber: number;
            productId: string;
            unitPrice: string;
            lineTotal: string;
          }>;
        };
      }
    );

    expect(sc.isError).toBeUndefined();
    expect(sc.structuredContent.organizationId).toBe(orgA.orgId);
    expect(sc.structuredContent.orderId).toMatch(/^ORD-2025-/);
    expect(sc.structuredContent.status).toBe("fulfilled");
    expect(sc.structuredContent.lineCount).toBe(2);
    expect(sc.structuredContent.totalUnits).toBe(5);
    expect(sc.structuredContent.orderTotal).toBe("154.50");
    expect(sc.structuredContent.items).toEqual([
      {
        lineNumber: 1,
        productId: "PRD-A1",
        productName: "Product A",
        quantity: 2,
        unitPrice: "48.00",
        lineTotal: "96.00",
      },
      {
        lineNumber: 2,
        productId: "PRD-A2",
        productName: "Cooking Oil 5L",
        quantity: 3,
        unitPrice: "19.50",
        lineTotal: "58.50",
      },
    ]);
    expect(db.orders.filter((o) => o.org_id === orgA.orgId)).toHaveLength(2);
    expect(db.orderItems.filter((oi) => oi.order_id === sc.structuredContent.orderId)).toHaveLength(2);
  });

  it("create_order rolls back the entire transaction when inserting a line item fails mid-write", async () => {
    const db = new RlsMatrixDatabase();
    db.seedTenant(orgA.orgId, "A", "CUST-A1", "PRD-A1", "48.00");
    db.products.push({
      org_id: orgA.orgId,
      product_id: "PRD-A2",
      category_id: "CAT-A",
      name: "Tea Pack",
      catalog_unit_price: "15.00",
    });
    db.failOnOrderItemLineNumber = 2;

    const app = createFetchHandler({ runSalesQuery: db.createRunner() });
    const failRes = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "create-rollback",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-A1",
          items: [
            { productId: "PRD-A1", quantity: 1 },
            { productId: "PRD-A2", quantity: 2 },
          ],
        },
      },
    });
    const resObj = failRes.result as {
      isError?: boolean;
      structuredContent: { error: string };
    };
    expect(resObj.isError).toBe(true);
    expect(resObj.structuredContent.error).toBe("CREATE_ORDER_FAILED");
    // Ensure neither partial order nor line 1 survived after ROLLBACK
    expect(db.orders.filter((o) => o.org_id === orgA.orgId)).toHaveLength(1);
    expect(db.orderItems.filter((oi) => oi.org_id === orgA.orgId)).toHaveLength(1);
  });

  it("create_order validates inputs and returns identical NOT_FOUND errors for nonexistent vs cross-tenant entities", async () => {
    const db = new RlsMatrixDatabase();
    db.seedTenant(orgA.orgId, "A", "CUST-A1", "PRD-A1", "48.00");
    db.seedTenant(orgB.orgId, "B", "CUST-B1", "PRD-B1", "75.00");

    const app = createFetchHandler({ runSalesQuery: db.createRunner() });

    // Nonexistent customer vs Tenant B customer must return IDENTICAL message
    const missingCust = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "missing-cust",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-DOES-NOT-EXIST", items: [{ productId: "PRD-A1", quantity: 1 }] },
      },
    });
    const crossTenantCust = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "cross-cust",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-B1", items: [{ productId: "PRD-A1", quantity: 1 }] },
      },
    });
    expect((missingCust.result as { isError?: boolean }).isError).toBe(true);
    expect((crossTenantCust.result as { isError?: boolean }).isError).toBe(true);
    expect((crossTenantCust.result as { structuredContent: unknown }).structuredContent).toEqual(
      (missingCust.result as { structuredContent: unknown }).structuredContent
    );

    // Cross-tenant product vs missing product must return IDENTICAL message
    const missingProd = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "missing-prod",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-A1", items: [{ productId: "PRD-NONE", quantity: 1 }] },
      },
    });
    const crossTenantProd = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "cross-prod",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: { customerId: "CUST-A1", items: [{ productId: "PRD-B1", quantity: 1 }] },
      },
    });
    expect((crossTenantProd.result as { structuredContent: unknown }).structuredContent).toEqual(
      (missingProd.result as { structuredContent: unknown }).structuredContent
    );

    // Validation rejections: duplicate products, invalid date, zero quantity, empty items, cancelled status
    const dupProd = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "dup-prod",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-A1",
          items: [
            { productId: "PRD-A1", quantity: 1 },
            { productId: "PRD-A1", quantity: 2 },
          ],
        },
      },
    });
    expect(
      (dupProd.result as { structuredContent: { error: string } }).structuredContent.error
    ).toBe("DUPLICATE_PRODUCT");

    const badDate = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "bad-date",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-A1",
          orderDate: "2025-02-30",
          items: [{ productId: "PRD-A1", quantity: 1 }],
        },
      },
    });
    expect((badDate.result as { isError?: boolean }).isError).toBe(true);

    const zeroQty = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "zero-qty",
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          customerId: "CUST-A1",
          items: [{ productId: "PRD-A1", quantity: 0 }],
        },
      },
    });
    expect(
      Boolean(zeroQty.error) || Boolean((zeroQty.result as { isError?: boolean } | undefined)?.isError)
    ).toBe(true);
  });

  it("passes the full RLS Data Matrix across all business/staging tables, tools, and catches all 3 planted security bugs", async () => {
    const db = new RlsMatrixDatabase();
    db.seedTenant(orgA.orgId, "A", "CUST-A1", "PRD-A1", "48.00");
    db.seedTenant(orgB.orgId, "B", "CUST-B1", "PRD-B1", "75.00");
    const runner = db.createRunner();
    const app = createFetchHandler({ runSalesQuery: runner });

    // 1. Cross-tool same-tenant / cross-tenant matrix (Tenant A sees only A, never B)
    const listA = await callMcpWithWorker(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "matrix-list-a",
      method: "tools/call",
      params: { name: "list_orders", arguments: {} },
    });
    const ordersA = (listA.result as { structuredContent: { orders: Array<{ orderId: string; customerId: string }> } })
      .structuredContent.orders;
    expect(ordersA).toHaveLength(1);
    expect(ordersA[0]?.orderId).toBe("ORD-SEED-A");
    expect(ordersA.some((o) => o.customerId === "CUST-B1")).toBe(false);

    const summaryB = await callMcpWithWorker(app, orgB.accessToken, {
      jsonrpc: "2.0",
      id: "matrix-summary-b",
      method: "tools/call",
      params: { name: "get_sales_summary", arguments: { groupBy: "month" } },
    });
    const gtB = (summaryB.result as { structuredContent: { grandTotals: { totalRevenue: string } } })
      .structuredContent.grandTotals;
    expect(gtB.totalRevenue).toBe("150.00");

    // 2. Direct per-table RLS matrix under forTenant(A) across all 5 business tables + staging
    await forTenant(
      { env: {}, auth: { orgId: orgA.orgId, userId: orgA.userId, role: "admin" }, runSalesQuery: runner },
      async (tx) => {
        const cats = await tx.query<{ org_id: string }>("SELECT org_id FROM public.categories");
        const custs = await tx.query<{ org_id: string }>("SELECT org_id FROM public.customers");
        const prods = await tx.query<{ org_id: string }>("SELECT org_id FROM public.products");
        const ords = await tx.query<{ org_id: string }>("SELECT org_id FROM public.orders");
        const items = await tx.query<{ org_id: string }>("SELECT org_id FROM public.order_items");
        const stg = await tx.query<{ org_id: string }>("SELECT org_id FROM staging.flat_sales");

        for (const rows of [cats, custs, prods, ords, items, stg]) {
          expect(rows.length).toBeGreaterThan(0);
          expect(rows.every((r) => r.org_id === orgA.orgId)).toBe(true);
        }

        // Unauthorized write targeting orgB while authenticated as orgA must fail WITH CHECK
        await expect(
          tx.query(
            "INSERT INTO public.customers (org_id, customer_id, name, email, city) VALUES ($1, $2, $3, $4, $5)",
            [orgB.orgId, "SPOOF-1", "Spoofed", "s@example.test", "Lahore"]
          )
        ).rejects.toThrow(/row-level security/i);
      }
    );

    // 3. PLANTED BUG 1: Tool query with NO WHERE clause -> caught cleanly by RLS USING filter
    await forTenant(
      { env: {}, auth: { orgId: orgA.orgId, userId: orgA.userId, role: "admin" }, runSalesQuery: runner },
      async (tx) => {
        // Deliberately omit WHERE org_id = ...
        const leakySelectOrders = await tx.query<{ org_id: string }>(
          "SELECT org_id, order_id FROM public.orders"
        );
        expect(leakySelectOrders).toHaveLength(1);
        expect(leakySelectOrders.every((r) => r.org_id === orgA.orgId)).toBe(true);
      }
    );

    // 4. PLANTED BUG 2: Policy WITHOUT WITH CHECK -> matrix detects unauthorized cross-tenant INSERT succeeds
    //    unless WITH CHECK is enforced, confirming why migration 0006 requires WITH CHECK.
    db.enforceWithCheck = false;
    await forTenant(
      { env: {}, auth: { orgId: orgA.orgId, userId: orgA.userId, role: "admin" }, runSalesQuery: runner },
      async (tx) => {
        // Without WITH CHECK, spoofed cross-tenant insert would slip through:
        await tx.query(
          "INSERT INTO public.customers (org_id, customer_id, name, email, city) VALUES ($1, $2, $3, $4, $5)",
          [orgB.orgId, "PLANTED-BUG-2", "Leak", "leak@example.test", "Quetta"]
        );
      }
    );
    expect(db.customers.some((c) => c.customer_id === "PLANTED-BUG-2" && c.org_id === orgB.orgId)).toBe(
      true
    );
    // Re-enable WITH CHECK (removing planted bug 2) and confirm cross-tenant write is blocked again
    db.enforceWithCheck = true;
    await forTenant(
      { env: {}, auth: { orgId: orgA.orgId, userId: orgA.userId, role: "admin" }, runSalesQuery: runner },
      async (tx) => {
        await expect(
          tx.query(
            "INSERT INTO public.customers (org_id, customer_id, name, email, city) VALUES ($1, $2, $3, $4, $5)",
            [orgB.orgId, "BLOCKED-AGAIN", "Blocked", "b@example.test", "Multan"]
          )
        ).rejects.toThrow(/row-level security/i);
      }
    );

    // 5. PLANTED BUG 3: Query executed outside forTenant (no set_config('app.tenant_id', ...)) -> fails closed
    const outsideRows = await runner<{ org_id: string }>("SELECT org_id FROM public.orders");
    expect(outsideRows).toEqual([]);
    await expect(
      runner(
        "INSERT INTO public.customers (org_id, customer_id, name, email, city) VALUES ($1, $2, $3, $4, $5)",
        [orgA.orgId, "NO-TENANT", "FailClosed", "fc@example.test", "Islamabad"]
      )
    ).rejects.toThrow(/row-level security/i);
  });
});
