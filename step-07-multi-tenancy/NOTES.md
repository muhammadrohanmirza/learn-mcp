https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev/mcp

# Step 07 Notes — Multi-Tenant MCP Servers and Databases

## 1. Deployment & Infrastructure Overview

- **Live MCP Endpoint:** `https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev/mcp`
- **Cloudflare Worker (`wrangler.jsonc`):**
  - Worker Name: `learn-mcp-step-07` (`main: "src/index.ts"`, `compatibility_date: "2026-08-22"`, `compatibility_flags: ["global_fetch_strictly_public"]`, `observability.enabled: true`)
  - D1 Auth & Tenant Registry (`AUTH_DB`): `learn-mcp-step-07-auth` (`database_id`: `5fda9237-e204-4dca-8d80-49d56452a105`, `migrations_dir`: `migrations`)
  - Workers KV Settings Cache (`COMPANY_SETTINGS`): namespace `id` `b88dcfc84b2e484d972f45d48b19c203` (`remote: true`), storing tenant-scoped keys `org:<orgId>:settings` (`60s` TTL)
  - Shared Hyperdrive (`HYPERDRIVE`): `id` `55e6910a62dd45ffb752c97cb7995ef8` (routes `shared`-tier tenants to Neon with query caching disabled)
  - Dedicated Enterprise Hyperdrive (`ENTERPRISE_RETAILER_HYPERDRIVE`): `id` `42e14fde6a914b92bd7e210ba29257da` (routes `enterprise`-tier tenants to their isolated Neon database; fails closed with zero fallback to shared `HYPERDRIVE` or `DATABASE_URL`)
