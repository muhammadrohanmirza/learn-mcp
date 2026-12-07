export type QueryRunner = <T extends Record<string, unknown>>(
  sqlText: string,
  params?: unknown[]
) => Promise<T[]>;

export const BUSINESS_QUESTION_KEYS = [
  "monthly_revenue",
  "top_products",
  "best_customers",
  "revenue_by_category",
  "revenue_by_city",
  "order_status_breakdown",
  "average_order_value",
  "repeat_customers",
  "historical_price_drift",
  "multi_line_orders",
] as const;

export type BusinessQuestionKey = (typeof BUSINESS_QUESTION_KEYS)[number];

export const DESIGN_COMPARISON_KEYS = [
  "customer_cities",
  "category_consistency",
  "product_item_counts",
  "revenue_and_historical_pricing",
  "anomalies_overview",
] as const;

export type DesignComparisonKey = (typeof DESIGN_COMPARISON_KEYS)[number];

export const SUMMARY_GROUP_BY_KEYS = ["month", "product", "customer"] as const;
export type SalesSummaryGroupBy = (typeof SUMMARY_GROUP_BY_KEYS)[number];

export type SalesQueryErrorCode =
  | "INVALID_DATE_RANGE"
  | "INVALID_CURSOR"
  | "INVALID_INPUT"
  | "DUPLICATE_PRODUCT"
  | "NOT_FOUND";

export class SalesQueryValidationError extends Error {
  readonly code: SalesQueryErrorCode;

  constructor(code: SalesQueryErrorCode, message: string) {
    super(message);
    this.name = "SalesQueryValidationError";
    this.code = code;
  }
}

export function validateIsoDate(value: string, fieldName: string): string {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    throw new SalesQueryValidationError(
      "INVALID_INPUT",
      `${fieldName} must be in YYYY-MM-DD format.`
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new SalesQueryValidationError(
      "INVALID_INPUT",
      `${fieldName} is not a valid calendar date.`
    );
  }
  return trimmed;
}

export function validateDateRange(
  dateFrom?: string,
  dateTo?: string
): { dateFrom?: string; dateTo?: string } {
  const normalizedFrom = dateFrom ? validateIsoDate(dateFrom, "dateFrom") : undefined;
  const normalizedTo = dateTo ? validateIsoDate(dateTo, "dateTo") : undefined;
  if (normalizedFrom && normalizedTo && normalizedFrom > normalizedTo) {
    throw new SalesQueryValidationError(
      "INVALID_DATE_RANGE",
      "dateFrom cannot be later than dateTo."
    );
  }
  return { dateFrom: normalizedFrom, dateTo: normalizedTo };
}

interface SummarySqlConfig {
  selectColumns: string;
  fromAndJoins: string;
  whereOwnerPrefix: string;
  groupBy: string;
  orderBy: string;
}

const SUMMARY_SQL_CONFIGS: Record<SalesSummaryGroupBy, SummarySqlConfig> = {
  month: {
    selectColumns: `
        to_char(date_trunc('month', o.order_date), 'YYYY-MM') AS month,
        COUNT(DISTINCT o.order_id)::int AS order_count,
        COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS revenue`,
    fromAndJoins: `
      FROM public.orders o
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id`,
    whereOwnerPrefix: "o.org_id = $1",
    groupBy: "date_trunc('month', o.order_date)",
    orderBy: "date_trunc('month', o.order_date) ASC",
  },
  product: {
    selectColumns: `
        p.product_id,
        p.name AS product_name,
        c.name AS category_name,
        p.catalog_unit_price::text AS catalog_unit_price,
        COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS revenue`,
    fromAndJoins: `
      FROM public.products p
      INNER JOIN public.categories c
        ON c.org_id = p.org_id AND c.category_id = p.category_id
      INNER JOIN public.order_items oi
        ON oi.org_id = p.org_id AND oi.product_id = p.product_id
      INNER JOIN public.orders o
        ON o.org_id = oi.org_id AND o.order_id = oi.order_id`,
    whereOwnerPrefix: "p.org_id = $1",
    groupBy: "p.product_id, p.name, c.name, p.catalog_unit_price",
    orderBy: "SUM(oi.quantity * oi.unit_price) DESC, p.product_id ASC",
  },
  customer: {
    selectColumns: `
        cu.customer_id,
        cu.name AS customer_name,
        cu.city,
        COUNT(DISTINCT o.order_id)::int AS order_count,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS total_spend`,
    fromAndJoins: `
      FROM public.customers cu
      INNER JOIN public.orders o
        ON o.org_id = cu.org_id AND o.customer_id = cu.customer_id
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id`,
    whereOwnerPrefix: "cu.org_id = $1",
    groupBy: "cu.customer_id, cu.name, cu.city",
    orderBy: "SUM(oi.quantity * oi.unit_price) DESC, cu.customer_id ASC",
  },
};

function buildFulfilledSummarySql(
  groupBy: SalesSummaryGroupBy,
  options: { extraPredicates?: string[]; limitParamIndex?: number } = {}
): string {
  const cfg = SUMMARY_SQL_CONFIGS[groupBy];
  const whereClauses = [
    cfg.whereOwnerPrefix,
    "o.status = 'fulfilled'",
    ...(options.extraPredicates ?? []),
  ];
  const limitClause = options.limitParamIndex
    ? `\n      LIMIT $${options.limitParamIndex}`
    : "";

  return `
      SELECT${cfg.selectColumns}${cfg.fromAndJoins}
      WHERE ${whereClauses.join("\n        AND ")}
      GROUP BY ${cfg.groupBy}
      ORDER BY ${cfg.orderBy}${limitClause}
    `;
}

interface QuestionSpec {
  title: string;
  description: string;
  usesLimit: boolean;
  sql: string;
}

