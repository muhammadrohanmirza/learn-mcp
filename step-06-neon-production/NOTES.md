Live `/mcp` URL: https://learn-mcp-step-06.rohan-stockroom-mcp.workers.dev/mcp

# Step 06 Notes — Production Data Tools on Neon: Hyperdrive, Writes & Row-Level Security

## 1. Step 06 Overview and Objectives

Step 06 upgrades the Step 05 Stockroom AI sales MCP server (`learn-mcp-step-06`) from a read-only Neon prototype to a production-hardened multi-tenant Cloudflare Worker with:

- **Pooled Postgres connectivity** via Cloudflare Hyperdrive (`HYPERDRIVE`) with query caching explicitly disabled.
- **Environment & role separation:** dedicated production Neon branch (`br-dry-king-bdzlyip9`), owner role (`neondb_owner`) restricted to migrations/admin scripts, and least-privilege Worker runtime role (`stockroom_app`) with `NOBYPASSRLS`.
- **Production data tools:** `list_orders` (filters + deterministic cursor pagination), `get_sales_summary` (month/product/customer aggregation + grand totals), and `create_order` (strict Zod + domain validation, atomic Postgres transaction copying historical `unit_price`).
- **Database-enforced multi-tenancy:** `ENABLE` + `FORCE ROW LEVEL SECURITY` across all 10 tables (5 `public.*` 3NF tables and 5 `staging.*` normalization tables), transaction-scoped `set_config('app.tenant_id', $1, true)` via `forTenant(ctx, fn)` from verified OAuth JWT `org_id`, and Book Lesson 19.10 gap closures (`REVOKE TRUNCATE`, no `SECURITY DEFINER`, no materialized views, identical `NOT_FOUND` errors).

**Target MCP server:** `https://learn-mcp-step-06.rohan-stockroom-mcp.workers.dev`
**MCP endpoint:** `https://learn-mcp-step-06.rohan-stockroom-mcp.workers.dev/mcp`

---

## 2. Production Neon Branch & Migration Status (0001–0006)

- **Production Neon branch:** `br-dry-king-bdzlyip9`
- **Direct Neon endpoint host (non-pooler):** `ep-odd-bar-bd00qlkb.c-8.us-east-2.aws.neon.tech` (`database: neondb`)
- **Migration runner:** `scripts/migrate.ts` (`npm.cmd run db:migrate`, tracking versions in `public.schema_migrations`)
- **Migration status on `br-dry-king-bdzlyip9`:** **PASS** — all 6 SQL migrations in `db/migrations/` applied:
  1. `0001_create_staging_flat_sales.sql` — unnormalized `staging.flat_sales` import table
  2. `0002_1nf_sales.sql` — `staging.sales_1nf`
  3. `0003_2nf_sales.sql` — `staging.orders_2nf`, `staging.products_2nf`, `staging.order_items_2nf`
  4. `0004_3nf_schema.sql` — normalized `public.categories`, `public.customers`, `public.products`, `public.orders`, `public.order_items` with composite tenant keys (`org_id` in every PK/FK)
  5. `0005_least_privilege_connector_role.sql` — `stockroom_app` role and strict schema/table privilege boundaries
  6. `0006_row_level_security.sql` — `ENABLE` + `FORCE` RLS, `tenant_isolation` policies, and Lesson 19.10 gap closures

---

## 3. `stockroom_app` Least-Privilege Database Role

Configured via `db/migrations/0005_least_privilege_connector_role.sql` and out-of-band password/`LOGIN` setup (`scripts/setup-connector-role.ts`), and verified against production `br-dry-king-bdzlyip9` (`npm.cmd run db:role:verify`): **PASS**.

