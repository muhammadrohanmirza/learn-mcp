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
  decodeOrderCursor,
  encodeOrderCursor,
  type QueryRunner,
} from "../src/db/sales-queries";
import { provisionUserAndMcpToken } from "./oauth-helper";
import migration0005Sql from "../db/migrations/0005_least_privilege_connector_role.sql?raw";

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

describe("Step 06 Task 3 & 4: Least-Privilege Role, list_orders, and get_sales_summary", () => {
  let provisioned: Awaited<ReturnType<typeof provisionUserAndMcpToken>>;

  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
    provisioned = await provisionUserAndMcpToken(testEnv);
  });

  it("enforces least-privilege role flags and no TRUNCATE/DDL grants in migration 0005", () => {
    expect(migration0005Sql).toContain("NOBYPASSRLS");
    expect(migration0005Sql).toContain("NOSUPERUSER");
    expect(migration0005Sql).toContain("NOCREATEDB");
    expect(migration0005Sql).toContain("NOCREATEROLE");
    expect(migration0005Sql).toContain("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
    expect(migration0005Sql).toContain("REVOKE TRUNCATE, DELETE, REFERENCES, TRIGGER");
    expect(migration0005Sql).toContain("REVOKE ALL ON TABLE public.schema_migrations FROM stockroom_app");
  });

  it("list_orders applies default limit 10, limit+1 probing, deterministic cursor pagination, and filters", async () => {
    const recordedCalls: Array<{ sql: string; params: unknown[] }> = [];
    const dataCalls: Array<{ sql: string; params: unknown[] }> = [];

    const mockPage1 = Array.from({ length: 11 }, (_, idx) => ({
      order_id: `ORD-2025-${String(20 - idx).padStart(3, "0")}`,
      order_date: "2025-11-15",
      status: "fulfilled",
      customer_id: "CUST-101",
      customer_name: "Karachi Foods",
      customer_city: "Karachi",
      line_count: 2,
      total_units: 5,
      order_total: "240.00",
    }));
    const mockPage2 = [
      {
        order_id: "ORD-2025-010",
        order_date: "2025-10-01",
        status: "fulfilled",
        customer_id: "CUST-101",
        customer_name: "Karachi Foods",
        customer_city: "Karachi",
        line_count: 1,
        total_units: 3,
        order_total: "144.00",
      },
    ];

    let callCount = 0;
    const mockRunner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      recordedCalls.push({ sql: sqlText, params });
      if (
        sqlText === "BEGIN" ||
        sqlText === "COMMIT" ||
        sqlText === "ROLLBACK" ||
        sqlText.includes("set_config('app.tenant_id'")
      ) {
        return [] as T[];
      }
      dataCalls.push({ sql: sqlText, params });
      callCount += 1;
      if (callCount === 1) return mockPage1 as unknown as T[];
      if (callCount === 2) return mockPage2 as unknown as T[];
      return [] as unknown as T[];
    };

    const app = createFetchHandler({ runSalesQuery: mockRunner });

    // Page 1: default limit (10) -> asks SQL for limit + 1 (11)
    const p1Res = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "list-p1",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: {
          dateFrom: "2025-01-01",
          dateTo: "2025-12-31",
          customerId: "CUST-101",
          productId: "PRD-201",
          status: "fulfilled",
        },
      },
    });
    const p1 = (
      p1Res.result as {
        isError?: boolean;
        structuredContent: {
          orderCount: number;
          limit: number;
          hasMore: boolean;
          nextCursor: string | null;
          orders: Array<{ orderId: string }>;
        };
      }
    );
    expect(p1.isError).toBeUndefined();
    expect(p1.structuredContent.limit).toBe(10);
    expect(p1.structuredContent.orderCount).toBe(10);
    expect(p1.structuredContent.hasMore).toBe(true);
    expect(p1.structuredContent.nextCursor).toBeTruthy();
    expect(p1.structuredContent.orders[0]?.orderId).toBe("ORD-2025-020");
    expect(p1.structuredContent.orders[9]?.orderId).toBe("ORD-2025-011");

    const decoded = decodeOrderCursor(p1.structuredContent.nextCursor!);
    expect(decoded).toEqual({ orderDate: "2025-11-15", orderId: "ORD-2025-011" });

    expect(dataCalls[0]?.params).toEqual([
      provisioned.orgId,
      "2025-01-01",
      "2025-12-31",
      "CUST-101",
      "fulfilled",
      "PRD-201",
      11,
    ]);
    expect(dataCalls[0]?.sql).toContain("EXISTS (");
    expect(dataCalls[0]?.sql).toContain("ORDER BY o.order_date DESC, o.order_id DESC");

    // Page 2 using returned cursor + max limit 50 -> queries 51 rows
    const p2Res = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "list-p2",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: {
          cursor: p1.structuredContent.nextCursor,
          limit: 50,
        },
      },
    });
    const p2 = (
      p2Res.result as {
        structuredContent: {
          orderCount: number;
          limit: number;
          hasMore: boolean;
          nextCursor: string | null;
          orders: Array<{ orderId: string }>;
        };
      }
    ).structuredContent;
    expect(p2.limit).toBe(50);
    expect(p2.orderCount).toBe(1);
    expect(p2.hasMore).toBe(false);
    expect(p2.nextCursor).toBeNull();
    expect(dataCalls[1]?.sql).toContain("(o.order_date, o.order_id) <");
    expect(dataCalls[1]?.params).toEqual([
      provisioned.orgId,
      "2025-11-15",
      "ORD-2025-011",
      51,
    ]);

    // Empty result set
    const emptyRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "list-empty",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { customerId: "CUST-MISSING" },
      },
    });
    const empty = (
      emptyRes.result as {
        structuredContent: {
          orderCount: number;
          hasMore: boolean;
          nextCursor: string | null;
          orders: unknown[];
        };
      }
    ).structuredContent;
    expect(empty.orderCount).toBe(0);
    expect(empty.hasMore).toBe(false);
    expect(empty.nextCursor).toBeNull();
    expect(empty.orders).toEqual([]);
  });

  it("rejects malformed cursors, invalid calendar dates, inverted ranges, and out-of-bounds limits on list_orders", async () => {
    const app = createFetchHandler({
      runSalesQuery: async () => [],
    });

    // Malformed cursor
    const badCursorRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "bad-cursor",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { cursor: "not-valid!@#" },
      },
    });
    const badCursor = badCursorRes.result as {
      isError?: boolean;
      structuredContent: { error: string };
    };
    expect(badCursor.isError).toBe(true);
    expect(badCursor.structuredContent.error).toBe("INVALID_CURSOR");

    // Cursor containing invalid calendar date
    const bogusDateCursor = encodeOrderCursor({
      orderDate: "2025-02-30",
      orderId: "ORD-1",
    });
    const bogusCursorRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "bogus-date-cursor",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { cursor: bogusDateCursor },
      },
    });
    expect(
      (bogusCursorRes.result as { isError?: boolean }).isError
    ).toBe(true);

    // Inverted date range
    const invertedRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "inverted-dates",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { dateFrom: "2025-12-31", dateTo: "2025-01-01" },
      },
    });
    const inverted = invertedRes.result as {
      isError?: boolean;
      structuredContent: { error: string };
    };
    expect(inverted.isError).toBe(true);
    expect(inverted.structuredContent.error).toBe("INVALID_DATE_RANGE");

    // Out-of-bounds limit rejected by Zod (> 50 and < 1)
    const overMaxRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "limit-51",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { limit: 51 },
      },
    });
    expect(
      Boolean(overMaxRes.error) ||
        Boolean((overMaxRes.result as { isError?: boolean } | undefined)?.isError)
    ).toBe(true);

    const zeroLimitRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "limit-0",
      method: "tools/call",
      params: {
        name: "list_orders",
        arguments: { limit: 0 },
      },
    });
    expect(
      Boolean(zeroLimitRes.error) ||
        Boolean((zeroLimitRes.result as { isError?: boolean } | undefined)?.isError)
    ).toBe(true);
  });

  it("get_sales_summary supports month, product, and customer grouping with grand totals, date filters, and limit bounds", async () => {
    const recordedCalls: Array<{ sql: string; params: unknown[] }> = [];

    const mockRunner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      recordedCalls.push({ sql: sqlText, params });
      if (sqlText.includes("AS fulfilled_order_count")) {
        return [
          {
            fulfilled_order_count: 14,
            total_units_sold: 82,
            total_revenue: "6526.50",
          },
        ] as unknown as T[];
      }
      if (sqlText.includes("AS month")) {
        return [{ month: "2025-03", order_count: 4, units_sold: 20, revenue: "1800.00" }] as unknown as T[];
      }
      if (sqlText.includes("AS product_name")) {
        return [{ product_id: "PRD-201", product_name: "Basmati Rice 25kg", units_sold: 49, revenue: "2488.00" }] as unknown as T[];
      }
      if (sqlText.includes("AS customer_name")) {
        return [{ customer_id: "CUST-101", customer_name: "Karachi Foods", order_count: 6, total_spend: "2900.00" }] as unknown as T[];
      }
      return [] as unknown as T[];
    };

    const app = createFetchHandler({ runSalesQuery: mockRunner });

    for (const groupBy of ["month", "product", "customer"] as const) {
      const res = await callMcpWithWorker(app, provisioned.accessToken, {
        jsonrpc: "2.0",
        id: `summary-${groupBy}`,
        method: "tools/call",
        params: {
          name: "get_sales_summary",
          arguments: {
            groupBy,
            dateFrom: "2025-01-01",
            dateTo: "2025-12-31",
            limit: groupBy === "customer" ? 50 : 5,
          },
        },
      });
      const sc = (
        res.result as {
          isError?: boolean;
          structuredContent: {
            organizationId: string;
            groupBy: string;
            groupCount: number;
            grandTotals: {
              fulfilledOrderCount: number;
              totalUnitsSold: number;
              totalRevenue: string;
            };
            groups: unknown[];
          };
        }
      );
      expect(sc.isError).toBeUndefined();
      expect(sc.structuredContent.organizationId).toBe(provisioned.orgId);
      expect(sc.structuredContent.groupBy).toBe(groupBy);
      expect(sc.structuredContent.groupCount).toBe(1);
      expect(sc.structuredContent.grandTotals).toEqual({
        fulfilledOrderCount: 14,
        totalUnitsSold: 82,
        totalRevenue: "6526.50",
      });
    }

    // Verify invalid groupBy & out-of-range limit are rejected
    const badGroupRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "summary-bad-group",
      method: "tools/call",
      params: {
        name: "get_sales_summary",
        arguments: { groupBy: "warehouse" },
      },
    });
    expect(
      Boolean(badGroupRes.error) ||
        Boolean((badGroupRes.result as { isError?: boolean } | undefined)?.isError)
    ).toBe(true);

    const overMaxRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "summary-limit-51",
      method: "tools/call",
      params: {
        name: "get_sales_summary",
        arguments: { groupBy: "month", limit: 51 },
      },
    });
    expect(
      Boolean(overMaxRes.error) ||
        Boolean((overMaxRes.result as { isError?: boolean } | undefined)?.isError)
    ).toBe(true);

    const dataCalls = recordedCalls.filter(
      (c) =>
        c.sql !== "BEGIN" &&
        c.sql !== "COMMIT" &&
        c.sql !== "ROLLBACK" &&
        !c.sql.includes("set_config('app.tenant_id'")
    );
    expect(dataCalls.every((c) => c.params[0] === provisioned.orgId)).toBe(true);
    expect(dataCalls.some((c) => c.sql.includes("o.status = 'fulfilled'"))).toBe(true);
  });

  it("get_sales_summary handles empty results and invalid date ranges cleanly", async () => {
    const app = createFetchHandler({
      runSalesQuery: async () => [],
    });

    const emptyRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "summary-empty",
      method: "tools/call",
      params: {
        name: "get_sales_summary",
        arguments: {
          groupBy: "month",
          dateFrom: "2024-01-01",
          dateTo: "2024-01-31",
        },
      },
    });
    const empty = (
      emptyRes.result as {
        isError?: boolean;
        structuredContent: {
          groupCount: number;
          grandTotals: {
            fulfilledOrderCount: number;
            totalUnitsSold: number;
            totalRevenue: string;
          };
          groups: unknown[];
        };
      }
    );
    expect(empty.isError).toBeUndefined();
    expect(empty.structuredContent.groupCount).toBe(0);
    expect(empty.structuredContent.groups).toEqual([]);
    expect(empty.structuredContent.grandTotals).toEqual({
      fulfilledOrderCount: 0,
      totalUnitsSold: 0,
      totalRevenue: "0.00",
    });

    const badDateRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "summary-bad-date",
      method: "tools/call",
      params: {
        name: "get_sales_summary",
        arguments: {
          groupBy: "product",
          dateFrom: "2025-02-30",
        },
      },
    });
    expect(
      (badDateRes.result as { isError?: boolean }).isError
    ).toBe(true);
  });
});