const QUESTION_REGISTRY: Record<BusinessQuestionKey, QuestionSpec> = {
  monthly_revenue: {
    title: "Monthly Revenue (2025)",
    description:
      "Fulfilled order count, units sold, and revenue grouped by calendar month.",
    usesLimit: false,
    sql: buildFulfilledSummarySql("month"),
  },
  top_products: {
    title: "Top Products by Revenue",
    description:
      "Products ranked by fulfilled sales revenue and total units sold.",
    usesLimit: true,
    sql: buildFulfilledSummarySql("product", { limitParamIndex: 2 }),
  },
  best_customers: {
    title: "Best Customers by Spend",
    description:
      "Customers ranked by fulfilled lifetime spend and order count.",
    usesLimit: true,
    sql: buildFulfilledSummarySql("customer", { limitParamIndex: 2 }),
  },
  revenue_by_category: {
    title: "Revenue by Product Category",
    description:
      "Fulfilled sales revenue, product count, and units sold per normalized category.",
    usesLimit: false,
    sql: `
      SELECT
        c.category_id,
        c.name AS category_name,
        COUNT(DISTINCT p.product_id)::int AS product_count,
        COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS revenue
      FROM public.categories c
      INNER JOIN public.products p
        ON p.org_id = c.org_id AND p.category_id = c.category_id
      INNER JOIN public.order_items oi
        ON oi.org_id = p.org_id AND oi.product_id = p.product_id
      INNER JOIN public.orders o
        ON o.org_id = oi.org_id AND o.order_id = oi.order_id
      WHERE c.org_id = $1
        AND o.status = 'fulfilled'
      GROUP BY c.category_id, c.name
      ORDER BY SUM(oi.quantity * oi.unit_price) DESC, c.name ASC
    `,
  },
  revenue_by_city: {
    title: "Revenue by Customer City",
    description:
      "Fulfilled orders and revenue grouped by each customer's canonical 3NF city.",
    usesLimit: false,
    sql: `
      SELECT
        cu.city,
        COUNT(DISTINCT cu.customer_id)::int AS customer_count,
        COUNT(DISTINCT o.order_id)::int AS order_count,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS revenue
      FROM public.customers cu
      INNER JOIN public.orders o
        ON o.org_id = cu.org_id AND o.customer_id = cu.customer_id
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id
      WHERE cu.org_id = $1
        AND o.status = 'fulfilled'
      GROUP BY cu.city
      ORDER BY SUM(oi.quantity * oi.unit_price) DESC, cu.city ASC
    `,
  },
  order_status_breakdown: {
    title: "Order Status Breakdown",
    description:
      "Order counts, line item counts, and gross order value across fulfilled, pending, and cancelled orders.",
    usesLimit: false,
    sql: `
      SELECT
        o.status,
        COUNT(DISTINCT o.order_id)::int AS order_count,
        COUNT(oi.line_number)::int AS line_item_count,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS gross_value
      FROM public.orders o
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id
      WHERE o.org_id = $1
      GROUP BY o.status
      ORDER BY o.status ASC
    `,
  },
  average_order_value: {
    title: "Average Fulfilled Order Value",
    description:
      "Summary metrics for fulfilled orders: order count, total revenue, and average order value.",
    usesLimit: false,
    sql: `
      WITH per_order AS (
        SELECT
          o.order_id,
          SUM(oi.quantity * oi.unit_price) AS order_total
        FROM public.orders o
        INNER JOIN public.order_items oi
          ON oi.org_id = o.org_id AND oi.order_id = o.order_id
        WHERE o.org_id = $1
          AND o.status = 'fulfilled'
        GROUP BY o.order_id
      )
      SELECT
        COUNT(*)::int AS fulfilled_order_count,
        COALESCE(SUM(order_total), 0)::numeric(12, 2)::text AS total_revenue,
        COALESCE(ROUND(AVG(order_total), 2), 0)::numeric(12, 2)::text AS average_order_value
      FROM per_order
    `,
  },
  repeat_customers: {
    title: "Repeat Customers",
    description:
      "Customers who placed more than one fulfilled order, with first/last fulfilled order dates and lifetime fulfilled spend.",
    usesLimit: true,
    sql: `
      SELECT
        cu.customer_id,
        cu.name AS customer_name,
        cu.city,
        COUNT(DISTINCT o.order_id)::int AS order_count,
        MIN(o.order_date)::text AS first_order_date,
        MAX(o.order_date)::text AS last_order_date,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS total_spend
      FROM public.customers cu
      INNER JOIN public.orders o
        ON o.org_id = cu.org_id AND o.customer_id = cu.customer_id
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id
      WHERE cu.org_id = $1
        AND o.status = 'fulfilled'
      GROUP BY cu.customer_id, cu.name, cu.city
      HAVING COUNT(DISTINCT o.order_id) >= 2
      ORDER BY COUNT(DISTINCT o.order_id) DESC, SUM(oi.quantity * oi.unit_price) DESC
      LIMIT $2
    `,
  },
  historical_price_drift: {
    title: "Historical Sale Price vs. Current Catalog Price",
    description:
      "Order lines where order_items.unit_price differs from current products.catalog_unit_price (showing the deliberate 3NF price snapshot).",
    usesLimit: true,
    sql: `
      SELECT
        o.order_id,
        o.order_date::text AS order_date,
        p.product_id,
        p.name AS product_name,
        oi.unit_price::text AS historical_unit_price,
        p.catalog_unit_price::text AS current_catalog_price,
        oi.quantity
      FROM public.order_items oi
      INNER JOIN public.orders o
        ON o.org_id = oi.org_id AND o.order_id = oi.order_id
      INNER JOIN public.products p
        ON p.org_id = oi.org_id AND p.product_id = oi.product_id
      WHERE oi.org_id = $1
        AND oi.unit_price <> p.catalog_unit_price
      ORDER BY o.order_date ASC, o.order_id ASC
      LIMIT $2
    `,
  },
  multi_line_orders: {
    title: "Multi-Line Orders",
    description:
      "Orders containing two or more normalized line items.",
    usesLimit: true,
    sql: `
      SELECT
        o.order_id,
        o.order_date::text AS order_date,
        cu.name AS customer_name,
        COUNT(oi.line_number)::int AS line_count,
        SUM(oi.quantity)::int AS total_units,
        SUM(oi.quantity * oi.unit_price)::numeric(12, 2)::text AS order_total
      FROM public.orders o
      INNER JOIN public.customers cu
        ON cu.org_id = o.org_id AND cu.customer_id = o.customer_id
      INNER JOIN public.order_items oi
        ON oi.org_id = o.org_id AND oi.order_id = o.order_id
      WHERE o.org_id = $1
      GROUP BY o.order_id, o.order_date, cu.name
      HAVING COUNT(oi.line_number) >= 2
      ORDER BY o.order_date ASC, o.order_id ASC
      LIMIT $2
    `,
  },
};