- **Role attributes:** `LOGIN` enabled out-of-band; `NOBYPASSRLS`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOINHERIT`; migration enforces `stockroom_app` is not a member of `neon_superuser`.
- **Schema grants:** `USAGE` only on `public` and `staging`; `CREATE` revoked from `PUBLIC` and `stockroom_app`.
- **Table grants:**
  - `public.categories`, `public.customers`, `public.products`, `public.orders`, `public.order_items`: `SELECT, INSERT, UPDATE` only.
  - `staging.flat_sales`, `staging.sales_1nf`, `staging.orders_2nf`, `staging.products_2nf`, `staging.order_items_2nf`: `SELECT` only.
- **Explicitly revoked/blocked:** `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER` on all `public` and `staging` tables, and all privileges on `public.schema_migrations`.

---

## 4. Row-Level Security: ENABLE, FORCE, Policies, Tenant Isolation & Verification

Implemented in `db/migrations/0006_row_level_security.sql` and `src/db/neon.ts`:

- **Forced RLS on all 10 tables:** Both `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` are enabled on `public.categories`, `public.customers`, `public.products`, `public.orders`, `public.order_items`, `staging.flat_sales`, `staging.sales_1nf`, `staging.orders_2nf`, `staging.products_2nf`, and `staging.order_items_2nf`.
- **Policies (`tenant_isolation`):** Permissive `FOR ALL TO stockroom_app` on all 10 tables with:
  - `USING (org_id = nullif(current_setting('app.tenant_id', true), ''))`
  - `WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''))`
  - Unset (`NULL`) or empty (`''`) `app.tenant_id` evaluates to `NULL`, failing closed with `0` visible rows and rejecting writes (`42501`).
- **Transaction-scoped tenant binding (`forTenant` in `src/db/neon.ts`):** Opens `BEGIN`, runs `SELECT set_config('app.tenant_id', $1, true)` using only the OAuth JWT's verified `org_id` (transaction-local, so pooled Hyperdrive connections never leak tenant state across requests), runs tool SQL, and commits or rolls back.
- **Outside-RLS hardening (Lesson 19.10):** `REVOKE TRUNCATE` on all 10 tables from `PUBLIC`, `stockroom_app`, and `neondb_owner`; migration blocks any `SECURITY DEFINER` function or materialized view in `public`/`staging`; `create_order` returns identical `NOT_FOUND` responses for nonexistent vs. cross-tenant IDs.
- **Verification results:**
  - **Live production SQL RLS matrix (`npm.cmd run db:rls:verify` on `br-dry-king-bdzlyip9` as `stockroom_app`):** **PASS** — confirmed `relrowsecurity` and `relforcerowsecurity` on all 10 tables, `pg_policies` `USING` + `WITH CHECK` clauses on all 10 tables, `0` rows returned when `app.tenant_id` is unset, tenant-scoped isolation, and cross-tenant `INSERT` blocked with SQLSTATE `42501`.
  - **Automated Vitest RLS data matrix (`test/create-order-and-rls-matrix.spec.ts`):** **PASS** — tested against an in-memory `RlsMatrixDatabase` simulator across all business/staging tables and verified detection of all 3 planted security bugs (missing `WHERE` clause caught by `USING`, disabled `WITH CHECK` caught by cross-tenant write probe, and query outside `forTenant` failing closed).

---

## 5. Cloudflare Hyperdrive Configuration

Verified via `wrangler.jsonc` and `npx.cmd wrangler hyperdrive get b370cd4a50274c1ca957e31e50c7cb61`: **PASS**.

- **Hyperdrive name:** `learn-mcp-step-06-db`
- **Config ID:** `b370cd4a50274c1ca957e31e50c7cb61`
- **Worker binding name (`wrangler.jsonc`):** `HYPERDRIVE`
- **Origin target:** `ep-odd-bar-bd00qlkb.c-8.us-east-2.aws.neon.tech:5432` (`database: neondb`, `scheme: postgresql`, `user: stockroom_app`)
- **Origin connection limit:** `20`
- **Query caching:** `"caching": { "disabled": true }` (required so cached query results are never served across tenants when `set_config('app.tenant_id', ...)` varies per transaction).

---

## 6. Cloudflare D1 Authentication Database & Remote Migration Status

Verified via `wrangler.jsonc` and `npx.cmd wrangler d1 migrations list learn-mcp-step-06-auth --remote`: **PASS**.

- **Binding name (`wrangler.jsonc`):** `AUTH_DB`
- **Database name:** `learn-mcp-step-06-auth`
- **Database ID:** `e9845a76-ea80-45e8-afbc-6bb2dfcfa89e`
- **Migrations directory:** `migrations/` (`0001_better_auth.sql`, `0002_better_auth_v17_sync.sql`)
- **Remote migration status:** `No migrations to apply!` (both migrations applied remotely).

---

## 7. Worker Production URL & Latest Deployment Status

Verified via `wrangler.jsonc` and `npx.cmd wrangler deployments list`:

- **Worker name:** `learn-mcp-step-06` (`compatibility_date`: `2026-08-22`, `observability.enabled`: `true`)
- **Production base URL:** `https://learn-mcp-step-06.rohan-stockroom-mcp.workers.dev`
- **Latest live deployment:** Version `78e30d0d-2776-4861-bfbc-85579cc07f3f` (created `2026-12-07T11:41:58.454Z`)
- **Post-deploy signup fix note:** An earlier `invalid_signature` error on `/sign-in?utm_source=chatgpt.com` (caused by `src/auth-pages.ts` forwarding unsigned query parameters as `oauth_query`) was fixed in `src/auth-pages.ts` (`buildSignedOAuthQuery` matching Better Auth `1.7.29` `sig` + `ba_param` rules across `renderSignInPage`, `renderSelectOrganizationPage`, and `renderConsentPage`) prior to the `11:41:58Z` deployment and subsequent live Claude OAuth connection.

