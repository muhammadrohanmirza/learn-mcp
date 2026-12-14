import "./zod-preload";
import { createMcpHandler } from "agents/mcp/server";
import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  oauthProviderAuthServerMetadata,
  oauthProviderOpenIdConfigMetadata,
} from "@better-auth/oauth-provider";
import { z } from "zod";
import { AsyncLocalStorage } from "node:async_hooks";
import { createAuth, type AuthEnv } from "./auth";
import {
  renderConsentPage,
  renderInvitationsPage,
  renderSelectOrganizationPage,
  renderSignInPage,
} from "./auth-pages";
import {
  getCompanySettings,
  updateCompanySettings,
} from "./db/company-settings";
import { type NeonEnv } from "./db/neon";
import { forTenant } from "./db/tenant-router";
import {
  tenantKey,
  withTenantPrompt,
  withTenantResource,
  withTenantTool,
  type TenantContext,
} from "./tenant";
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
import {
  inviteCompanyMember,
  listPendingInvitationsForUserEmail,
  OrgManagementError,
  removeCompanyMember,
} from "./org-management";
import { authenticateMcpRequest } from "./mcp-auth";

export interface Env extends AuthEnv, NeonEnv {
  COMPANY_SETTINGS?: KVNamespace;
}

export interface RequestContext {
  env: Env;
  auth: TenantContext;
  requestUrl: string;
  runSalesQuery?: QueryRunner;
  runSalesQueryByBinding?: Record<string, QueryRunner>;
}

function forbiddenAdminResponse(tenant: TenantContext, actionSummary: string) {
  return {
    isError: true as const,
    content: [
      {
        type: "text" as const,
        text: `403 Forbidden: Only company admins can ${actionSummary}. Your current role in "${tenant.companyName}" is '${tenant.role}'.`,
      },
    ],
    structuredContent: {
      error: "FORBIDDEN",
      status: 403,
      requiredRole: "admin",
      currentRole: tenant.role,
      message: `Only company admins can ${actionSummary}.`,
    },
  };
}

// Request-scoped storage for Cloudflare Workers environment bindings + verified tenant context.
// Guarantees zero state retention between requests and prevents cross-request leakage.
const requestStorage = new AsyncLocalStorage<RequestContext>();

function getRequestContext(): RequestContext {
  const current = requestStorage.getStore();
  if (!current?.env || !current?.auth) {
    throw new Error(
      "Request context (env + verified tenant context) is not available in the current execution context."
    );
  }
  return current;
}

export function getTenantContext(): TenantContext {
  return getRequestContext().auth;
}

export function getAuthContext(): TenantContext {
  return getTenantContext();
}

export { withTenantPrompt, withTenantResource, withTenantTool };