export interface SchemaColumnRow extends Record<string, unknown> {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
}

export interface SchemaConstraintRow extends Record<string, unknown> {
  table_schema: string;
  table_name: string;
  constraint_name: string;
  constraint_type: "PRIMARY KEY" | "FOREIGN KEY" | "UNIQUE" | "CHECK";
  columns: string[] | string | null;
  referenced_schema: string | null;
  referenced_table: string | null;
  referenced_columns: string[] | string | null;
  definition: string;
}

export interface TableForeignKey {
  name: string;
  columns: string[];
  referencesSchema: string;
  referencesTable: string;
  referencesColumns: string[];
  includesOrgId: boolean;
  definition: string;
}

export interface TableUniqueConstraint {
  name: string;
  columns: string[];
  definition: string;
}

export interface TableCheckConstraint {
  name: string;
  definition: string;
}

export type TableStage = "staging" | "final_3nf";
export type NormalizationForm = "UNF" | "1NF" | "2NF" | "3NF";

export interface TableSchemaDetails {
  schema: "staging" | "public";
  table: string;
  stage: TableStage;
  normalizationForm: NormalizationForm;
  purpose: string;
  columns: Array<{ name: string; type: string; nullable: boolean }>;
  primaryKey: string[];
  foreignKeys: TableForeignKey[];
  uniqueConstraints: TableUniqueConstraint[];
  checkConstraints: TableCheckConstraint[];
}

const TABLE_STAGE_METADATA: Record<
  string,
  {
    schema: "staging" | "public";
    table: string;
    stage: TableStage;
    normalizationForm: NormalizationForm;
    purpose: string;
  }
> = {
  "staging.flat_sales": {
    schema: "staging",
    table: "flat_sales",
    stage: "staging",
    normalizationForm: "UNF",
    purpose: "Raw unnormalized spreadsheet import containing comma-separated multi-product cells.",
  },
  "staging.sales_1nf": {
    schema: "staging",
    table: "sales_1nf",
    stage: "staging",
    normalizationForm: "1NF",
    purpose: "Atomic line-item staging table before separating partial and transitive dependencies.",
  },
  "staging.orders_2nf": {
    schema: "staging",
    table: "orders_2nf",
    stage: "staging",
    normalizationForm: "2NF",
    purpose: "Intermediate 2NF order header table holding customer attributes before 3NF extraction.",
  },
  "staging.products_2nf": {
    schema: "staging",
    table: "products_2nf",
    stage: "staging",
    normalizationForm: "2NF",
    purpose: "Intermediate 2NF product table before category extraction.",
  },
  "staging.order_items_2nf": {
    schema: "staging",
    table: "order_items_2nf",
    stage: "staging",
    normalizationForm: "2NF",
    purpose: "Intermediate 2NF order line-items table.",
  },
  "public.categories": {
    schema: "public",
    table: "categories",
    stage: "final_3nf",
    normalizationForm: "3NF",
    purpose: "Tenant-scoped product categories extracted in 3NF to remove category-level redundancy.",
  },
  "public.customers": {
    schema: "public",
    table: "customers",
    stage: "final_3nf",
    normalizationForm: "3NF",
    purpose: "Tenant-scoped customer directory extracted in 3NF (one canonical row per customer per tenant).",
  },
  "public.products": {
    schema: "public",
    table: "products",
    stage: "final_3nf",
    normalizationForm: "3NF",
    purpose: "Tenant-scoped product catalog holding current catalog_unit_price and foreign key to categories.",
  },
  "public.orders": {
    schema: "public",
    table: "orders",
    stage: "final_3nf",
    normalizationForm: "3NF",
    purpose: "Tenant-scoped order headers with order status, order date, and composite FK to customers.",
  },
  "public.order_items": {
    schema: "public",
    table: "order_items",
    stage: "final_3nf",
    normalizationForm: "3NF",
    purpose:
      "Tenant-scoped order line items referencing orders and products, storing historical unit_price at time of purchase.",
  },
};

function parsePgTextArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.length > 0);
  }
  if (typeof value === "string" && value.startsWith("{") && value.endsWith("}")) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(",")
      .map((part) => part.trim().replace(/^"(.*)"$/, "$1"))
      .filter((part) => part.length > 0);
  }
  return [];
}