---

## 8. Production Secrets (Names Only)

Verified via `npx.cmd wrangler secret list`:

- `BETTER_AUTH_SECRET` (`secret_text`)
- `BETTER_AUTH_URL` (`secret_text`)

No `DATABASE_URL`, `CONNECTOR_DATABASE_URL`, or database credentials are stored as Worker secrets (`HYPERDRIVE` supplies the runtime connection string in production). `.dev.vars` remains strictly local/development-only and excluded via `.gitignore`; only `.dev.vars.example` with placeholder values is present for repository commits.

---

## 9. Runtime Database Connection & Production Fail-Closed Behavior

Verified in `src/db/neon.ts` and unit-tested in `test/neon-helper.spec.ts`: **PASS**.

- `getRuntimeDbConnection(env)` always prefers `env.HYPERDRIVE.connectionString` (`source: "hyperdrive"`).
- `assertConnectorRuntimeUri()` rejects any URI using privileged role `neondb_owner` across `HYPERDRIVE`, `CONNECTOR_DATABASE_URL`, and `DATABASE_URL`.
- `isProductionWorkerEnv(env)` detects non-loopback `https://` `BETTER_AUTH_URL` and **fails closed** when `HYPERDRIVE` is missing — throwing `"Production Worker requires the HYPERDRIVE binding. Direct DATABASE_URL and CONNECTOR_DATABASE_URL fallbacks are disabled in production."` rather than falling back to `DATABASE_URL` or `CONNECTOR_DATABASE_URL`.
- Local development prefers `CONNECTOR_DATABASE_URL` over `DATABASE_URL`.

---

## 10. Automated Verification Summary

Latest runs verified locally inside `step-06-neon-production/`:

| Check                       | Command                                           | Result                                      | Scope / Notes                                                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript & Wrangler types | `npm.cmd run typecheck` (`wrangler types && tsc`) | **PASS** (exit `0`)                         | Strict TypeScript 7 typecheck + regenerated `worker-configuration.d.ts`                                                                                                                                                    |
| Full Vitest suite           | `npm.cmd test` (`vitest run`)                     | **PASS** (exit `0`, **11 files, 63 tests**) | Cloudflare Workers runtime (`@cloudflare/vitest-pool-workers`) + in-memory `RlsMatrixDatabase` + Better Auth D1 OAuth/PKCE + `utm_source` regression suite; uses non-secret dummy Hyperdrive string in `vitest.config.mts` |
| Wrangler bundle & bindings  | `npx.cmd wrangler deploy --dry-run`               | **PASS** (exit `0`)                         | `Total Upload: 4805.28 KiB / gzip: 875.34 KiB`; binds `env.AUTH_DB` (`learn-mcp-step-06-auth`) and `env.HYPERDRIVE` (`b370cd4a50274c1ca957e31e50c7cb61`)                                                                   |

