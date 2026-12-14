import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import worker, { createFetchHandler } from "../src/index";
import {
  BUSINESS_QUESTION_KEYS,
  DESIGN_COMPARISON_KEYS,
  type QueryRunner,
} from "../src/db/sales-queries";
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

async function callMcpWithWorker(
  app: { fetch: (req: Request, env: typeof testEnv, ctx: ExecutionContext) => Promise<Response> },
  token: string,
  body: Record<string, unknown>,
  customEnv: typeof testEnv = testEnv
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
  const response = await app.fetch(request, customEnv, ctx);
  await waitOnExecutionContext(ctx);
  expect(response.status).toBe(200);
  return parseMcpResponse(await response.text());
}

describe("learn-mcp-step-07: Multi-Tenant Neon Sales Tools Server", () => {
  let provisioned: Awaited<ReturnType<typeof provisionUserAndMcpToken>>;

  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
    provisioned = await provisionUserAndMcpToken(testEnv);
  });

  it("serves health / info metadata at GET / reporting Step 07 Neon tools", async () => {
    const request = new Request("http://localhost/");
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, testEnv, ctx);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
    const data = await response.json<{
      server: string;
      primitives: { tools: string[]; resources: string[]; prompts: string[] };
    }>();
    expect(data.server).toBe("learn-mcp-step-07");
    expect(data.primitives.tools).toEqual([
      "describe_schema",
      "answer_business_question",
      "compare_designs",
      "list_company_members",
      "list_orders",
      "get_sales_summary",
      "create_order",
      "get_company_settings",
      "update_company_settings",
      "list_my_companies",
      "invite_member",
      "remove_member",
    ]);
    expect(data.primitives.resources).toEqual([
      "stockroom://company/settings",
      "stockroom://company/{orgId}/notes/{noteId}",
    ]);
    expect(data.primitives.prompts).toEqual(["tenant_sales_brief"]);
  });

  it("lists all 7 tools with correct readOnlyHint annotations and no user/org/SQL overrides", async () => {
    const res = await callMcpWithWorker(worker, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "list-tools",
      method: "tools/list",
      params: {},
    });

    const result = res.result as {
      tools: Array<{
        name: string;
        annotations?: {
          readOnlyHint?: boolean;
          destructiveHint?: boolean;
          idempotentHint?: boolean;
        };
        inputSchema?: { properties?: Record<string, unknown> };
      }>;
    };

    expect(result.tools.map((t) => t.name)).toEqual([
      "describe_schema",
      "answer_business_question",
      "compare_designs",
      "list_company_members",
      "list_orders",
      "get_sales_summary",
      "create_order",
      "get_company_settings",
      "update_company_settings",
      "list_my_companies",
      "invite_member",
      "remove_member",
    ]);

    for (const tool of result.tools) {
      if (tool.name === "create_order" || tool.name === "invite_member") {
        expect(tool.annotations?.readOnlyHint).toBe(false);
        expect(tool.annotations?.destructiveHint).toBe(false);
        expect(tool.annotations?.idempotentHint).toBe(false);
      } else if (tool.name === "update_company_settings") {
        expect(tool.annotations?.readOnlyHint).toBe(false);
        expect(tool.annotations?.destructiveHint).toBe(false);
        expect(tool.annotations?.idempotentHint).toBe(true);
      } else if (tool.name === "remove_member") {
        expect(tool.annotations?.readOnlyHint).toBe(false);
        expect(tool.annotations?.destructiveHint).toBe(true);
        expect(tool.annotations?.idempotentHint).toBe(false);
      } else {
        expect(tool.annotations?.readOnlyHint).toBe(true);
      }
      const props = Object.keys(tool.inputSchema?.properties ?? {});
      expect(props).not.toContain("orgId");
      expect(props).not.toContain("org_id");
      expect(props).not.toContain("userId");
      expect(props).not.toContain("user_id");
      if (tool.name !== "invite_member") {
        expect(props).not.toContain("role");
      }
      expect(props).not.toContain("sql");
      expect(props).not.toContain("query");
      expect(props).not.toContain("unitPrice");
    }
  });

  it("executes describe_schema, all 10 answer_business_question keys, and all 5 compare_designs keys via authenticated /mcp", async () => {
    const recordedCalls: Array<{ sql: string; params: unknown[] }> = [];
    const mockRunner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      recordedCalls.push({ sql: sqlText, params });
      if (sqlText.includes("information_schema.columns")) {
        return [
          {
            table_schema: "staging",
            table_name: "flat_sales",
            column_name: "org_id",
            data_type: "text",
            is_nullable: "NO",
          },
          {
            table_schema: "public",
            table_name: "orders",
            column_name: "org_id",
            data_type: "text",
            is_nullable: "NO",
          },
          {
            table_schema: "public",
            table_name: "orders",
            column_name: "order_id",
            data_type: "text",
            is_nullable: "NO",
          },
          {
            table_schema: "public",
            table_name: "order_items",
            column_name: "unit_price",
            data_type: "numeric(10,2)",
            is_nullable: "NO",
          },
          {
            table_schema: "public",
            table_name: "customers",
            column_name: "customer_phone",
            data_type: "text",
            is_nullable: "YES",
          },
        ] as unknown as T[];
      }
      if (sqlText.includes("pg_catalog.pg_constraint")) {
        return [
          {
            table_schema: "staging",
            table_name: "flat_sales",
            constraint_name: "flat_sales_pkey",
            constraint_type: "PRIMARY KEY",
            columns: ["id"],
            referenced_schema: null,
            referenced_table: null,
            referenced_columns: [],
            definition: "PRIMARY KEY (id)",
          },
          {
            table_schema: "public",
            table_name: "orders",
            constraint_name: "orders_pkey",
            constraint_type: "PRIMARY KEY",
            columns: ["org_id", "order_id"],
            referenced_schema: null,
            referenced_table: null,
            referenced_columns: [],
            definition: "PRIMARY KEY (org_id, order_id)",
          },
          {
            table_schema: "public",
            table_name: "orders",
            constraint_name: "orders_customer_fk",
            constraint_type: "FOREIGN KEY",
            columns: ["org_id", "customer_id"],
            referenced_schema: "public",
            referenced_table: "customers",
            referenced_columns: ["org_id", "customer_id"],
            definition:
              "FOREIGN KEY (org_id, customer_id) REFERENCES public.customers(org_id, customer_id)",
          },
          {
            table_schema: "public",
            table_name: "orders",
            constraint_name: "orders_status_check",
            constraint_type: "CHECK",
            columns: ["status"],
            referenced_schema: null,
            referenced_table: null,
            referenced_columns: [],
            definition: "CHECK ((status = ANY (ARRAY['fulfilled'::text, 'cancelled'::text])))",
          },
          {
            table_schema: "public",
            table_name: "categories",
            constraint_name: "categories_org_name_unique",
            constraint_type: "UNIQUE",
            columns: "{org_id,category_name}",
            referenced_schema: null,
            referenced_table: null,
            referenced_columns: [],
            definition: "UNIQUE (org_id, category_name)",
          },
        ] as unknown as T[];
      }
      return [{ sample: "ok", org_id: params[0] }] as unknown as T[];
    };

    const app = createFetchHandler({ runSalesQuery: mockRunner });

    const schemaRes = await callMcpWithWorker(app, provisioned.accessToken, {
      jsonrpc: "2.0",
      id: "call-schema",
      method: "tools/call",
      params: { name: "describe_schema", arguments: {} },
    });
    const schemaResult = schemaRes.result as {
      content: Array<{ type: string; text: string }>;
      structuredContent: {
        stagingTables: string[];
        final3nfTables: string[];
        historicalPricing: {
          column: string;
          catalogColumn: string;
          isTransitiveDependency: boolean;
          explanation: string;
        };
        tables: Record<
          string,
          {
            schema: string;
            stage: string;
            columns: Array<{ name: string; type: string; nullable: boolean }>;
            primaryKey: string[];
            foreignKeys: Array<{
              name: string;
              columns: string[];
              referencesSchema: string;
              referencesTable: string;
              referencesColumns: string[];
              includesOrgId: boolean;
              definition: string;
            }>;
            uniqueConstraints: Array<{ name: string; columns: string[]; definition: string }>;
            checkConstraints: Array<{ name: string; definition: string }>;
          }
        >;
      };
    };
    const schemaContent = schemaResult.structuredContent;
    const schemaText = schemaResult.content[0]?.text ?? "";

    expect(schemaContent.stagingTables).toEqual(["staging.flat_sales"]);
    expect(schemaContent.final3nfTables).toEqual([
      "public.orders",
      "public.order_items",
      "public.customers",
      "public.categories",
    ]);
    expect(schemaContent.tables["staging.flat_sales"]?.stage).toBe("staging");
    expect(schemaContent.tables["public.orders"]?.stage).toBe("final_3nf");
    expect(schemaContent.tables["public.orders"]?.primaryKey).toEqual(["org_id", "order_id"]);
    expect(schemaContent.tables["public.orders"]?.foreignKeys).toEqual([
      {
        name: "orders_customer_fk",
        columns: ["org_id", "customer_id"],
        referencesSchema: "public",
        referencesTable: "customers",
        referencesColumns: ["org_id", "customer_id"],
        includesOrgId: true,
        definition:
          "FOREIGN KEY (org_id, customer_id) REFERENCES public.customers(org_id, customer_id)",
      },
    ]);
    expect(schemaContent.tables["public.orders"]?.checkConstraints).toEqual([
      {
        name: "orders_status_check",
        definition: "CHECK ((status = ANY (ARRAY['fulfilled'::text, 'cancelled'::text])))",
      },
    ]);
    expect(schemaContent.tables["public.categories"]?.uniqueConstraints).toEqual([
      {
        name: "categories_org_name_unique",
        columns: ["org_id", "category_name"],
        definition: "UNIQUE (org_id, category_name)",
      },
    ]);
    expect(schemaContent.tables["public.order_items"]?.columns).toEqual([
      { name: "unit_price", type: "numeric(10,2)", nullable: false },
    ]);
    expect(schemaContent.tables["public.customers"]?.columns).toEqual([
      { name: "customer_phone", type: "text", nullable: true },
    ]);
    expect(schemaContent.historicalPricing.column).toBe("public.order_items.unit_price");
    expect(schemaContent.historicalPricing.isTransitiveDependency).toBe(false);
    expect(schemaText).toContain("Final 3NF Production Tables");
    expect(schemaText).toContain("Staging Tables — Normalization History Only");
    expect(schemaText).toContain("orders_customer_fk (org_id, customer_id) -> public.customers (org_id, customer_id)");
    expect(schemaText).toContain("public.order_items.unit_price");
    expect(
      recordedCalls.some((c) => c.sql.includes("c.contype IN ('p', 'f', 'u', 'c')"))
    ).toBe(true);

    for (const question of BUSINESS_QUESTION_KEYS) {
      const qRes = await callMcpWithWorker(app, provisioned.accessToken, {
        jsonrpc: "2.0",
        id: `call-q-${question}`,
        method: "tools/call",
        params: {
          name: "answer_business_question",
          arguments: { question, limit: 5 },
        },
      });
      const sc = (
        qRes.result as {
          isError?: boolean;
          structuredContent: { question: string; organizationId: string };
        }
      );
      expect(sc.isError).toBeUndefined();
      expect(sc.structuredContent.question).toBe(question);
      expect(sc.structuredContent.organizationId).toBe(provisioned.orgId);
    }

    for (const comparison of DESIGN_COMPARISON_KEYS) {
      const cRes = await callMcpWithWorker(app, provisioned.accessToken, {
        jsonrpc: "2.0",
        id: `call-c-${comparison}`,
        method: "tools/call",
        params: {
          name: "compare_designs",
          arguments: { comparison },
        },
      });
      const sc = (
        cRes.result as {
          isError?: boolean;
          structuredContent: { comparison: string };
        }
      );
      expect(sc.isError).toBeUndefined();
      expect(sc.structuredContent.comparison).toBe(comparison);
    }

    // Verify forTenant transaction lifecycle and that every tenant data query bound provisioned.orgId as $1
    const setConfigCalls = recordedCalls.filter((c) =>
      c.sql.includes("set_config('app.tenant_id'")
    );
    expect(setConfigCalls.length).toBeGreaterThanOrEqual(16);
    for (const sc of setConfigCalls) {
      expect(sc.params).toEqual([provisioned.orgId]);
    }

    const dataCalls = recordedCalls.filter(
      (c) =>
        c.sql !== "BEGIN" &&
        c.sql !== "COMMIT" &&
        c.sql !== "ROLLBACK" &&
        !c.sql.includes("set_config('app.tenant_id'") &&
        !c.sql.includes("information_schema.") &&
        !c.sql.includes("pg_catalog.pg_constraint")
    );
    expect(dataCalls.length).toBeGreaterThanOrEqual(20);
    for (const call of dataCalls) {
      expect(call.params[0]).toBe(provisioned.orgId);
      expect(call.sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|TRUNCATE|ALTER|CREATE)\b/i);
    }
  });

  it("returns safe non-secret error messages when runtime database bindings are missing", async () => {
    const envWithoutDbUrl = {
      ...testEnv,
      HYPERDRIVE: undefined,
      CONNECTOR_DATABASE_URL: undefined,
      DATABASE_URL: undefined,
    } as unknown as typeof testEnv;

    const res = await callMcpWithWorker(
      worker,
      provisioned.accessToken,
      {
        jsonrpc: "2.0",
        id: "missing-db-url",
        method: "tools/call",
        params: {
          name: "answer_business_question",
          arguments: { question: "monthly_revenue" },
        },
      },
      envWithoutDbUrl
    );

    const toolRes = res.result as {
      isError?: boolean;
      structuredContent: { error: string; message: string };
    };
    expect(toolRes.isError).toBe(true);
    expect(toolRes.structuredContent.error).toBe("BUSINESS_QUERY_FAILED");
    expect(toolRes.structuredContent.message).not.toMatch(/postgres:\/\//i);
  });

  it("proves stateless execution under 20 concurrent requests without tenant context leakage", async () => {
    const user2 = await provisionUserAndMcpToken(testEnv, {
      name: "Second Tenant",
    });

    const mockRunner: QueryRunner = async <T extends Record<string, unknown>>(
      _sqlText: string,
      params: unknown[] = []
    ) => {
      return [{ echoed_org: params[0] }] as unknown as T[];
    };
    const app = createFetchHandler({ runSalesQuery: mockRunner });

    const requests = Array.from({ length: 20 }, (_, idx) => {
      const target = idx % 2 === 0 ? provisioned : user2;
      return callMcpWithWorker(app, target.accessToken, {
        jsonrpc: "2.0",
        id: `concurrent-${idx}`,
        method: "tools/call",
        params: {
          name: "answer_business_question",
          arguments: { question: "average_order_value" },
        },
      }).then((res) => ({ expectedOrg: target.orgId, res }));
    });

    const results = await Promise.all(requests);
    for (const item of results) {
      const sc = (
        item.res.result as {
          structuredContent: {
            organizationId: string;
            rows: Array<{ echoed_org: string }>;
          };
        }
      ).structuredContent;
      expect(sc.organizationId).toBe(item.expectedOrg);
      expect(sc.rows[0].echoed_org).toBe(item.expectedOrg);
    }
  });
});