function createEmptyTableDetails(fqName: string, schema: string, table: string): TableSchemaDetails {
  const meta = TABLE_STAGE_METADATA[fqName];
  if (meta) {
    return {
      ...meta,
      columns: [],
      primaryKey: [],
      foreignKeys: [],
      uniqueConstraints: [],
      checkConstraints: [],
    };
  }
  const normalizedSchema = schema === "staging" ? "staging" : "public";
  return {
    schema: normalizedSchema,
    table,
    stage: normalizedSchema === "staging" ? "staging" : "final_3nf",
    normalizationForm: normalizedSchema === "staging" ? "UNF" : "3NF",
    purpose: "Inspected table.",
    columns: [],
    primaryKey: [],
    foreignKeys: [],
    uniqueConstraints: [],
    checkConstraints: [],
  };
}

export async function describeSalesSchema(queryFn: QueryRunner) {
  const columns = await queryFn<SchemaColumnRow>(
    `SELECT
       c.table_schema,
       c.table_name,
       c.column_name,
       pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type,
       c.is_nullable
     FROM information_schema.columns c
     JOIN pg_catalog.pg_namespace n
       ON n.nspname = c.table_schema
     JOIN pg_catalog.pg_class cls
       ON cls.relnamespace = n.oid
      AND cls.relname = c.table_name
      AND cls.relkind IN ('r', 'p')
     JOIN pg_catalog.pg_attribute a
       ON a.attrelid = cls.oid
      AND a.attname = c.column_name
      AND a.attnum > 0
      AND NOT a.attisdropped
     WHERE (c.table_schema = 'public' AND c.table_name IN ('categories', 'customers', 'products', 'orders', 'order_items'))
        OR (c.table_schema = 'staging' AND c.table_name IN ('flat_sales', 'sales_1nf', 'orders_2nf', 'products_2nf', 'order_items_2nf'))
     ORDER BY c.table_schema ASC, c.table_name ASC, c.ordinal_position ASC`
  );

  // Use pg_catalog.pg_constraint instead of information_schema.table_constraints
  // so PostgreSQL 18 synthetic NOT NULL checks (contype = 'n') are excluded and
  // full composite FK target tables, columns, and CHECK definitions are preserved.
  const constraints = await queryFn<SchemaConstraintRow>(
    `SELECT
       n.nspname AS table_schema,
       cls.relname AS table_name,
       c.conname AS constraint_name,
       CASE c.contype
         WHEN 'p' THEN 'PRIMARY KEY'
         WHEN 'f' THEN 'FOREIGN KEY'
         WHEN 'u' THEN 'UNIQUE'
         WHEN 'c' THEN 'CHECK'
       END AS constraint_type,
       COALESCE(
         ARRAY(
           SELECT att.attname::text
           FROM unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord)
           JOIN pg_catalog.pg_attribute att
             ON att.attrelid = c.conrelid
            AND att.attnum = k.attnum
           ORDER BY k.ord ASC
         ),
         ARRAY[]::text[]
       ) AS columns,
       ref_ns.nspname AS referenced_schema,
       ref_cls.relname AS referenced_table,
       CASE
         WHEN c.contype = 'f' AND c.confkey IS NOT NULL THEN
           ARRAY(
             SELECT ref_att.attname::text
             FROM unnest(c.confkey) WITH ORDINALITY AS fk(attnum, ord)
             JOIN pg_catalog.pg_attribute ref_att
               ON ref_att.attrelid = c.confrelid
              AND ref_att.attnum = fk.attnum
             ORDER BY fk.ord ASC
           )
         ELSE ARRAY[]::text[]
       END AS referenced_columns,
       pg_catalog.pg_get_constraintdef(c.oid, true) AS definition
     FROM pg_catalog.pg_constraint c
     JOIN pg_catalog.pg_class cls
       ON cls.oid = c.conrelid
     JOIN pg_catalog.pg_namespace n
       ON n.oid = cls.relnamespace
     LEFT JOIN pg_catalog.pg_class ref_cls
       ON ref_cls.oid = c.confrelid
     LEFT JOIN pg_catalog.pg_namespace ref_ns
       ON ref_ns.oid = ref_cls.relnamespace
     WHERE c.contype IN ('p', 'f', 'u', 'c')
       AND (
         (n.nspname = 'public' AND cls.relname IN ('categories', 'customers', 'products', 'orders', 'order_items'))
         OR (n.nspname = 'staging' AND cls.relname IN ('flat_sales', 'sales_1nf', 'orders_2nf', 'products_2nf', 'order_items_2nf'))
       )
     ORDER BY n.nspname ASC, cls.relname ASC, c.contype ASC, c.conname ASC`
  );

  const tablesByName: Record<string, TableSchemaDetails> = {};

  for (const col of columns) {
    const fqName = `${col.table_schema}.${col.table_name}`;
    tablesByName[fqName] ??= createEmptyTableDetails(fqName, col.table_schema, col.table_name);
    tablesByName[fqName].columns.push({
      name: col.column_name,
      type: col.data_type,
      nullable: col.is_nullable === "YES",
    });
  }

  for (const con of constraints) {
    const fqName = `${con.table_schema}.${con.table_name}`;
    const entry = (tablesByName[fqName] ??= createEmptyTableDetails(
      fqName,
      con.table_schema,
      con.table_name
    ));
    const cols = parsePgTextArray(con.columns);
    const refCols = parsePgTextArray(con.referenced_columns);

    if (con.constraint_type === "PRIMARY KEY") {
      entry.primaryKey = cols;
    } else if (con.constraint_type === "FOREIGN KEY") {
      entry.foreignKeys.push({
        name: con.constraint_name,
        columns: cols,
        referencesSchema: con.referenced_schema ?? con.table_schema,
        referencesTable: con.referenced_table ?? "",
        referencesColumns: refCols,
        includesOrgId: cols.includes("org_id") && refCols.includes("org_id"),
        definition: con.definition,
      });
    } else if (con.constraint_type === "UNIQUE") {
      entry.uniqueConstraints.push({
        name: con.constraint_name,
        columns: cols,
        definition: con.definition,
      });
    } else if (con.constraint_type === "CHECK") {
      entry.checkConstraints.push({
        name: con.constraint_name,
        definition: con.definition,
      });
    }
  }

  const stagingTables = Object.keys(tablesByName).filter(
    (name) => tablesByName[name]?.stage === "staging"
  );
  const final3nfTables = Object.keys(tablesByName).filter(
    (name) => tablesByName[name]?.stage === "final_3nf"
  );

  return {
    tenantStrategy: {
      column: "org_id",
      compositePrimaryKeys: true,
      compositeForeignKeys: true,
      summary:
        "Every normalized business table includes org_id in its PRIMARY KEY and FOREIGN KEY definitions, physically preventing cross-tenant references.",
    },
    normalizationStages: {
      UNF: "staging.flat_sales — Flat spreadsheet repeating customer/product facts with comma-separated multi-product cells.",
      "1NF": "staging.sales_1nf — Splits multi-product cells into atomic rows with composite PK (org_id, order_id, line_number).",
      "2NF": "staging.orders_2nf, staging.products_2nf, staging.order_items_2nf — Eliminates partial dependencies on composite keys.",
      "3NF":
        "public.categories, public.customers, public.products, public.orders, public.order_items — Eliminates transitive dependencies while deliberately preserving order_items.unit_price as a historical price snapshot.",
    },
    stagingTables,
    final3nfTables,
    historicalPricing: {
      column: "public.order_items.unit_price",
      catalogColumn: "public.products.catalog_unit_price",
      isTransitiveDependency: false,
      explanation:
        "order_items.unit_price records the agreed transaction price at the time the order was placed, whereas products.catalog_unit_price holds the current catalog price. Keeping unit_price on order_items is a deliberate 3NF design choice so updating a product's catalog price never rewrites historical order revenue.",
    },
    tables: tablesByName,
  };
}

