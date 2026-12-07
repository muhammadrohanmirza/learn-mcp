import "./zod-preload";
import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  oauthProviderAuthServerMetadata,
  oauthProviderOpenIdConfigMetadata,
} from "@better-auth/oauth-provider";
import { z } from "zod";
import { AsyncLocalStorage } from "node:async_hooks";
import { createAuth, type AuthEnv } from "./auth";
import {
  renderConsentPage,
  renderSelectOrganizationPage,
  renderSignInPage,
} from "./auth-pages";
import { forTenant, type NeonEnv } from "./db/neon";
import {
  BUSINESS_QUESTION_KEYS,
  DESIGN_COMPARISON_KEYS,
  SUMMARY_GROUP_BY_KEYS,
  SalesQueryValidationError,
  answerBusinessQuestion,
  compareDesigns,
  createOrder,
  describeSalesSchema,
  getSalesSummary,
  listOrders,
  type QueryRunner,
  type TableSchemaDetails,
} from "./db/sales-queries";
import {
  getUserMembership,
  listCompanyMembers,
  listUserMemberships,
} from "./org-db";
import { authenticateMcpRequest, type VerifiedMcpAuth } from "./mcp-auth";

export interface Env extends AuthEnv, NeonEnv {}

export interface RequestContext {
  env: Env;
  auth: VerifiedMcpAuth;
  runSalesQuery?: QueryRunner;
}

// Request-scoped storage for Cloudflare Workers environment bindings + verified auth.
// Guarantees zero state retention between requests and prevents cross-request leakage.
const requestStorage = new AsyncLocalStorage<RequestContext>();

function getRequestContext(): RequestContext {
  const current = requestStorage.getStore();
  if (!current?.env || !current?.auth) {
    throw new Error(
      "Request context (env + verified auth) is not available in the current execution context."
    );
  }
  return current;
}

export function getAuthContext(): VerifiedMcpAuth {
  return getRequestContext().auth;
}

function getSafeDbErrorMessage(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : "";
  if (
    message.includes("DATABASE_URL") ||
    message.includes("HYPERDRIVE") ||
    message.includes("neondb_owner")
  ) {
    return "Sales database connection is not configured for a least-privilege runtime role.";
  }
  return fallback;
}

function formatTableSchemaLines(fqName: string, table: TableSchemaDetails): string[] {
  const colSummary = table.columns
    .map((c) => `${c.name}: ${c.type} ${c.nullable ? "NULL" : "NOT NULL"}`)
    .join(", ");
  const pkText = table.primaryKey.length > 0 ? table.primaryKey.join(", ") : "none";
  const fkText =
    table.foreignKeys.length > 0
      ? table.foreignKeys
          .map(
            (fk) =>
              `${fk.name} (${fk.columns.join(", ")}) -> ${fk.referencesSchema}.${fk.referencesTable} (${fk.referencesColumns.join(", ")})`
          )
          .join("; ")
      : "none";
  const uniqueText =
    table.uniqueConstraints.length > 0
      ? table.uniqueConstraints.map((u) => `${u.name} (${u.columns.join(", ")})`).join("; ")
      : "none";
  const checkText =
    table.checkConstraints.length > 0
      ? table.checkConstraints.map((c) => `${c.name}: ${c.definition}`).join("; ")
      : "none";

  return [
    `- ${fqName} [${table.stage} / ${table.normalizationForm}] — ${table.purpose}`,
    `  Columns: ${colSummary}`,
    `  PK: (${pkText}) | FKs: ${fkText}`,
    `  UNIQUE: ${uniqueText} | CHECK: ${checkText}`,
  ];
}

/**
 * Cloudflare stateless createMcpHandler.
 * Created once at module level. For every incoming request, the server factory
 * builds a fresh McpServer instance, registers the read-only sales and admin tools,
 * and executes the request without keeping state in worker memory.
 */