- **Secrets (values never committed):** `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- **Authentication & Multi-Tenancy Control Plane (`src/auth.ts`, `src/mcp-auth.ts`, `src/tenant.ts`, `src/org-db.ts`):**
  - Better Auth + D1 (`migrations/0001_better_auth.sql`, `0002_better_auth_v17_sync.sql`, `0003_tenants_registry.sql`) with OAuth 2.1 Authorization Code + PKCE, CIMD + DCR support, and the `organization` plugin (`requireEmailVerificationOnInvitation: true`, no outbound email).
  - `authenticateMcpRequest` + `resolveTenantContext` resolve `{ orgId, userId, role, tier }` strictly from the verified OAuth JWT and live D1 `"member"` + `"tenants"` tables on **every** `/mcp` call, denying removed members (`HTTP 403`) and demoted admins (`403 FORBIDDEN`) immediately.
  - Shared tenant helpers in `src/tenant.ts`: `tenantKey(ctx, ...parts)`, `tenantObjectName(ctx)`, `TenantEnvelope`, and `withTenantTool` / `withTenantResource` / `withTenantPrompt`.
  - Optional per-company SSO (`@better-auth/sso`) is **DEFERRED** and documented in [TENANCY.md](./TENANCY.md#6-optional-per-company-sso-evaluation-better-authsso).
- **Neon Databases, Migrations (`0001`–`0007`), Routing & RLS:**
  - Numbered SQL migrations cover staging normalization tables (`0001`–`0003`), normalized 3NF tables (`0004`), least-privilege connector role `stockroom_app` (`0005`: `LOGIN`, `NOBYPASSRLS`, no `DELETE`/`TRUNCATE`/DDL), forced RLS across all 10 sales/staging tables (`0006`), and `public.company_settings` (`0007`).
  - `src/db/tenant-router.ts` (`forTenant`) hides tier details from tools, opens a PostgreSQL transaction per call, and runs `SELECT set_config('app.tenant_id', $1, true)` so forced RLS `USING` and `WITH CHECK` policies enforce row isolation on both shared and dedicated Neon databases.
  - Multi-database migration script `npm.cmd run db:migrate:all` (`scripts/migrate-tenants.ts`) applies numbered SQL migrations across the shared database and configured enterprise targets.

---

## 2. Verified Test & Check Results

| Check / Test Area | Status | Verified Details & Scope |
| --- | --- | --- |
| **TypeScript Check** | **PASS** | `tsc --noEmit` / `npm.cmd run typecheck` passed cleanly (`0` errors). |
| **Full Automated Test Suite** | **PASS** | `vitest run` passed **14 test files / 77 tests** inside Cloudflare Workers Miniflare (real D1, KV, Better Auth OAuth JWT/PKCE) backed by stateful `RlsPostgresEngine` simulators. |
| **Cross-Tenant Security Suite** (`test/tenancy/cross-tenant.spec.ts`) | **PASS** (Miniflare + `RlsPostgresEngine`) | **1 test file / 4 test suites passed**, covering all 10 attack scenarios across shared Company A vs. dedicated enterprise Company B (all 12 tools, 2 resources, `tenant_sales_brief` prompt, KV keys, D1 revocation/demotion, and planted missing-`WHERE` SQL bug). |
| **Live Neon RLS Verification** (`npm.cmd run db:rls:verify`) | **PASS** (Live Neon) | Verified against live Neon branch `br-polished-hall-bdvtjjyg` (`project_id`: `shy-bread-30973622`): confirmed `ENABLE + FORCE ROW LEVEL SECURITY` on **11 tables**, `pg_policies` `USING` + `WITH CHECK` clauses for `stockroom_app` on all **11 tables**, and `PASSED: Live stockroom_app SQL RLS matrix verified against Neon.` |
| **Live Claude — Two-Company Settings Isolation** | **PASS** (Live Worker + Claude) | Tested against deployed `learn-mcp-step-07`: updated `salesThreshold` on Company B (`9131ac0f-f254-4143-ad16-36bead33a78b`) from `10000` to `12345` (confirmed KV invalidation and subsequent cache hit), then reconnected as Company A (`8ddb7c67-0be5-4b3b-96cd-f8b42ee1d33a`) and verified `salesThreshold` stayed `10000`. |
| **Post-Test Cleanup (Company B)** | **PASS** | Reconnected as Company B (`9131ac0f-f254-4143-ad16-36bead33a78b`) and restored `sales_threshold` to `10000` (with `currency = USD` and `fiscal_year_start = 1` unchanged), verified by re-read. |

---

## 3. Explicitly Pending / Not Yet Verified Live

The following checks have **NOT** passed live end-to-end yet (never claim these passed until observed live):

- **Live cross-company order & sales isolation (populated data):** Both Company A and Company B returned `0` orders / `0.00` sales during read-only live checks (`claude-2.png`, `claude-4.png`). Cross-company ID lookups with seeded order data have not yet been executed against the live deployed Worker.
- **Live member-level RBAC verification (`member` vs. `admin`):** Both live Claude sessions tested `admin` accounts; live denial (`403 Forbidden`) of `update_company_settings`, `invite_member`, `remove_member`, and `list_company_members` as a non-admin `"member"`, plus invitation acceptance (`/invitations`) and post-removal immediate denial, remain **NOT LIVE TESTED**.
- **Live enterprise Neon routing verification (`HYPERDRIVE` vs. `ENTERPRISE_RETAILER_HYPERDRIVE`):** Confirmed `wrangler.jsonc` binds both Hyperdrive IDs, but live SQL row verification across separated shared vs. enterprise Neon branches after live writes has not been documented yet.
- **ChatGPT custom MCP testing:** Not yet connected or verified in ChatGPT (**PENDING**).

---

## 4. Existing Screenshot Inventory (Observed in `step-07-multi-tenancy/`)

No files were renamed, modified, or deleted. Current screenshot files in this folder:

- `claude-1.png`: Claude MCP tool call showing `list_my_companies` (Company A `8ddb7c67-0be5-4b3b-96cd-f8b42ee1d33a`, role `admin`, tier `shared`, reconnect policy) and `describe_schema` (`5` 3NF production tables in `public`, `5` staging tables).
- `claude-2.png`: Initial read-only Claude verification on Company A (`list_my_companies`, `list_company_members`, `list_orders`, `get_sales_summary` across `month`/`customer` returning `0` records, and `product` failing twice with a connection error; isolation correctly marked inconclusive).
- `claude-3.png`: Windows CMD output of `npm.cmd run db:rls:verify` against live Neon branch `br-polished-hall-bdvtjjyg`, confirming `ENABLE + FORCE RLS` across `11` tables, `pg_policies` `USING + WITH CHECK` for `stockroom_app` across `11` tables, and `PASSED: Live stockroom_app SQL RLS matrix verified against Neon.` *(Privacy note: visible terminal setup lines should be cropped before committing screenshots.)*
- `claude-4.png`: Follow-up read-only verification in Claude on Company A (`list_my_companies`, `describe_schema`, `list_orders`, `get_sales_summary` across `month`/`customer`/`product` all returning without error; `0` rows seeded so cross-tenant isolation noted as inconclusive).
- `claude-5.png`: Claude session switched to Company B (`9131ac0f-f254-4143-ad16-36bead33a78b`, `admin`), calling `list_my_companies` and `get_company_settings` (`USD`, `fiscal_year_start = 1`, `sales_threshold = 10000`, tenant-scoped KV key).
- `claude-6.png`: Company B (`9131ac0f-f254-4143-ad16-36bead33a78b`) admin calling `update_company_settings` (`sales_threshold`: `10000` -> `12345`, `USD` and `1` unchanged) and verifying via `get_company_settings` (`12345`, KV cache miss immediately after invalidation).
- `claude-7.png`: Company B calling `get_company_settings` again, verifying `sales_threshold = 12345` served from KV cache hit.
- `claude-8.png`: Reconnected to Company A (`8ddb7c67-0be5-4b3b-96cd-f8b42ee1d33a`), calling `list_my_companies` and `get_company_settings` and confirming `sales_threshold` remained `10000` (KV cache miss / DB read), proving two-company settings isolation.
- `claude-9.png`: Cleanup in Company B (`9131ac0f-f254-4143-ad16-36bead33a78b`), restoring `sales_threshold` from `12345` back to `10000` and confirming by re-reading settings.

---

## 5. Remaining Submission Checklist

- [ ] **ChatGPT verification & `chatgpt.png`:** Connect `https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev/mcp` as a custom MCP server in ChatGPT, run the multi-company isolation checks, and save `chatgpt.png` in `step-07-multi-tenancy/`.
- [ ] **Required final screenshots (`claude.png` and `chatgpt.png`):** Ensure cropped, secret-free `claude.png` and `chatgpt.png` are saved directly in `step-07-multi-tenancy/` showing two companies seeing only their own data and cross-company access/RBAC refusal (and crop any private credentials/emails out of any screenshots kept for commit).
- [ ] **Complete remaining live isolation & RBAC checks:** Seed distinct orders/customers/products for two companies, verify cross-company order/lookup refusal live, verify `"member"` `403` refusal on admin tools (`update_company_settings`, `invite_member`, `remove_member`, `list_company_members`), and confirm separate shared vs. enterprise Neon DB query routing (`wrangler tail` + remote D1 `tenants` + Neon row checks).
- [ ] **Review [TENANCY.md](./TENANCY.md):** Confirm all documented architecture notes, test coverage summaries, and operational limitations match the final submitted state (plus complete the 15 README `Practice:` answers).
- [ ] **Git hygiene, commit & `step-07-done` tag:** Verify `.dev.vars`, `.neon`, `hyperdrive.json`, `node_modules/`, `.wrangler/`, and parent `../.agents/` are excluded, commit `step-07-multi-tenancy/`, and create tag `step-07-done`.
- [ ] **Push to GitHub fork:** Push commits and the `step-07-done` tag to your fork (never open a PR to the upstream bootcamp repo).
- [ ] **Update submission form:** Submit/update your fork URL, Step 07 completion, and live server URL `https://learn-mcp-step-07.rohan-stockroom-mcp.workers.dev/mcp`.