export async function answerBusinessQuestion(
  queryFn: QueryRunner,
  orgId: string,
  question: BusinessQuestionKey,
  limit = 10
) {
  const spec = QUESTION_REGISTRY[question];
  const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
  const params = spec.usesLimit ? [orgId, boundedLimit] : [orgId];
  const rows = await queryFn<Record<string, unknown>>(spec.sql, params);

  return {
    question,
    title: spec.title,
    description: spec.description,
    organizationId: orgId,
    rowCount: rows.length,
    rows,
  };
}

export async function compareDesigns(
  queryFn: QueryRunner,
  orgId: string,
  comparison: DesignComparisonKey
) {
  switch (comparison) {
    case "customer_cities": {
      const flatRows = await queryFn(
        `SELECT
           customer_id,
           customer_name,
           ARRAY_AGG(DISTINCT customer_city ORDER BY customer_city) AS cities_seen,
           COUNT(*)::int AS spreadsheet_rows
         FROM staging.flat_sales
         WHERE org_id = $1
         GROUP BY customer_id, customer_name
         HAVING COUNT(DISTINCT customer_city) > 1
         ORDER BY customer_id ASC`,
        [orgId]
      );
      const normalizedRows = await queryFn(
        `SELECT
           cu.customer_id,
           cu.name AS customer_name,
           cu.city AS canonical_city,
           COUNT(DISTINCT o.order_id)::int AS order_count
         FROM public.customers cu
         LEFT JOIN public.orders o
           ON o.org_id = cu.org_id AND o.customer_id = cu.customer_id
         WHERE cu.org_id = $1
         GROUP BY cu.customer_id, cu.name, cu.city
         ORDER BY cu.customer_id ASC`,
        [orgId]
      );
      return {
        comparison,
        anomaly:
          "Update anomaly: repeating customer_city across every order row let the same customer acquire conflicting cities ('Karachi' and 'Lahore').",
        flatDesignResults: flatRows,
        normalizedDesignResults: normalizedRows,
      };
    }

    case "category_consistency": {
      const flatRows = await queryFn(
        `SELECT
           product_id,
           product_name,
           category_name,
           COUNT(*)::int AS row_count
         FROM staging.flat_sales
         WHERE org_id = $1
         GROUP BY product_id, product_name, category_name
         ORDER BY product_id ASC, category_name ASC`,
        [orgId]
      );
      const normalizedRows = await queryFn(
        `SELECT
           p.product_id,
           p.name AS product_name,
           c.name AS canonical_category,
           p.catalog_unit_price::text AS catalog_unit_price
         FROM public.products p
         INNER JOIN public.categories c
           ON c.org_id = p.org_id AND c.category_id = p.category_id
         WHERE p.org_id = $1
         ORDER BY p.product_id ASC`,
        [orgId]
      );
      return {
        comparison,
        anomaly:
          "Transitive dependency + category drift: free-text category_name on each row allowed 'Hot Drinks' vs 'Beverages' for the same product, plus compound strings like 'Grains, Edible Oils'.",
        flatDesignResults: flatRows,
        normalizedDesignResults: normalizedRows,
      };
    }

    case "product_item_counts": {
      const flatSummary = await queryFn(
        `SELECT
           COUNT(*)::int AS flat_row_count,
           COUNT(*) FILTER (WHERE product_name LIKE '%,%')::int AS packed_multi_product_rows,
           COALESCE(SUM(quantity), 0)::int AS raw_quantity_column_sum
         FROM staging.flat_sales
         WHERE org_id = $1`,
        [orgId]
      );
      const normalizedSummary = await queryFn(
        `SELECT
           COUNT(DISTINCT o.order_id)::int AS order_count,
           COUNT(oi.line_number)::int AS atomic_order_item_count,
           COALESCE(SUM(oi.quantity), 0)::int AS true_unit_sum
         FROM public.orders o
         INNER JOIN public.order_items oi
           ON oi.org_id = o.org_id AND oi.order_id = o.order_id
         WHERE o.org_id = $1`,
        [orgId]
      );
      return {
        comparison,
        anomaly:
          "1NF violation: packing multiple products into one cell hides line items and undercounts true unit volume when summing the flat table.",
        flatDesignResults: flatSummary,
        normalizedDesignResults: normalizedSummary,
      };
    }

    case "revenue_and_historical_pricing": {
      const flatSummary = await queryFn(
        `SELECT
           COUNT(*)::int AS row_count,
           COALESCE(SUM(line_total), 0)::numeric(12, 2)::text AS flat_gross_total
         FROM staging.flat_sales
         WHERE org_id = $1`,
        [orgId]
      );
      const normalizedSummary = await queryFn(
        `SELECT
           COUNT(*)::int AS line_item_count,
           COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS normalized_gross_total,
           COUNT(*) FILTER (WHERE oi.unit_price <> p.catalog_unit_price)::int AS lines_preserving_historical_price
         FROM public.order_items oi
         INNER JOIN public.products p
           ON p.org_id = oi.org_id AND p.product_id = oi.product_id
         WHERE oi.org_id = $1`,
        [orgId]
      );
      return {
        comparison,
        anomaly:
          "3NF preserves exact total revenue while storing historical sale unit_price on order_items as a deliberate copy on purpose so catalog price updates never alter past invoices.",
        flatDesignResults: flatSummary,
        normalizedDesignResults: normalizedSummary,
      };
    }

    case "anomalies_overview": {
      const flatOnlyOnceProducts = await queryFn(
        `SELECT
           product_id,
           product_name,
           order_id,
           order_status
         FROM staging.flat_sales
         WHERE org_id = $1
           AND product_id NOT LIKE '%,%'
           AND product_id IN (
             SELECT product_id
             FROM staging.flat_sales
             WHERE org_id = $1
             GROUP BY product_id
             HAVING COUNT(*) = 1
           )`,
        [orgId]
      );
      const normalizedCounts = await queryFn(
        `SELECT
           (SELECT COUNT(*)::int FROM public.categories WHERE org_id = $1) AS categories,
           (SELECT COUNT(*)::int FROM public.customers WHERE org_id = $1) AS customers,
           (SELECT COUNT(*)::int FROM public.products WHERE org_id = $1) AS products,
           (SELECT COUNT(*)::int FROM public.orders WHERE org_id = $1) AS orders,
           (SELECT COUNT(*)::int FROM public.order_items WHERE org_id = $1) AS order_items`,
        [orgId]
      );
      return {
        comparison,
        anomaly:
          "Insert/Update/Delete anomalies: in staging.flat_sales, you cannot insert a new product or customer without an order (insert anomaly), updating a city touches multiple rows unevenly (update anomaly), and deleting single-order items erases product facts (delete anomaly). 3NF isolates each entity cleanly.",
        flatDesignResults: flatOnlyOnceProducts,
        normalizedDesignResults: normalizedCounts,
      };
    }
  }
}

