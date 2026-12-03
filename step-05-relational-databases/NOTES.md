# Step 05: Relational Databases and Normal Forms with Neon (`learn-mcp-step-05`)

- **Live Worker URL:** `https://learn-mcp-step-05.rohan-stockroom-mcp.workers.dev`
- **Live MCP Endpoint:** `https://learn-mcp-step-05.rohan-stockroom-mcp.workers.dev/mcp`
- **Deployment Version ID:** `f1d928e0-20f8-4b6c-af47-629f2573648e`
- **Target Worker Name:** `learn-mcp-step-05`
- **Auth Database (D1):** `learn-mcp-step-05-auth` (`AUTH_DB`)
- **Business Database (Neon Postgres):** `neondb` (dev branch `step-05-dev`, preserved branch `step-05`)

---

## Normalization Walkthrough (UNF → 1NF → 2NF → 3NF)

### 1. Unnormalized Staging Spreadsheet (`staging.flat_sales` — `0001_create_staging_flat_sales.sql`)

The raw 2025 sales spreadsheet arrives as a single flat table (`19` rows for `org_id = 'demo'`) where every order line repeats order, customer, product, and category attributes. This produces three classic anomalies:
- **Update anomaly:** Customer `CUST-101` (`Karachi Foods`) is repeated across 7 rows; updating its city inconsistently left 5 rows as `'Karachi'` and 2 rows (`ORD-2025-009`, `ORD-2025-013`) as `'Lahore'`. Similarly, `PRD-203` (`Masala Chai Bulk 5kg`) drifted between `'Beverages'` and `'Hot Drinks'`.
- **Insert anomaly:** You cannot add a new customer or product into Stockroom without fabricating an order row.
- **Delete anomaly:** Product `PRD-207` (`Saffron Gift Tin 250g`) appears only in cancelled order `ORD-2025-014`; deleting that order erases the product and its price completely.
- **1NF multi-value cells:** Three orders (`ORD-2025-004`, `ORD-2025-009`, `ORD-2025-013`) pack two comma-separated products and categories inside a single cell.

### 2. First Normal Form (`staging.sales_1nf` — `0002_1nf_sales.sql`)

- **Rule:** Every column holds a single atomic value (no repeating groups or comma-separated lists), and every row has a primary key.
- **Change:** `unnest(string_to_array(...)) WITH ORDINALITY` splits the 3 packed multi-product cells into individual order lines (`19` flat rows → `22` atomic rows) under composite key `(org_id, order_id, line_number)`, matching historical single-item prices deterministically so gross revenue (`6716.50`) stays exact.

### 3. Second Normal Form (`staging.orders_2nf`, `staging.products_2nf`, `staging.order_items_2nf` — `0003_2nf_sales.sql`)

- **Rule:** Every non-key column must depend on the **whole** composite primary key `(org_id, order_id, line_number)`, never on just part of it.
- **Change:**
  - Order-header facts (`order_date`, `order_status`, customer fields) depend only on `(org_id, order_id)` → moved to `staging.orders_2nf`.
  - Product catalog facts (`product_name`, `category_name`, `catalog_unit_price`) depend only on `(org_id, product_id)` → moved to `staging.products_2nf`, resolving category drift deterministically (`'Beverages'` wins over `'Hot Drinks'`).
  - Line-item facts (`product_id`, `quantity`, `unit_price`) remain in `staging.order_items_2nf` with composite FKs including `org_id`.

### 4. Third Normal Form (`public` schema — `0004_3nf_schema.sql`)

- **Rule:** No non-key column may depend on another non-key column (no transitive dependencies).
- **Change:**
  - Removed transitive dependency `order_id -> customer_id -> (name, email, city)` into **`public.customers`** (resolving `CUST-101` deterministically to canonical city `'Karachi'`).
  - Removed free-text `category_name` on products into **`public.categories`**.
  - Removed derived `line_total` from **`public.order_items`** (`quantity * unit_price` is computed in queries).
- **Deliberate copy on purpose (`order_items.unit_price`):** `order_items.unit_price` intentionally stores the price at the moment of sale even though `products.catalog_unit_price` exists. When `PRD-201` (`Basmati Rice 25kg`) increased from `48.00` to `52.00` later in 2025, historical January/March orders retained `48.00` instead of silently rewriting historical revenue.

---

## Final 3NF Tables & Mermaid ER Diagram