const handler = createMcpHandler(
  () => {
    const server = new McpServer({
      name: "learn-mcp-step-06",
      version: "1.0.0",
    });

    // =========================================================================
    // NEON POSTGRES READ-ONLY SALES TOOLS
    // =========================================================================

    // Tool 1: describe_schema (read-only)
    server.tool(
      "describe_schema",
      "Inspect the Stockroom sales database schema across staging (UNF, 1NF, 2NF) and normalized 3NF tables (categories, customers, products, orders, order_items), including columns, composite org_id primary keys, foreign keys, and why order_items keeps historical unit_price. Use this when asked to explain how the database is structured or normalized.",
      {},
      {
        readOnlyHint: true,
      },
      async () => {
        try {
          const ctx = getRequestContext();
          const schema = await forTenant(ctx, (tx) =>
            describeSalesSchema(tx.query)
          );
          const tableNames = Object.keys(schema.tables);

          const summaryLines = [
            "Stockroom Sales Schema (Neon Postgres — 3NF with composite org_id keys)",
            `Tables inspected (${tableNames.length}): ${tableNames.join(", ")}`,
            `Tenant isolation: ${schema.tenantStrategy.summary}`,
            "",
            "Normalization stages:",
            `- UNF: ${schema.normalizationStages.UNF}`,
            `- 1NF: ${schema.normalizationStages["1NF"]}`,
            `- 2NF: ${schema.normalizationStages["2NF"]}`,
            `- 3NF: ${schema.normalizationStages["3NF"]}`,
            "",
            `Historical pricing (${schema.historicalPricing.column} vs ${schema.historicalPricing.catalogColumn}): ${schema.historicalPricing.explanation}`,
            "",
            `Final 3NF Production Tables (${schema.final3nfTables.length}):`,
            ...schema.final3nfTables.flatMap((name) => {
              const table = schema.tables[name];
              return table ? formatTableSchemaLines(name, table) : [];
            }),
            "",
            `Staging Tables — Normalization History Only (${schema.stagingTables.length}):`,
            ...schema.stagingTables.flatMap((name) => {
              const table = schema.tables[name];
              return table ? formatTableSchemaLines(name, table) : [];
            }),
          ];

          return {
            content: [
              {
                type: "text" as const,
                text: summaryLines.join("\n"),
              },
            ],
            structuredContent: schema,
          };
        } catch (err: unknown) {
          console.error(
            "[mcp-sales] describe_schema failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to inspect the sales schema right now. Please try again."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "SCHEMA_INSPECT_FAILED",
              message,
            },
          };
        }
      }
    );

    // Tool 2: answer_business_question (read-only, fixed parameterized SQL)
    server.tool(
      "answer_business_question",
      "Answer one of ten pre-defined Stockroom sales business questions from the normalized 3NF Neon Postgres tables, automatically scoped to the signed-in user's company (org_id). Never accepts raw SQL.",
      {
        question: z
          .enum(BUSINESS_QUESTION_KEYS)
          .describe(
            "Fixed business question to answer: monthly_revenue, top_products, best_customers, revenue_by_category, revenue_by_city, order_status_breakdown, average_order_value, repeat_customers, historical_price_drift, or multi_line_orders."
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(10)
          .optional()
          .describe(
            "Maximum rows to return for ranked/list questions (default: 10, max: 50)."
          ),
      },
      {
        readOnlyHint: true,
      },
      async ({ question, limit }) => {
        try {
          const ctx = getRequestContext();
          const { auth } = ctx;
          const result = await forTenant(ctx, (tx) =>
            answerBusinessQuestion(tx.query, tx.orgId, question, limit ?? 10)
          );

          const textSummary =
            result.rowCount === 0
              ? `${result.title} (${auth.companyName}): No sales records found for this company yet. Seed demo data with 'npm run db:seed -- --org-id ${auth.orgId}'.`
              : `${result.title} — ${auth.companyName} (${result.rowCount} row(s)):\n` +
                result.rows
                  .map((row) => `- ${JSON.stringify(row)}`)
                  .join("\n");

          return {
            content: [{ type: "text" as const, text: textSummary }],
            structuredContent: result,
          };
        } catch (err: unknown) {
          console.error(
            "[mcp-sales] answer_business_question failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to answer the requested sales question right now. Please try again."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "BUSINESS_QUERY_FAILED",
              question,
              message,
            },
          };
        }
      }
    );

    // Tool 3: compare_designs (read-only, staging.flat_sales vs 3NF)
    server.tool(
      "compare_designs",
      "Compare the original unnormalized staging.flat_sales spreadsheet against the normalized 3NF schema for the signed-in company, highlighting concrete update, insert, delete, and 1NF anomalies (such as conflicting customer cities or category drift).",
      {
        comparison: z
          .enum(DESIGN_COMPARISON_KEYS)
          .describe(
            "Anomaly or design aspect to compare: customer_cities, category_consistency, product_item_counts, revenue_and_historical_pricing, or anomalies_overview."
          ),
      },
      {
        readOnlyHint: true,
      },
      async ({ comparison }) => {
        try {
          const ctx = getRequestContext();
          const { auth } = ctx;
          const result = await forTenant(ctx, (tx) =>
            compareDesigns(tx.query, tx.orgId, comparison)
          );

          const textSummary = [
            `Design Comparison (${comparison}) — ${auth.companyName}`,
            `Why normalization matters: ${result.anomaly}`,
            `Flat spreadsheet results (${result.flatDesignResults.length}): ${JSON.stringify(result.flatDesignResults)}`,
            `Normalized 3NF results (${result.normalizedDesignResults.length}): ${JSON.stringify(result.normalizedDesignResults)}`,
          ].join("\n");

          return {
            content: [{ type: "text" as const, text: textSummary }],
            structuredContent: result,
          };
        } catch (err: unknown) {
          console.error(
            "[mcp-sales] compare_designs failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to compare flat and normalized designs right now. Please try again."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "COMPARE_DESIGNS_FAILED",
              comparison,
              message,
            },
          };
        }
      }
    );

    // Tool 4: list_company_members (admin-only, read-only, backed by D1 AUTH_DB)
    server.tool(
      "list_company_members",
      "List members and roles belonging to the authenticated user's active Stockroom company. Admin-only: callers with the 'member' role receive a 403 Forbidden error.",
      {
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(50)
          .optional()
          .describe(
            "Maximum number of company members to return (default: 50, max: 100)"
          ),
      },
      {
        readOnlyHint: true,
      },
      async ({ limit }) => {
        const { env, auth } = getRequestContext();

        if (auth.role !== "admin") {
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `403 Forbidden: Only company admins can list company members. Your current role in "${auth.companyName}" is '${auth.role}'.`,
              },
            ],
            structuredContent: {
              error: "FORBIDDEN",
              status: 403,
              requiredRole: "admin",
              currentRole: auth.role,
              message: "Only company admins can list company members.",
            },
          };
        }

        const pageLimit = limit ?? 50;
        const members = await listCompanyMembers(
          env.AUTH_DB,
          auth.orgId,
          pageLimit
        );

        const summary =
          members.length === 0
            ? `No members found in "${auth.companyName}".`
            : `Members of "${auth.companyName}" (${members.length}):\n` +
              members
                .map((m) => `- ${m.name} <${m.email}> (${m.role})`)
                .join("\n");

        return {
          content: [
            {
              type: "text" as const,
              text: summary,
            },
          ],
          structuredContent: {
            organizationId: auth.orgId,
            companyName: auth.companyName,
            members,
            count: members.length,
          },
        };
      }
    );

    // Tool 5: list_orders (read-only, filters + cursor pagination)
    server.tool(
      "list_orders",
      "List normalized orders for the authenticated company with optional date range, customer, product, and status filters plus deterministic cursor pagination. Keeps output compact for the model context.",
      {
        dateFrom: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Optional start order date (inclusive, YYYY-MM-DD)."),
        dateTo: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Optional end order date (inclusive, YYYY-MM-DD)."),
        customerId: z
          .string()
          .trim()
          .min(1)
          .max(64)
          .optional()
          .describe("Optional customer ID filter (e.g. CUST-101)."),
        productId: z
          .string()
          .trim()
          .min(1)
          .max(64)
          .optional()
          .describe("Optional product ID filter to find orders containing this product."),
        status: z
          .enum(["pending", "fulfilled", "cancelled"])
          .optional()
          .describe("Optional order status filter."),
        cursor: z
          .string()
          .trim()
          .min(1)
          .max(256)
          .optional()
          .describe("Opaque pagination cursor returned by the previous list_orders call."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(10)
          .optional()
          .describe("Maximum orders per page (default: 10, max: 50)."),
      },
      {
        readOnlyHint: true,
      },
      async ({ dateFrom, dateTo, customerId, productId, status, cursor, limit }) => {
        try {
          const ctx = getRequestContext();
          const { auth } = ctx;
          const result = await forTenant(ctx, (tx) =>
            listOrders(tx.query, tx.orgId, {
              dateFrom,
              dateTo,
              customerId,
              productId,
              status,
              cursor,
              limit,
            })
          );

          const header = `Orders for "${auth.companyName}" (${result.orderCount} shown, hasMore=${result.hasMore})`;
          const lines =
            result.orders.length === 0
              ? [header, "No orders match the requested filters."]
              : [
                  header,
                  ...result.orders.map(
                    (o) =>
                      `- ${o.orderId} (${o.orderDate}, ${o.status}) | ${o.customerName} [${o.customerCity}] | ${o.lineCount} line(s), ${o.totalUnits} unit(s), total=${o.orderTotal}`
                  ),
                  result.nextCursor ? `Next cursor: ${result.nextCursor}` : "End of results.",
                ];

          return {
            content: [{ type: "text" as const, text: lines.join("\n") }],
            structuredContent: result,
          };
        } catch (err: unknown) {
          if (err instanceof SalesQueryValidationError) {
            return {
              isError: true,
              content: [{ type: "text" as const, text: err.message }],
              structuredContent: {
                error: err.code,
                message: err.message,
              },
            };
          }
          console.error(
            "[mcp-sales] list_orders failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to list orders right now. Please try again."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "LIST_ORDERS_FAILED",
              message,
            },
          };
        }
      }
    );

    // Tool 6: get_sales_summary (read-only, grouped fulfilled totals + grand totals)
    server.tool(
      "get_sales_summary",
      "Summarize fulfilled sales revenue and units grouped by month, product, or customer, including grand totals and optional date filters. Reuses normalized 3NF aggregation queries.",
      {
        groupBy: z
          .enum(SUMMARY_GROUP_BY_KEYS)
          .describe("Grouping dimension: month, product, or customer."),
        dateFrom: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Optional start order date (inclusive, YYYY-MM-DD)."),
        dateTo: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Optional end order date (inclusive, YYYY-MM-DD)."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(10)
          .optional()
          .describe("Maximum number of summary groups to return (default: 10, max: 50)."),
      },
      {
        readOnlyHint: true,
      },
      async ({ groupBy, dateFrom, dateTo, limit }) => {
        try {
          const ctx = getRequestContext();
          const { auth } = ctx;
          const result = await forTenant(ctx, (tx) =>
            getSalesSummary(tx.query, tx.orgId, {
              groupBy,
              dateFrom,
              dateTo,
              limit,
            })
          );

          const gt = result.grandTotals;
          const summaryLines = [
            `Sales Summary by ${groupBy} — ${auth.companyName}`,
            `Grand totals (fulfilled): ${gt.fulfilledOrderCount} order(s), ${gt.totalUnitsSold} unit(s), revenue=${gt.totalRevenue}`,
            result.groups.length === 0
              ? "No fulfilled sales match the requested date range."
              : `Top ${result.groupCount} group(s): ${JSON.stringify(result.groups)}`,
          ];

          return {
            content: [{ type: "text" as const, text: summaryLines.join("\n") }],
            structuredContent: result,
          };
        } catch (err: unknown) {
          if (err instanceof SalesQueryValidationError) {
            return {
              isError: true,
              content: [{ type: "text" as const, text: err.message }],
              structuredContent: {
                error: err.code,
                message: err.message,
              },
            };
          }
          console.error(
            "[mcp-sales] get_sales_summary failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to compute sales summary right now. Please try again."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "SALES_SUMMARY_FAILED",
              groupBy,
              message,
            },
          };
        }
      }
    );

    // Tool 7: create_order (transactional write scoped to signed-in tenant via forTenant)
    server.tool(
      "create_order",
      "Create a new sales order and its line items inside a single PostgreSQL transaction scoped to the authenticated company via RLS. Copies current product catalog prices into historical order_items.unit_price.",
      {
        customerId: z
          .string()
          .trim()
          .min(1)
          .max(64)
          .describe("Existing customer ID belonging to the signed-in company."),
        orderDate: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Optional order date (YYYY-MM-DD, defaults to today UTC)."),
        status: z
          .enum(["pending", "fulfilled"])
          .default("pending")
          .optional()
          .describe("Initial order status (pending or fulfilled; default: pending)."),
        items: z
          .array(
            z.object({
              productId: z
                .string()
                .trim()
                .min(1)
                .max(64)
                .describe("Existing product ID belonging to the signed-in company."),
              quantity: z
                .number()
                .int()
                .min(1)
                .max(10000)
                .describe("Positive integer quantity (1-10000)."),
            })
          )
          .min(1)
          .max(50)
          .describe("Non-empty list of unique product line items (1-50 lines)."),
      },
      {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
      async ({ customerId, orderDate, status, items }) => {
        try {
          const ctx = getRequestContext();
          const { auth } = ctx;
          const created = await forTenant(ctx, (tx) =>
            createOrder(tx.query, tx.orgId, {
              customerId,
              orderDate,
              status,
              items,
            })
          );

          const textSummary = [
            `Created order ${created.orderId} for "${auth.companyName}"`,
            `Customer: ${created.customerName} (${created.customerId}, ${created.customerCity})`,
            `Date: ${created.orderDate} | Status: ${created.status} | Lines: ${created.lineCount} | Units: ${created.totalUnits} | Total: ${created.orderTotal}`,
          ].join("\n");

          return {
            content: [{ type: "text" as const, text: textSummary }],
            structuredContent: created,
          };
        } catch (err: unknown) {
          if (err instanceof SalesQueryValidationError) {
            return {
              isError: true,
              content: [{ type: "text" as const, text: err.message }],
              structuredContent: {
                error: err.code,
                message: err.message,
              },
            };
          }
          console.error(
            "[mcp-sales] create_order failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = getSafeDbErrorMessage(
            err,
            "Unable to create order right now. The transaction was rolled back."
          );
          return {
            isError: true,
            content: [{ type: "text" as const, text: message }],
            structuredContent: {
              error: "CREATE_ORDER_FAILED",
              message,
            },
          };
        }
      }
    );

    // Cast: @modelcontextprotocol/sdk McpServer to agents McpServerFactory
    // return type (avoids structural mismatch on internal methods).
    return server as any;
  },
  {
    route: "/mcp",
  }
);