export interface OrderCursorPayload {
  orderDate: string;
  orderId: string;
}

export function encodeOrderCursor(payload: OrderCursorPayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeOrderCursor(cursor: string): OrderCursorPayload {
  const trimmed = cursor.trim();
  if (!trimmed || trimmed.length > 256 || !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    throw new SalesQueryValidationError(
      "INVALID_CURSOR",
      "Pagination cursor is invalid. Omit cursor to read from the first page."
    );
  }
  try {
    const padded = trimmed.replace(/-/g, "+").replace(/_/g, "/") +
      "=".repeat((4 - (trimmed.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<
      string,
      unknown
    >;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.orderDate !== "string" ||
      typeof parsed.orderId !== "string" ||
      !parsed.orderId.trim()
    ) {
      throw new Error("Missing cursor fields");
    }
    const validDate = validateIsoDate(parsed.orderDate, "cursor.orderDate");
    return {
      orderDate: validDate,
      orderId: parsed.orderId.trim(),
    };
  } catch (err) {
    if (err instanceof SalesQueryValidationError && err.code === "INVALID_CURSOR") {
      throw err;
    }
    throw new SalesQueryValidationError(
      "INVALID_CURSOR",
      "Pagination cursor is malformed. Omit cursor to read from the first page."
    );
  }
}

export type OrderStatusFilter = "pending" | "fulfilled" | "cancelled";

export interface ListOrdersOptions {
  dateFrom?: string;
  dateTo?: string;
  customerId?: string;
  productId?: string;
  status?: OrderStatusFilter;
  cursor?: string;
  limit?: number;
}

export interface OrderListRow extends Record<string, unknown> {
  order_id: string;
  order_date: string;
  status: string;
  customer_id: string;
  customer_name: string;
  customer_city: string;
  line_count: number;
  total_units: number;
  order_total: string;
}

export async function listOrders(
  queryFn: QueryRunner,
  orgId: string,
  options: ListOrdersOptions = {}
) {
  const { dateFrom, dateTo } = validateDateRange(options.dateFrom, options.dateTo);
  const decodedCursor = options.cursor ? decodeOrderCursor(options.cursor) : null;
  const boundedLimit = Math.min(Math.max(Math.trunc(options.limit ?? 10), 1), 50);

  const whereClauses: string[] = ["o.org_id = $1"];
  const params: unknown[] = [orgId];

  if (dateFrom) {
    params.push(dateFrom);
    whereClauses.push(`o.order_date >= $${params.length}::date`);
  }
  if (dateTo) {
    params.push(dateTo);
    whereClauses.push(`o.order_date <= $${params.length}::date`);
  }
  const customerId = options.customerId?.trim();
  if (customerId) {
    params.push(customerId);
    whereClauses.push(`o.customer_id = $${params.length}`);
  }
  if (options.status) {
    params.push(options.status);
    whereClauses.push(`o.status = $${params.length}`);
  }
  const productId = options.productId?.trim();
  if (productId) {
    params.push(productId);
    whereClauses.push(
      `EXISTS (
        SELECT 1
        FROM public.order_items oi_filter
        WHERE oi_filter.org_id = o.org_id
          AND oi_filter.order_id = o.order_id
          AND oi_filter.product_id = $${params.length}
      )`
    );
  }
  if (decodedCursor) {
    params.push(decodedCursor.orderDate);
    const dateIdx = params.length;
    params.push(decodedCursor.orderId);
    const idIdx = params.length;
    whereClauses.push(`(o.order_date, o.order_id) < ($${dateIdx}::date, $${idIdx})`);
  }

  params.push(boundedLimit + 1);
  const limitIdx = params.length;

  const sql = `
    SELECT
      o.order_id,
      o.order_date::text AS order_date,
      o.status,
      cu.customer_id,
      cu.name AS customer_name,
      cu.city AS customer_city,
      COUNT(oi.line_number)::int AS line_count,
      COALESCE(SUM(oi.quantity), 0)::int AS total_units,
      COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS order_total
    FROM public.orders o
    INNER JOIN public.customers cu
      ON cu.org_id = o.org_id AND cu.customer_id = o.customer_id
    INNER JOIN public.order_items oi
      ON oi.org_id = o.org_id AND oi.order_id = o.order_id
    WHERE ${whereClauses.join("\n      AND ")}
    GROUP BY o.order_id, o.order_date, o.status, cu.customer_id, cu.name, cu.city
    ORDER BY o.order_date DESC, o.order_id DESC
    LIMIT $${limitIdx}
  `;

  const rawRows = await queryFn<OrderListRow>(sql, params);
  const hasMore = rawRows.length > boundedLimit;
  const pageRows = rawRows.slice(0, boundedLimit);
  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeOrderCursor({
          orderDate: String(lastRow.order_date),
          orderId: String(lastRow.order_id),
        })
      : null;

  return {
    organizationId: orgId,
    filters: {
      dateFrom: dateFrom ?? null,
      dateTo: dateTo ?? null,
      customerId: customerId ?? null,
      productId: productId ?? null,
      status: options.status ?? null,
    },
    limit: boundedLimit,
    orderCount: pageRows.length,
    hasMore,
    nextCursor,
    orders: pageRows.map((row) => ({
      orderId: row.order_id,
      orderDate: row.order_date,
      status: row.status,
      customerId: row.customer_id,
      customerName: row.customer_name,
      customerCity: row.customer_city,
      lineCount: row.line_count,
      totalUnits: row.total_units,
      orderTotal: row.order_total,
    })),
  };
}

export interface SalesSummaryOptions {
  groupBy: SalesSummaryGroupBy;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

interface GrandTotalsRow extends Record<string, unknown> {
  fulfilled_order_count: number;
  total_units_sold: number;
  total_revenue: string;
}

export async function getSalesSummary(
  queryFn: QueryRunner,
  orgId: string,
  options: SalesSummaryOptions
) {
  const { dateFrom, dateTo } = validateDateRange(options.dateFrom, options.dateTo);
  const boundedLimit = Math.min(Math.max(Math.trunc(options.limit ?? 10), 1), 50);

  const datePredicates: string[] = [];
  const baseParams: unknown[] = [orgId];

  if (dateFrom) {
    baseParams.push(dateFrom);
    datePredicates.push(`o.order_date >= $${baseParams.length}::date`);
  }
  if (dateTo) {
    baseParams.push(dateTo);
    datePredicates.push(`o.order_date <= $${baseParams.length}::date`);
  }

  const groupParams = [...baseParams, boundedLimit];
  const groupSql = buildFulfilledSummarySql(options.groupBy, {
    extraPredicates: datePredicates,
    limitParamIndex: groupParams.length,
  });

  const totalsWhere = [
    "o.org_id = $1",
    "o.status = 'fulfilled'",
    ...datePredicates,
  ];
  const totalsSql = `
    SELECT
      COUNT(DISTINCT o.order_id)::int AS fulfilled_order_count,
      COALESCE(SUM(oi.quantity), 0)::int AS total_units_sold,
      COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12, 2)::text AS total_revenue
    FROM public.orders o
    INNER JOIN public.order_items oi
      ON oi.org_id = o.org_id AND oi.order_id = o.order_id
    WHERE ${totalsWhere.join("\n      AND ")}
  `;

  const groups = await queryFn<Record<string, unknown>>(groupSql, groupParams);
  const totalsRows = await queryFn<GrandTotalsRow>(totalsSql, baseParams);
  const totals = totalsRows[0];

  return {
    organizationId: orgId,
    groupBy: options.groupBy,
    filters: {
      dateFrom: dateFrom ?? null,
      dateTo: dateTo ?? null,
    },
    limit: boundedLimit,
    groupCount: groups.length,
    grandTotals: {
      fulfilledOrderCount: totals?.fulfilled_order_count ?? 0,
      totalUnitsSold: totals?.total_units_sold ?? 0,
      totalRevenue: totals?.total_revenue ?? "0.00",
    },
    groups,
  };
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  customerId: string;
  orderDate?: string;
  status?: "pending" | "fulfilled";
  items: CreateOrderItemInput[];
}

interface CustomerLookupRow extends Record<string, unknown> {
  customer_id: string;
  name: string;
  city: string;
}

interface ProductLookupRow extends Record<string, unknown> {
  product_id: string;
  name: string;
  catalog_unit_price: string;
}

function parsePriceToCents(priceText: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(priceText.trim());
  if (!match) {
    throw new Error(`Invalid decimal price returned from catalog: ${priceText}`);
  }
  const whole = Number(match[1]);
  const frac = (match[2] ?? "").padEnd(2, "0");
  return whole * 100 + Number(frac);
}

function formatCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const rem = Math.abs(cents % 100);
  return `${whole}.${String(rem).padStart(2, "0")}`;
}

/**
 * Validates and inserts a new normalized order + order_items inside the caller's
 * active tenant transaction (`forTenant`). Looks up customer and products strictly by
 * verified `orgId`, copying `products.catalog_unit_price` into historical
 * `order_items.unit_price`. Returns identical "not found" errors whether a target ID
 * does not exist or belongs to another organization (Book Lesson 19.10).
 */
export async function createOrder(
  queryFn: QueryRunner,
  orgId: string,
  input: CreateOrderInput
) {
  const customerId = input.customerId?.trim();
  if (!customerId || customerId.length > 64) {
    throw new SalesQueryValidationError(
      "INVALID_INPUT",
      "customerId must be a non-empty string (max 64 characters)."
    );
  }

  const orderDate = input.orderDate
    ? validateIsoDate(input.orderDate, "orderDate")
    : new Date().toISOString().slice(0, 10);
  const status = input.status ?? "pending";
  if (status !== "pending" && status !== "fulfilled") {
    throw new SalesQueryValidationError(
      "INVALID_INPUT",
      "status must be 'pending' or 'fulfilled'."
    );
  }

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50) {
    throw new SalesQueryValidationError(
      "INVALID_INPUT",
      "items must contain between 1 and 50 line items."
    );
  }

  const seenProducts = new Set<string>();
  const normalizedItems: Array<{ productId: string; quantity: number }> = [];
  for (const rawItem of input.items) {
    const productId = rawItem?.productId?.trim();
    if (!productId || productId.length > 64) {
      throw new SalesQueryValidationError(
        "INVALID_INPUT",
        "Each item must include a valid productId (1-64 characters)."
      );
    }
    if (
      typeof rawItem.quantity !== "number" ||
      !Number.isInteger(rawItem.quantity) ||
      rawItem.quantity < 1 ||
      rawItem.quantity > 10000
    ) {
      throw new SalesQueryValidationError(
        "INVALID_INPUT",
        `Quantity for product '${productId}' must be an integer between 1 and 10000.`
      );
    }
    if (seenProducts.has(productId)) {
      throw new SalesQueryValidationError(
        "DUPLICATE_PRODUCT",
        `Duplicate productId '${productId}' in order items; combine quantities into one line item.`
      );
    }
    seenProducts.add(productId);
    normalizedItems.push({ productId, quantity: rawItem.quantity });
  }

  const customerRows = await queryFn<CustomerLookupRow>(
    `SELECT customer_id, name, city
     FROM public.customers
     WHERE org_id = $1
       AND customer_id = $2`,
    [orgId, customerId]
  );
  const customer = customerRows[0];
  if (!customer) {
    throw new SalesQueryValidationError(
      "NOT_FOUND",
      "Customer was not found for this organization."
    );
  }

  const productIds = normalizedItems.map((i) => i.productId);
  const productRows = await queryFn<ProductLookupRow>(
    `SELECT product_id, name, catalog_unit_price::text AS catalog_unit_price
     FROM public.products
     WHERE org_id = $1
       AND product_id = ANY($2::text[])`,
    [orgId, productIds]
  );
  const productMap = new Map(productRows.map((p) => [p.product_id, p]));
  const missingProductIds = productIds.filter((id) => !productMap.has(id));
  if (missingProductIds.length > 0) {
    throw new SalesQueryValidationError(
      "NOT_FOUND",
      "One or more requested products were not found for this organization."
    );
  }

  const orderId = `ORD-${orderDate.slice(0, 4)}-${crypto
    .randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;

  await queryFn(
    `INSERT INTO public.orders (org_id, order_id, customer_id, order_date, status)
     VALUES ($1, $2, $3, $4::date, $5)`,
    [orgId, orderId, customer.customer_id, orderDate, status]
  );

  let totalUnits = 0;
  let totalCents = 0;
  const createdItems: Array<{
    lineNumber: number;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }> = [];

  for (let i = 0; i < normalizedItems.length; i += 1) {
    const item = normalizedItems[i]!;
    const product = productMap.get(item.productId)!;
    const lineNumber = i + 1;
    const unitCents = parsePriceToCents(product.catalog_unit_price);
    const lineCents = unitCents * item.quantity;

    await queryFn(
      `INSERT INTO public.order_items (
         org_id, order_id, line_number, product_id, quantity, unit_price
       )
       VALUES ($1, $2, $3, $4, $5, $6::numeric(10, 2))`,
      [orgId, orderId, lineNumber, product.product_id, item.quantity, product.catalog_unit_price]
    );

    totalUnits += item.quantity;
    totalCents += lineCents;
    createdItems.push({
      lineNumber,
      productId: product.product_id,
      productName: product.name,
      quantity: item.quantity,
      unitPrice: product.catalog_unit_price,
      lineTotal: formatCents(lineCents),
    });
  }

  return {
    organizationId: orgId,
    orderId,
    orderDate,
    status,
    customerId: customer.customer_id,
    customerName: customer.name,
    customerCity: customer.city,
    lineCount: createdItems.length,
    totalUnits,
    orderTotal: formatCents(totalCents),
    items: createdItems,
  };
}