---

## 11. Claude MCP Connection & Live Tool-Testing Results

Evidence saved in `step-06-neon-production/` screenshots `claude-1.png` through `claude-6.png` (`claude.ai`, connector `Rohan-stockroom-mcp MCP`, authenticated as `Muhammad Rohan MIrza's Company`, `org_id`: `9622f873-896a-4753-abd8-c40426175926`, `2026-12-07` `4:55–4:57 PM`):

| Tool                       | Evidence       | Status                | Observed Live Result                                                                                                                                                                                |
| -------------------------- | -------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `describe_schema`          | `claude-1.png` | **PASS**              | Returned normalized 3NF tables (`categories`, `customers`, `products`, `orders`, `order_items`), composite FK relationships, historical pricing rule, and staging normalization tables.             |
| `get_sales_summary`        | `claude-2.png` | **PASS (empty data)** | Returned `Total revenue: 0.00` and `Total orders: 0 (fulfilled)` for the authenticated company.                                                                                                     |
| `list_orders`              | `claude-3.png` | **PASS (empty data)** | Called unfiltered (`limit=50`); returned `0` orders (`hasMore=false`).                                                                                                                              |
| `answer_business_question` | `claude-4.png` | **PASS (empty data)** | Tested `top_products`, `best_customers`, and `revenue_by_category` (`limit=50`); returned empty sales records and seed prompt (`npm run db:seed -- --org-id 9622f873-896a-4753-abd8-c40426175926`). |
| `list_company_members`     | `claude-5.png` | **PASS**              | Confirmed D1 live admin membership enforcement (`role: admin`, 1 member returned in `AUTH_DB`).                                                                                                     |
| `compare_designs`          | `claude-6.png` | **PASS (empty data)** | Executed `anomalies_overview` against live Neon Postgres; confirmed `0` rows in `staging.flat_sales` and `0` rows across the 5 `3NF` tables.                                                        |
| `create_order`             | —              | **NOT TESTED (live)** | Not executed in Claude so no unnecessary test order was created in production.                                                                                                                      |

> **Important data caveat:** Production business and staging tables in Neon currently contain **no seeded sales or catalog data (`0` rows)** for organization `9622f873-896a-4753-abd8-c40426175926` (confirmed in `claude-6.png`). Therefore, the live `get_sales_summary`, `list_orders`, `answer_business_question`, and `compare_designs` calls verify live OAuth authentication, Hyperdrive connectivity, RLS transaction setup, and empty-result behavior — **not** populated-data reporting or multi-page cursor pagination.

---

## 12. `create_order` Implementation & Automated Test Status

- **Implementation (`src/index.ts`, `src/db/sales-queries.ts`):**
  - Input schema validated with Zod: `customerId`, optional `orderDate` (`YYYY-MM-DD`, checked as valid calendar date), `status` (`pending` or `fulfilled`, default `pending`), and 1–50 `items` (`productId`, integer `quantity` 1–10000).
  - Runs atomically inside `forTenant(ctx, fn)`: verifies customer and every product exist for the authenticated `org_id`, rejects duplicate `productId` lines (`DUPLICATE_PRODUCT`), inserts `public.orders` and `public.order_items`, and copies `products.catalog_unit_price` into `order_items.unit_price`.