const PUBLIC_CORS_AUTH_PATHS = new Set([
  "/api/auth/jwks",
  "/api/auth/oauth2/token",
  "/api/auth/oauth2/register",
  "/api/auth/oauth2/revoke",
  "/api/auth/oauth2/introspect",
  "/api/auth/oauth2/userinfo",
]);

function withCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  if (!headers.has("Access-Control-Allow-Origin")) {
    headers.set("Access-Control-Allow-Origin", "*");
  }
  headers.set("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, MCP-Protocol-Version, DPoP"
  );
  headers.set("Access-Control-Expose-Headers", "WWW-Authenticate, Mcp-Session-Id");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function corsPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, MCP-Protocol-Version, DPoP",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export function createFetchHandler(options?: { runSalesQuery?: QueryRunner }) {
  return {
    async fetch(
      request: Request,
      env: Env,
      ctx: ExecutionContext
    ): Promise<Response> {
      const url = new URL(request.url);

      // 1. OAuth 2.1 / RFC 9728 / RFC 8414 discovery endpoints
      if (url.pathname.startsWith("/.well-known/")) {
        if (request.method === "OPTIONS") {
          return corsPreflightResponse();
        }
        const auth = createAuth(env, request.url);
        if (url.pathname === "/.well-known/oauth-authorization-server") {
          const res = await oauthProviderAuthServerMetadata(auth)(request);
          return withCorsHeaders(res);
        }
        if (url.pathname === "/.well-known/openid-configuration") {
          const res = await oauthProviderOpenIdConfigMetadata(auth)(request);
          return withCorsHeaders(res);
        }
        const res = await auth.handler(request);
        return withCorsHeaders(res);
      }

      // 2. Better Auth endpoints (signup, signin, oauth2/*, jwks)
      if (url.pathname === "/api/auth" || url.pathname.startsWith("/api/auth/")) {
        const isPublicCorsEndpoint = PUBLIC_CORS_AUTH_PATHS.has(url.pathname);
        if (request.method === "OPTIONS" && isPublicCorsEndpoint) {
          return corsPreflightResponse();
        }
        const auth = createAuth(env, request.url);
        const res = await auth.handler(request);
        if (isPublicCorsEndpoint) {
          return withCorsHeaders(res);
        }
        return res;
      }

      // 3. Browser UI pages for OAuth login, company selection, and consent
      if (url.pathname === "/sign-in" && request.method === "GET") {
        return renderSignInPage(url);
      }
      if (url.pathname === "/select-organization" && request.method === "GET") {
        const auth = createAuth(env, request.url);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) {
          return Response.redirect(
            new URL(`/sign-in${url.search}`, url.origin).toString(),
            302
          );
        }
        const memberships = await listUserMemberships(
          env.AUTH_DB,
          session.user.id
        );
        const activeOrgId = (session.session as Record<string, unknown>)
          .activeOrganizationId as string | undefined;
        return renderSelectOrganizationPage(memberships, activeOrgId);
      }
      if (url.pathname === "/consent" && request.method === "GET") {
        const auth = createAuth(env, request.url);
        const session = await auth.api.getSession({ headers: request.headers });
        const activeOrgId = (
          session?.session as Record<string, unknown> | undefined
        )?.activeOrganizationId as string | undefined;
        const activeCompany =
          session && activeOrgId
            ? await getUserMembership(env.AUTH_DB, session.user.id, activeOrgId)
            : null;
        return renderConsentPage(url, activeCompany);
      }

      // 4. Handle MCP Streamable HTTP transport at /mcp (OAuth-protected)
      if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
        if (request.method === "OPTIONS") {
          return corsPreflightResponse();
        }
        const mcpResponse = await authenticateMcpRequest(
          request,
          env,
          (verifiedReq, verifiedAuth) =>
            requestStorage.run(
              { env, auth: verifiedAuth, runSalesQuery: options?.runSalesQuery },
              () => handler(verifiedReq, env, ctx)
            )
        );
        return withCorsHeaders(mcpResponse);
      }

      // 5. Health / info endpoint
      if (url.pathname === "/") {
        return new Response(
          JSON.stringify({
            status: "ok",
            server: "learn-mcp-step-06",
            endpoint: "/mcp",
            description:
              "Stockroom production sales remote MCP server with Better Auth + D1 OAuth + Hyperdrive/pg + Neon Postgres",
            auth: {
              provider: "better-auth",
              protectedResourceMetadata: "/.well-known/oauth-protected-resource",
              authorizationServerMetadata:
                "/.well-known/oauth-authorization-server",
            },
            primitives: {
              tools: [
                "describe_schema",
                "answer_business_question",
                "compare_designs",
                "list_company_members",
                "list_orders",
                "get_sales_summary",
                "create_order",
              ],
              resources: [],
              prompts: [],
            },
          }),
          {
            headers: {
              "Content-Type": "application/json",
              "X-Content-Type-Options": "nosniff",
            },
          }
        );
      }

      return new Response("Not Found", { status: 404 });
    },
  };
}

export default createFetchHandler();