function getSafeDbErrorMessage(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : "";
  if (
    message.includes("DATABASE_URL") ||
    message.includes("HYPERDRIVE") ||
    message.includes("Hyperdrive") ||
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
      name: "learn-mcp-step-07",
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
      async () =>
        withTenantTool(getTenantContext, async (tenant) => {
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
              { orgId: tenant.orgId, requestId: tenant.requestId },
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
        })({})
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
      withTenantTool(getTenantContext, async (tenant, { question, limit }) => {
        try {
          const ctx = getRequestContext();
          const result = await forTenant(ctx, (tx) =>
            answerBusinessQuestion(tx.query, tx.orgId, question, limit ?? 10)
          );

          const textSummary =
            result.rowCount === 0
              ? `${result.title} (${tenant.companyName}): No sales records found for this company yet. Seed demo data with 'npm run db:seed -- --org-id ${tenant.orgId}'.`
              : `${result.title} — ${tenant.companyName} (${result.rowCount} row(s)):\n` +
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
            { orgId: tenant.orgId, requestId: tenant.requestId },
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
      })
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
      withTenantTool(getTenantContext, async (tenant, { comparison }) => {
        try {
          const ctx = getRequestContext();
          const result = await forTenant(ctx, (tx) =>
            compareDesigns(tx.query, tx.orgId, comparison)
          );

          const textSummary = [
            `Design Comparison (${comparison}) — ${tenant.companyName}`,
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
            { orgId: tenant.orgId, requestId: tenant.requestId },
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
      })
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
      withTenantTool(getTenantContext, async (tenant, { limit }) => {
        const { env } = getRequestContext();

        if (tenant.role !== "admin") {
          return forbiddenAdminResponse(tenant, "list company members");
        }

        const pageLimit = limit ?? 50;
        const members = await listCompanyMembers(
          env.AUTH_DB,
          tenant.orgId,
          pageLimit
        );

        const summary =
          members.length === 0
            ? `No members found in "${tenant.companyName}".`
            : `Members of "${tenant.companyName}" (${members.length}):\n` +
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
            organizationId: tenant.orgId,
            companyName: tenant.companyName,
            members,
            count: members.length,
          },
        };
      })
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
      withTenantTool(
        getTenantContext,
        async (
          tenant,
          { dateFrom, dateTo, customerId, productId, status, cursor, limit }
        ) => {
          try {
            const ctx = getRequestContext();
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

            const header = `Orders for "${tenant.companyName}" (${result.orderCount} shown, hasMore=${result.hasMore})`;
            const lines =
              result.orders.length === 0
                ? [header, "No orders match the requested filters."]
                : [
                    header,
                    ...result.orders.map(
                      (o) =>
                        `- ${o.orderId} (${o.orderDate}, ${o.status}) | ${o.customerName} [${o.customerCity}] | ${o.lineCount} line(s), ${o.totalUnits} unit(s), total=${o.orderTotal}`
                    ),
                    result.nextCursor
                      ? `Next cursor: ${result.nextCursor}`
                      : "End of results.",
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
              { orgId: tenant.orgId, requestId: tenant.requestId },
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
      )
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
      withTenantTool(
        getTenantContext,
        async (tenant, { groupBy, dateFrom, dateTo, limit }) => {
          try {
            const ctx = getRequestContext();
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
              `Sales Summary by ${groupBy} — ${tenant.companyName}`,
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
              { orgId: tenant.orgId, requestId: tenant.requestId },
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
      )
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
      withTenantTool(
        getTenantContext,
        async (tenant, { customerId, orderDate, status, items }) => {
          try {
            const ctx = getRequestContext();
            const created = await forTenant(ctx, (tx) =>
              createOrder(tx.query, tx.orgId, {
                customerId,
                orderDate,
                status,
                items,
              })
            );

            const textSummary = [
              `Created order ${created.orderId} for "${tenant.companyName}"`,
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
              { orgId: tenant.orgId, requestId: tenant.requestId },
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
      )
    );

    // Tool 8: get_company_settings (read-only, Neon RLS + tenant-scoped KV cache)
    server.tool(
      "get_company_settings",
      "Read per-company configuration (currency, fiscalYearStart month 1-12, and salesThreshold) for the authenticated company. Reads from tenant-scoped Workers KV cache first and falls back to Neon under forced RLS.",
      {},
      {
        readOnlyHint: true,
      },
      async () =>
        withTenantTool(getTenantContext, async (tenant) => {
          try {
            const ctx = getRequestContext();
            const settings = await getCompanySettings(ctx);
            const summary =
              `Settings for "${tenant.companyName}": currency=${settings.currency}, ` +
              `fiscalYearStart=${settings.fiscalYearStart}, salesThreshold=${settings.salesThreshold} ` +
              `(cache=${settings.cacheStatus}, key=${settings.cacheKey})`;

            return {
              content: [{ type: "text" as const, text: summary }],
              structuredContent: settings,
            };
          } catch (err: unknown) {
            console.error(
              "[mcp-sales] get_company_settings failed",
              { orgId: tenant.orgId, requestId: tenant.requestId },
              err instanceof Error ? err.message : "unknown error"
            );
            const message = getSafeDbErrorMessage(
              err,
              "Unable to read company settings right now. Please try again."
            );
            return {
              isError: true,
              content: [{ type: "text" as const, text: message }],
              structuredContent: {
                error: "COMPANY_SETTINGS_READ_FAILED",
                message,
              },
            };
          }
        })({})
    );

    // Tool 9: update_company_settings (admin-only write to Neon + invalidates KV cache)
    server.tool(
      "update_company_settings",
      "Update per-company settings (currency, fiscalYearStart month 1-12, salesThreshold) for the authenticated company in Neon under RLS and invalidate its KV cache entry. Admin-only: members receive 403 Forbidden.",
      {
        currency: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code such as USD or PKR.")
          .optional()
          .describe("3-letter uppercase ISO currency code (e.g. USD, PKR, EUR)."),
        fiscalYearStart: z
          .number()
          .int()
          .min(1)
          .max(12)
          .optional()
          .describe("Fiscal year starting month number (1=January through 12=December)."),
        salesThreshold: z
          .number()
          .min(0)
          .max(1_000_000_000)
          .optional()
          .describe("Monthly/target sales threshold amount (>= 0)."),
      },
      {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      withTenantTool(
        getTenantContext,
        async (tenant, { currency, fiscalYearStart, salesThreshold }) => {
          if (tenant.role !== "admin") {
            return forbiddenAdminResponse(tenant, "update company settings");
          }
          if (
            currency === undefined &&
            fiscalYearStart === undefined &&
            salesThreshold === undefined
          ) {
            return {
              isError: true,
              content: [
                {
                  type: "text" as const,
                  text: "Provide at least one setting to update (currency, fiscalYearStart, or salesThreshold).",
                },
              ],
              structuredContent: {
                error: "INVALID_INPUT",
                message:
                  "Provide at least one setting to update (currency, fiscalYearStart, or salesThreshold).",
              },
            };
          }

          try {
            const ctx = getRequestContext();
            const updated = await updateCompanySettings(ctx, {
              currency,
              fiscalYearStart,
              salesThreshold,
            });
            const summary =
              `Updated settings for "${tenant.companyName}": currency=${updated.currency}, ` +
              `fiscalYearStart=${updated.fiscalYearStart}, salesThreshold=${updated.salesThreshold} ` +
              `(invalidated KV key ${updated.cacheKey}).`;

            return {
              content: [{ type: "text" as const, text: summary }],
              structuredContent: updated,
            };
          } catch (err: unknown) {
            console.error(
              "[mcp-sales] update_company_settings failed",
              { orgId: tenant.orgId, requestId: tenant.requestId },
              err instanceof Error ? err.message : "unknown error"
            );
            const message = getSafeDbErrorMessage(
              err,
              "Unable to update company settings right now. Please try again."
            );
            return {
              isError: true,
              content: [{ type: "text" as const, text: message }],
              structuredContent: {
                error: "COMPANY_SETTINGS_UPDATE_FAILED",
                message,
              },
            };
          }
        }
      )
    );

    // Tool 10: list_my_companies (read-only D1 membership list; no company-switching tool)
    server.tool(
      "list_my_companies",
      "List all Stockroom companies that the authenticated user belongs to, along with the active company bound to this token. Users must reconnect and select the target company to work in another company.",
      {},
      {
        readOnlyHint: true,
      },
      async () =>
        withTenantTool(getTenantContext, async (tenant) => {
          const { env } = getRequestContext();
          const memberships = await listUserMemberships(
            env.AUTH_DB,
            tenant.userId
          );
          const companies = memberships.map((m) => ({
            organizationId: m.organizationId,
            organizationName: m.organizationName,
            organizationSlug: m.organizationSlug,
            role: m.role,
            isActiveTokenCompany: m.organizationId === tenant.orgId,
          }));

          const switchInstruction =
            "Access tokens are bound to one company at connect time. To work in another company, reconnect your MCP client and select that company during authorization.";
          const summaryLines = [
            `Active company: "${tenant.companyName}" (${tenant.orgId}, role=${tenant.role}, tier=${tenant.tier})`,
            `Your companies (${companies.length}):`,
            ...companies.map(
              (c) =>
                `- ${c.organizationName} (${c.organizationSlug}, role=${c.role})${c.isActiveTokenCompany ? " [active]" : ""}`
            ),
            switchInstruction,
          ];

          return {
            content: [{ type: "text" as const, text: summaryLines.join("\n") }],
            structuredContent: {
              activeOrganizationId: tenant.orgId,
              activeCompanyName: tenant.companyName,
              activeRole: tenant.role,
              companies,
              count: companies.length,
              switchInstruction,
            },
          };
        })({})
    );

    // Tool 11: invite_member (admin-only Better Auth organization invitation; sends no email)
    server.tool(
      "invite_member",
      "Create a pending organization invitation in Better Auth for the authenticated company. Admin-only: members receive 403 Forbidden. Does NOT send email; share the returned invitation ID or /invitations path directly with the invitee, who must sign in with a matching verified email.",
      {
        email: z
          .string()
          .trim()
          .email()
          .max(254)
          .describe("Work email address of the person to invite."),
        role: z
          .enum(["member", "admin"])
          .default("member")
          .optional()
          .describe("Role to assign upon acceptance (member or admin; default: member)."),
      },
      {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
      withTenantTool(getTenantContext, async (tenant, { email, role }) => {
        if (tenant.role !== "admin") {
          return forbiddenAdminResponse(tenant, "invite company members");
        }
        try {
          const { env, requestUrl } = getRequestContext();
          const result = await inviteCompanyMember(env, requestUrl, tenant, {
            email,
            role: role ?? "member",
          });
          const summary = [
            `Created pending ${result.role} invitation (${result.invitationId}) for ${result.email} in "${result.companyName}".`,
            `No email was sent by this server. Direct the user to sign in with a verified matching email at ${result.acceptPath}.`,
          ].join("\n");

          return {
            content: [{ type: "text" as const, text: summary }],
            structuredContent: result,
          };
        } catch (err: unknown) {
          if (err instanceof OrgManagementError) {
            return {
              isError: true,
              content: [{ type: "text" as const, text: err.message }],
              structuredContent: {
                error: err.code,
                status: err.status,
                message: err.message,
              },
            };
          }
          console.error(
            "[mcp-sales] invite_member failed",
            { orgId: tenant.orgId, requestId: tenant.requestId },
            err instanceof Error ? err.message : "unknown error"
          );
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: "Unable to create member invitation right now.",
              },
            ],
            structuredContent: {
              error: "INVITE_MEMBER_FAILED",
              message: "Unable to create member invitation right now.",
            },
          };
        }
      })
    );

    // Tool 12: remove_member (admin-only Better Auth organization removal; immediate revocation)
    server.tool(
      "remove_member",
      "Remove a member from the authenticated company via Better Auth's organization adapter. Removed members lose /mcp access immediately on their next request. Admin-only: members receive 403 Forbidden.",
      {
        memberEmailOrId: z
          .string()
          .trim()
          .min(1)
          .max(254)
          .describe("Email address or organization member ID to remove from the active company."),
      },
      {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false,
      },
      withTenantTool(
        getTenantContext,
        async (tenant, { memberEmailOrId }) => {
          if (tenant.role !== "admin") {
            return forbiddenAdminResponse(tenant, "remove company members");
          }
          try {
            const { env, requestUrl } = getRequestContext();
            const removed = await removeCompanyMember(
              env,
              requestUrl,
              tenant,
              memberEmailOrId
            );
            return {
              content: [
                {
                  type: "text" as const,
                  text: `Removed ${removed.removedEmail} (memberId=${removed.removedMemberId}) from "${removed.companyName}". They will be denied access on their next MCP request.`,
                },
              ],
              structuredContent: removed,
            };
          } catch (err: unknown) {
            if (err instanceof OrgManagementError) {
              return {
                isError: true,
                content: [{ type: "text" as const, text: err.message }],
                structuredContent: {
                  error: err.code,
                  status: err.status,
                  message: err.message,
                },
              };
            }
            console.error(
              "[mcp-sales] remove_member failed",
              { orgId: tenant.orgId, requestId: tenant.requestId },
              err instanceof Error ? err.message : "unknown error"
            );
            return {
              isError: true,
              content: [
                {
                  type: "text" as const,
                  text: "Unable to remove company member right now.",
                },
              ],
              structuredContent: {
                error: "REMOVE_MEMBER_FAILED",
                message: "Unable to remove company member right now.",
              },
            };
          }
        }
      )
    );

    // =========================================================================
    // TENANT-ISOLATED RESOURCES & PROMPTS
    // =========================================================================

    server.resource(
      "company-settings",
      "stockroom://company/settings",
      {
        mimeType: "application/json",
        description:
          "Read the authenticated company's active configuration (currency, fiscalYearStart, salesThreshold) resolved from tenant context.",
      },
      async (uri) =>
        withTenantResource(getTenantContext, async (tenant, targetUri) => {
          const ctx = getRequestContext();
          const settings = await getCompanySettings(ctx);
          return {
            contents: [
              {
                uri: targetUri.toString(),
                mimeType: "application/json",
                text: JSON.stringify({
                  organizationId: tenant.orgId,
                  companyName: tenant.companyName,
                  currency: settings.currency,
                  fiscalYearStart: settings.fiscalYearStart,
                  salesThreshold: settings.salesThreshold,
                }),
              },
            ],
          };
        })(uri, {})
    );

    server.resource(
      "company-note",
      new ResourceTemplate("stockroom://company/{orgId}/notes/{noteId}", {
        list: undefined,
      }),
      {
        mimeType: "application/json",
        description:
          "Read a tenant-scoped company note stored under org:<orgId>:notes:<noteId>. Cross-tenant and missing note lookups fail identically.",
      },
      withTenantResource(getTenantContext, async (tenant, uri, variables) => {
        const rawOrg = Array.isArray(variables.orgId)
          ? variables.orgId[0]
          : variables.orgId;
        const rawNoteId = Array.isArray(variables.noteId)
          ? variables.noteId[0]
          : variables.noteId;
        const requestedOrgId = rawOrg?.trim() ?? "";
        const noteId = rawNoteId?.trim() ?? "";

        // Uniform NOT_FOUND error whether URI belongs to another tenant or does not exist.
        if (!requestedOrgId || !noteId || requestedOrgId !== tenant.orgId) {
          throw new Error("Note not found for this company.");
        }

        const { env } = getRequestContext();
        const kv = env.COMPANY_SETTINGS;
        if (!kv) {
          throw new Error("Note not found for this company.");
        }

        const scopedKey = tenantKey(tenant, "notes", noteId);
        const value = await kv.get(scopedKey);
        if (value === null) {
          throw new Error("Note not found for this company.");
        }

        return {
          contents: [
            {
              uri: uri.toString(),
              mimeType: "application/json",
              text: JSON.stringify({
                organizationId: tenant.orgId,
                noteId,
                content: value,
              }),
            },
          ],
        };
      })
    );

    server.prompt(
      "tenant_sales_brief",
      "Generate a Stockroom sales briefing prompt strictly scoped to the verified authenticated company.",
      {
        topic: z
          .enum(["orders", "settings", "summary"])
          .optional()
          .describe("Focus area for the briefing prompt (orders, settings, or summary)."),
      },
      withTenantPrompt(getTenantContext, async (tenant, { topic }) => {
        const focus = topic ?? "summary";
        return {
          description: `Company-scoped Stockroom ${focus} briefing for ${tenant.companyName}.`,
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: `Prepare a ${focus} briefing strictly for "${tenant.companyName}" (orgId=${tenant.orgId}, callerRole=${tenant.role}). Use only authenticated company tools; never reference or guess another company's identifiers.`,
              },
            },
          ],
        };
      })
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

export function createFetchHandler(options?: {
  runSalesQuery?: QueryRunner;
  runSalesQueryByBinding?: Record<string, QueryRunner>;
}) {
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
      if (url.pathname === "/invitations" && request.method === "GET") {
        const auth = createAuth(env, request.url);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) {
          return renderInvitationsPage({});
        }
        const invitations = await listPendingInvitationsForUserEmail(
          env,
          request.url,
          session.user.email
        );
        return renderInvitationsPage({
          email: session.user.email,
          emailVerified: Boolean(session.user.emailVerified),
          invitations,
          preselectedInvitationId: url.searchParams.get("invitationId"),
        });
      }

      // 4. Handle MCP Streamable HTTP transport at /mcp (OAuth-protected)
      if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
        if (request.method === "OPTIONS") {
          return corsPreflightResponse();
        }
        const mcpResponse = await authenticateMcpRequest(
          request,
          env,
          (verifiedReq, verifiedTenant) =>
            requestStorage.run(
              {
                env,
                auth: verifiedTenant,
                requestUrl: request.url,
                runSalesQuery: options?.runSalesQuery,
                runSalesQueryByBinding: options?.runSalesQueryByBinding,
              },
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
            server: "learn-mcp-step-07",
            endpoint: "/mcp",
            description:
              "Stockroom multi-tenant sales remote MCP server with Better Auth + D1 OAuth + Hyperdrive/pg + Neon Postgres",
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
                "get_company_settings",
                "update_company_settings",
                "list_my_companies",
                "invite_member",
                "remove_member",
              ],
              resources: [
                "stockroom://company/settings",
                "stockroom://company/{orgId}/notes/{noteId}",
              ],
              prompts: ["tenant_sales_brief"],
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