---

## 6. Reflection

- **What I learned:** Multi-tenancy cannot rely on a single layer: OAuth tokens must bind the user to one chosen company at connect time (`org_id`), D1 membership and role checks must re-run on every `/mcp` call so removals and demotions apply immediately, KV cache keys and resource URIs must carry strict `org:<orgId>:` namespaces, and a single `forTenant` router cleanly lets `shared` (pooled + RLS) and `enterprise` (dedicated Neon + Hyperdrive) companies share identical tool handlers. In Postgres, enabling and *forcing* Row-Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY` with `USING` and `WITH CHECK` on `nullif(current_setting('app.tenant_id', true), '')`) under a least-privilege role (`stockroom_app` with `NOBYPASSRLS`) stops data leaks even when a query omits its `WHERE` clause or runs on a pooled connection.
- **What was hard and how I got past it:** Separating real database enforcement from local test simulation took discipline—local Vitest Miniflare tests proved D1 auth/membership, KV isolation, and `RlsPostgresEngine` behavior across all 10 attack scenarios, while live Neon verification (`db:rls:verify`) and two-company Claude reconnect testing were needed to confirm real PostgreSQL RLS catalog enforcement across all 11 tables and real KV/settings isolation across reconnected company sessions without leaving test mutations behind.
- **What I will learn next on my own:** Next I will complete live ChatGPT custom MCP testing, verify live RBAC and populated order isolation across shared and enterprise Neon branches, and reuse `tenantKey`, `tenantObjectName`, and `TenantEnvelope` cleanly as I add embeddings (`step-08`), Durable Objects (`step-11`), and Queues/Workflows (`step-12`–`15`).