1. **`public.categories`** — `PK (org_id, category_id)`, `UNIQUE (org_id, name)`, `CHECK (char_length(trim(name)) > 0)`
2. **`public.customers`** — `PK (org_id, customer_id)`, `UNIQUE (org_id, email)`, `CHECK` on email and non-empty name/city
3. **`public.products`** — `PK (org_id, product_id)`, `UNIQUE (org_id, name)`, `FK (org_id, category_id) -> categories`, `CHECK (catalog_unit_price >= 0)`
4. **`public.orders`** — `PK (org_id, order_id)`, `FK (org_id, customer_id) -> customers`, `CHECK (status IN ('pending', 'fulfilled', 'cancelled'))`
5. **`public.order_items`** — `PK (org_id, order_id, line_number)`, `UNIQUE (org_id, order_id, product_id)`, `FK (org_id, order_id) -> orders`, `FK (org_id, product_id) -> products`, `CHECK (quantity > 0 AND unit_price >= 0)`, historical `unit_price`

```mermaid
erDiagram
  CATEGORIES {
    text org_id PK
    text category_id PK
    text name UK
    timestamptz created_at
  }
  CUSTOMERS {
    text org_id PK
    text customer_id PK
    text name
    text email UK
    text city
    timestamptz created_at
  }
  PRODUCTS {
    text org_id PK
    text product_id PK
    text category_id FK
    text name UK
    numeric catalog_unit_price
    timestamptz created_at
  }
  ORDERS {
    text org_id PK
    text order_id PK
    text customer_id FK
    date order_date
    text status
    timestamptz created_at
  }
  ORDER_ITEMS {
    text org_id PK
    text order_id PK
    integer line_number PK
    text product_id FK
    integer quantity
    numeric unit_price
  }

  CATEGORIES ||--o{ PRODUCTS : "has (org_id, category_id)"
  CUSTOMERS ||--o{ ORDERS : "places (org_id, customer_id)"
  ORDERS ||--|{ ORDER_ITEMS : "contains (org_id, order_id)"
  PRODUCTS ||--o{ ORDER_ITEMS : "ordered in (org_id, product_id)"
```

---

## Composite Key Strategy & Tenant Isolation

- **Two-database separation:** Cloudflare D1 (`learn-mcp-step-05-auth`) holds Better Auth users, sessions, JWKS, OAuth clients/tokens, and organization memberships; Neon Postgres holds sales data only.
- **Verified `auth.orgId` on every request:** `authenticateMcpRequest()` (`src/mcp-auth.ts`) validates the Bearer JWT via Better Auth's in-process JWKS and re-checks live D1 `"member"` records on every `/mcp` call. Tool inputs never accept `orgId`, `userId`, `role`, or raw SQL.
- **Database-level composite keys:** Every business table starts its `PRIMARY KEY` and `FOREIGN KEY` constraints with `org_id` (`FOREIGN KEY (org_id, customer_id) REFERENCES public.customers (org_id, customer_id)`), making cross-tenant foreign-key links physically impossible at the database layer.
- **Fixed parameterized queries:** Every Neon query in `src/db/sales-queries.ts` binds `auth.orgId` as `$1`.

---

## MCP Tools & Fixed Business Questions

- **`describe_schema`** (`readOnlyHint: true`) — Inspects live PostgreSQL metadata (`information_schema.columns` joined with `pg_catalog.format_type` plus `pg_catalog.pg_constraint` for PKs, composite `org_id` FKs, `UNIQUE`, and `CHECK` constraints) across all 10 `staging` and `public` sales tables, separates staging tables from final 3NF tables, and explains the `order_items.unit_price` historical pricing snapshot (zero tenant rows read).
- **`answer_business_question`** (`readOnlyHint: true`) — Accepts a strict Zod `question` enum (10 fixed parameterized SQL queries scoped to `auth.orgId`) and optional bounded `limit` (1–50):
  1. `monthly_revenue`
  2. `top_products`
  3. `best_customers`
  4. `revenue_by_category`
  5. `revenue_by_city`
  6. `order_status_breakdown`
  7. `average_order_value`
  8. `repeat_customers`
  9. `historical_price_drift`
  10. `multi_line_orders`
- **`compare_designs`** (`readOnlyHint: true`) — Compares `staging.flat_sales` against the 3NF tables for the caller's company across 5 fixed comparisons (`customer_cities`, `category_consistency`, `product_item_counts`, `revenue_and_historical_pricing`, `anomalies_overview`).
- **`list_company_members`** (`readOnlyHint: true`, **admin-only**) — Lists active company members and roles from D1 (`403 FORBIDDEN` for `member` role).

---

## Migration, Seeding & Safe Local Development

1. **Local environment (`.dev.vars`, never committed):**
   - Copy `.dev.vars.example` to `.dev.vars` and set `BETTER_AUTH_SECRET` (32+ chars) and `DATABASE_URL` pointing to your Neon development branch (`step-05-dev`).
2. **Apply D1 auth migrations locally:**
   ```powershell
   npx.cmd wrangler d1 migrations apply learn-mcp-step-05-auth --local
   ```