- **Automated Vitest coverage (`test/create-order-and-rls-matrix.spec.ts`):** **PASS** — covers multi-line order creation + unit price snapshotting, full transaction `ROLLBACK` on mid-write failure (`CREATE_ORDER_FAILED`, 0 partial rows persisted), identical `NOT_FOUND` responses for nonexistent vs. cross-tenant customer/product IDs, and validation errors (`DUPLICATE_PRODUCT`, invalid date, zero quantity) using `RlsMatrixDatabase`.
- **Live production execution:** **NOT TESTED** — intentionally omitted to avoid creating unnecessary production test orders in Neon.

---

## 13. Remaining Limitations & Open Tasks

1. **ChatGPT MCP testing (`NOT TESTED` / `PENDING`):** ChatGPT custom MCP server connection, OAuth login, paging orders, and order creation have **not** been tested yet, and `chatgpt.png` is not present in `step-06-neon-production/`.
2. **Populated sales data & live `create_order` / pagination proof (`NOT TESTED` / `PENDING`):** Authenticated organization `9622f873-896a-4753-abd8-c40426175926` has `0` seeded rows in Neon (`npm.cmd run db:seed -- --org-id 9622f873-896a-4753-abd8-c40426175926` has not been run for this org), so multi-page `list_orders` cursor pagination and live `create_order` in Claude and ChatGPT remain unverified against populated production rows.
3. **Submission screenshot formatting (`PENDING`):** Current screenshots are named `claude-1.png`–`claude-6.png` (and `claude-5.png` shows the account email), whereas `README.md` expects `claude.png` and `chatgpt.png` with private details cropped out showing paging through orders and creating an order.
4. **Git & submission workflow (`PENDING`):** `step-06-neon-production/` changes are currently uncommitted (`??` in `git status`), tag `step-06-done` has not been created/pushed, and the bootcamp submission form has not been updated.

---

## 14. Final Completion Checklist

- [x] **PASS** — Production Neon branch `br-dry-king-bdzlyip9` created and migrations `0001`–`0006` applied
- [x] **PASS** — Least-privilege role `stockroom_app` configured (`LOGIN`, `NOBYPASSRLS`, no DDL/`DELETE`/`TRUNCATE`) and verified via `npm.cmd run db:role:verify`
- [x] **PASS** — `ENABLE` + `FORCE ROW LEVEL SECURITY` and `USING`/`WITH CHECK` policies applied across all 10 tables; live `npm.cmd run db:rls:verify` and automated RLS data matrix (with 3 planted bugs) passed
- [x] **PASS** — Cloudflare Hyperdrive `learn-mcp-step-06-db` (`b370cd4a50274c1ca957e31e50c7cb61`) bound as `HYPERDRIVE` with `caching.disabled = true`
- [x] **PASS** — Cloudflare D1 `learn-mcp-step-06-auth` (`AUTH_DB`) remote migrations applied (`0001`, `0002`)
- [x] **PASS** — Production secrets (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) configured; runtime fails closed without `HYPERDRIVE` and blocks `neondb_owner`
- [x] **PASS** — `npm.cmd run typecheck`, `npm.cmd test` (11 files, 63 tests), and `npx.cmd wrangler deploy --dry-run` all passed
- [x] **PASS** — Deployed to `https://learn-mcp-step-06.rohan-stockroom-mcp.workers.dev` (latest deployment `78e30d0d-2776-4861-bfbc-85579cc07f3f`)
- [x] **PASS** — Claude (`claude.ai`) OAuth connection and 6 read-only tools verified (`claude-1.png`–`claude-6.png`) against empty org state (`0` rows)
- [ ] **PENDING** — Seed organization data (or test-org data) and test live populated `list_orders` cursor pagination + `create_order` in **Claude** (`NOT TESTED`)
- [ ] **PENDING** — Connect and test custom MCP server in **ChatGPT** (`NOT TESTED`), capturing `chatgpt.png` and cropped `claude.png`
- [ ] **PENDING** — Review diffs, commit `step-06-neon-production/` (no `.dev.vars`), tag `step-06-done`, push in GitHub Desktop, and submit/update the bootcamp form