3. **Run Neon numbered SQL migrations (`0001`–`0004`) on `step-05-dev`:**
   ```powershell
   npm.cmd run db:migrate
   ```
4. **Seed your signed-in Better Auth company (`<org_id>`) from `'demo'` idempotently:**
   ```powershell
   npm.cmd run db:seed -- --org-id <your_organization_id>
   ```
5. **Run checks locally:**
   ```powershell
   npm.cmd run typecheck
   npm.cmd test
   npx.cmd wrangler deploy --dry-run
   ```
6. **Production Neon (`step-05`) verification & migration (CMD):**
   ```cmd
   set "DATABASE_URL=<step-05 Neon branch URI>"
   npm.cmd run db:migrate -- --dry-run
   npm.cmd run db:migrate
   ```

---

## Live Deployment & Verification Summary

- **Live Worker URL:** `https://learn-mcp-step-05.rohan-stockroom-mcp.workers.dev`
- **Final Deployment Version ID:** `f1d928e0-20f8-4b6c-af47-629f2573648e`

### Claude MCP Connector Testing — Passed
Connected `https://learn-mcp-step-05.rohan-stockroom-mcp.workers.dev/mcp` via OAuth on `claude.ai` and verified all MCP tools end to end:

- **`describe_schema`:** Verified all 10 tables (`public.categories`, `public.customers`, `public.products`, `public.orders`, `public.order_items`, `staging.flat_sales`, `staging.sales_1nf`, `staging.orders_2nf`, `staging.products_2nf`, `staging.order_items_2nf`), columns, exact PostgreSQL data types and nullability, composite primary keys, composite `org_id` foreign keys, `UNIQUE` and `CHECK` constraints, and explicit separation of staging vs. final 3NF tables.
- **`answer_business_question`:** All 10 predefined business questions executed cleanly without errors.
- **`repeat_customers` consistency verified:** Islamabad Fresh Mart shows **2** fulfilled orders and **720.00** total spend, matching `best_customers` (cancelled orders excluded consistently).
- **Revenue reconciliation verified:** **6526.50** total fulfilled revenue across **14** fulfilled orders, with an average order value of **466.18**.
- **Historical pricing verified:** `public.order_items.unit_price` retains purchase-time pricing (e.g., `48.00` on early Basmati Rice 25kg orders vs. current `products.catalog_unit_price` of `52.00`), ensuring catalog price updates never rewrite historical order revenue.

### ChatGPT Connector — NOT TESTED
- **Status:** **NOT TESTED** — ChatGPT Free connector access was unavailable in the testing environment, so custom MCP connector integration in ChatGPT was not tested and is not claimed.

---

## Screenshots

Captured from live `claude.ai` MCP connector testing in `step-05-relational-databases/` (pre-fix baselines `claude-1.png`–`claude-3.png` and full post-fix `describe_schema` verification `claude-4.1.png`–`claude-4.7.png`):

- `claude-1.png` — Initial `describe_schema` call in Claude showing the pre-fix schema summary and flagging missing column/PK/FK metadata.
- `claude-2.png` — Follow-up verification showing the complete raw pre-fix `describe_schema` response before PostgreSQL catalog enrichment.
- `claude-3.png` — Pre-seed `answer_business_question` check listing all 10 predefined questions and confirming tenant scoping prior to seeding org sales data.
- `claude-4.1.png` — Post-fix `describe_schema` verification (Part A: Final 3NF tables `public.categories` and start of `public.customers` with PostgreSQL types, nullability, PK, `UNIQUE`, and `CHECK` constraints).
- `claude-4.2.png` — Post-fix `describe_schema` verification (`public.customers` and `public.products` including `numeric(10,2)`, composite FK to `public.categories`, `UNIQUE`, and `CHECK` constraints).
- `claude-4.3.png` — Post-fix `describe_schema` verification (`public.orders` and `public.order_items` columns, composite PKs, composite FKs, `UNIQUE`, and `CHECK` constraints).
- `claude-4.4.png` — Post-fix `describe_schema` verification (`public.order_items` constraints, 3NF FK chain, and Part B staging table `staging.flat_sales`).
- `claude-4.5.png` — Post-fix `describe_schema` verification (`staging.sales_1nf` columns, composite PK, and `CHECK` constraints).
- `claude-4.6.png` — Post-fix `describe_schema` verification (`staging.orders_2nf` and `staging.products_2nf` schemas and constraints).
- `claude-4.7.png` — Post-fix `describe_schema` verification (`staging.order_items_2nf` constraints, tenant isolation explanation, historical `order_items.unit_price` verification showing `48.00` vs. `52.00`, and metadata observations).
