# Tenancy Architecture Decision Record (`learn-mcp-step-07`)

This document records the multi-tenancy architecture for Stockroom's MCP server in `step-07-multi-tenancy/`, based on the [Neon multitenancy guide](https://neon.com/docs/guides/multitenancy), *The AI Agent Factory* Chapters 18–19 (`18.9`–`18.14`, `19.7`, `19.9`–`19.12`), and the [Step 07 README](./README.md).

---

## 1. Isolation Models Compared

Postgres and Neon support three primary multi-tenant data isolation models:

| Dimension | 1. Shared Schema + Row-Level Security (Pool) | 2. Schema per Tenant (Bridge) | 3. Dedicated Database / Neon Project per Tenant (Silo) |
| --- | --- | --- | --- |
| **Isolation boundary** | Logical isolation inside shared tables using `org_id` columns, composite PK/FK keys, least-privilege role (`stockroom_app` with `NOBYPASSRLS`), `ENABLE` + `FORCE ROW LEVEL SECURITY`, and per-transaction `set_config('app.tenant_id', $1, true)`. | Namespace isolation (`tenant_<id>.orders`, etc.) via `search_path` or schema-qualified SQL on a shared Postgres database. Still shares one instance, extensions, and role catalog. | Physical database/branch or separate Neon project isolation per customer, routed through a dedicated Cloudflare Hyperdrive config and connection pool. |
| **Cost** | Lowest marginal cost per tenant. Fits hundreds of small distributors on shared serverless compute and a single Hyperdrive config. | Medium overhead as tenant count rises due to growing `pg_catalog` metadata (`pg_class`, `pg_attribute`) and per-schema indexes/stats. | Highest marginal cost (`1` Neon database/branch + `1` Hyperdrive config per enterprise tenant), justified only for paid enterprise accounts. |
| **Migrations** | One migration run updates all shared-tier tenants atomically (`0001`–`0007`). Zero per-tenant schema drift inside the pool. | Every schema must be migrated individually (`N` tenants = `N` migration runs), creating partial-upgrade and drift risk without orchestration. | Each dedicated database must receive every migration (`scripts/migrate-all.ts`), so one scripted migration pass must cover both the shared DB and all enterprise DBs. |
| **Noisy neighbours** | Shared Neon compute, I/O, and Hyperdrive connection pool (`origin_connection_limit`). Heavy imports or hot analytics from one tenant can contend with other tenants unless mitigated by limits or tier promotion. | Shares the same Postgres compute, WAL, and pooler instance; heavy queries in one schema still affect every other schema on the database. | Dedicated Neon project/branch isolates compute, storage I/O, and Hyperdrive connection limits from shared-tier customers (project-level isolation avoids noisy compute entirely). |
| **Backups & restore** | Point-in-time recovery (PITR) applies to the entire shared database; restoring a single company requires logical extraction or selective merge from a PITR branch. | Same whole-database WAL/PITR; single-tenant restore still requires extracting/re-importing that schema without rolling back other schemas. | Cleanest single-tenant lifecycle: independent PITR restore, export, archival, and full offboarding (`DROP DATABASE` / project deletion) for one enterprise customer without touching others. |
| **Compliance** | Strong cryptographic/database boundary (`FORCE RLS` + `WITH CHECK`), but data resides physically beside other tenants' rows, which strict enterprise contracts or data-residency rules may disallow. | Logical schema separation only; shares database files, backups, and region residency. | Meets enterprise contractual isolation, dedicated backup/deletion SLAs, and (with a separate Neon project) region/residency requirements. |

---

## 2. Recorded Architecture Decision

We adopt a **hybrid two-tier model** routed behind one server-side tenant layer (`tenant` module + tenant router):

1. **Shared Schema with Forced Row-Level Security — Standard ("Shared") Tier:**
   - Default for normal customers (small distributors and retailers).
   - Routed through the shared Hyperdrive binding (`HYPERDRIVE`, query caching disabled) to the shared Step 07 Neon branch (`step-07`) as least-privilege role `stockroom_app`.
   - Every business/staging row carries `org_id`, composite foreign keys keep cross-table references single-tenant, and `forTenant` sets `set_config('app.tenant_id', $1, true)` inside every transaction.

2. **Dedicated Neon Database — Enterprise Tier:**
   - Provisioned for enterprise customers that require database-level isolation, separate backup/offboarding lifecycles, noisy-neighbour separation, or compliance guarantees.
   - Each enterprise tenant gets its own Neon database (or branch/project) using the exact same normalized schema (`0001`–`0007`), `stockroom_app` role, and forced RLS policies (defense in depth), reached through its own dedicated Hyperdrive binding (query caching disabled).
   - Registered in a D1/control-plane `tenants` lookup mapping `org_id` → `{ tier: "shared" | "enterprise", databaseBindingName }` so **MCP tools never know or branch on which tier a tenant uses**.
   - **Schema consistency rule:** All numbered SQL migrations (`db/migrations/*.sql`) must be executed across the shared database and every dedicated enterprise database via one multi-tenant migration script.

### Planned Better Auth D1 Membership, Invitation & Email Constraints
- Better Auth's `AUTH_DB` (Cloudflare D1) remains the single identity and organization control plane (`user`, `session`, `account`, `organization`, `member`, `invitation`, `tenants`, `oauth*`).
- **No outbound email limitation (`invite_member` & `/invitations`):** This server sends **no outbound email**. When an admin calls `invite_member`, the invitation record is persisted in Better Auth's `invitation` table (`emailSent: false`) and the tool returns the `invitationId` and `/invitations?invitationId=...` path to share out-of-band.
- **Verified matching email enforcement (`requireEmailVerificationOnInvitation: true`):** Better Auth's organization plugin rejects `POST /api/auth/organization/accept-invitation` unless the caller is **signed in**, `session.user.email` matches `invitation.email` (case-insensitively), **and** `session.user.emailVerified === true`. Note that because email/password sign-up without an outbound verification mailer leaves `emailVerified = false` by default, invitation acceptance in testing/production requires an account whose email was verified (e.g., via an OIDC/SSO provider in a future step or administrative D1 `emailVerified = 1` for test accounts).

---

## 3. Tenant Context Flow Across Server Surfaces (Baseline + Step 07+ Plan)

> **Scope note:** This document covers the implemented Step 07 tenant context module (`src/tenant.ts`), D1 `tenants` registry (`migrations/0003_tenants_registry.sql`), centralized shared/dedicated database router (`src/db/tenant-router.ts`), Neon `public.company_settings` (`db/migrations/0007_company_settings.sql`), Workers KV settings cache (`COMPANY_SETTINGS`), company & member management tools (`list_my_companies`, `get_company_settings`, `update_company_settings`, `invite_member`, `remove_member`), `/invitations` acceptance page, and multi-database migration runner (`scripts/migrate-tenants.ts`). The dedicated `test/tenancy/` cross-tenant suite and live deployment checks are the next step.

### Core Rule: Single Trusted Origin of Tenant Identity
- **Resolved once per request:** `authenticateMcpRequest` ([src/mcp-auth.ts](./src/mcp-auth.ts)) validates the Better Auth OAuth 2.1 JWT (`sub`, `org_id`, `resource`), then re-queries live D1 `"member"` + `"organization"` tables ([src/org-db.ts](./src/org-db.ts)) on **every** `/mcp` call so member removals and role demotions take effect immediately even before token expiry.
- **No `switch_company` tool / no tenant parameters:** The active company comes strictly from the verified token chosen during OAuth sign-in / `/select-organization` / `/consent`. No tool, resource, or prompt may accept `org_id` or `user_id` as input.
- **Planned Step 07 extension:** Extend `VerifiedMcpAuth` into a unified `TenantContext` (`{ orgId, userId, role, tier }`) resolved once in a dedicated `tenant` module and attached to `AsyncLocalStorage` (`requestStorage` in [src/index.ts](./src/index.ts)).

### Flow by Surface

| Surface | Current Baseline (Copied from Step 06) | Planned Step 07+ Multi-Tenant Enforcement |
| --- | --- | --- |
| **MCP Tools** (`src/index.ts`) | 12 tools (`describe_schema`, `answer_business_question`, `compare_designs`, `list_company_members`, `list_orders`, `get_sales_summary`, `create_order`, `get_company_settings`, `update_company_settings`, `list_my_companies`, `invite_member`, `remove_member`). Every tool runs inside `withTenantTool(getTenantContext, ...)` and exposes zero `org_id`/`user_id` inputs; admin-only tools return `403 FORBIDDEN` to non-admins. | Remaining planned `test/tenancy/` cross-tenant negative suite covering both shared and dedicated tiers end-to-end across all tools, URIs, and KV keys. |
| **MCP Resources** (`src/index.ts`) | `stockroom://company/settings` and `stockroom://company/{orgId}/notes/{noteId}` registered via `withTenantResource`; verifies `orgId === tenant.orgId` and reads KV under `tenantKey(tenant, "notes", noteId)`, returning identical `Note not found for this company.` errors on mismatch or absence. | Verified in `test/tenancy/cross-tenant.spec.ts` (live deployment integration check pending). |
| **MCP Prompts** (`src/index.ts`) | `tenant_sales_brief` registered via `withTenantPrompt`, accepting only optional `topic` (`orders` \| `settings` \| `summary`) and interpolating strictly verified `tenant.companyName`, `tenant.orgId`, and `tenant.role`. | Verified in `test/tenancy/cross-tenant.spec.ts` (live deployment integration check pending). |
| **Cloudflare Workers KV** | Bound as `COMPANY_SETTINGS` in `wrangler.jsonc` and `vitest.config.mts`. `get_company_settings` reads/writes `tenantKey(ctx, "settings")` (`org:<orgId>:settings`) with cross-tenant `organizationId` assertion; `update_company_settings` immediately deletes that key after Neon update. | Provision live Cloudflare KV namespace ID (`npx.cmd wrangler kv namespace create COMPANY_SETTINGS`) and place its ID in `wrangler.jsonc` before deployment. |
| **Logs & Errors** (`src/index.ts`, `src/db/neon.ts`) | Operational `console.error("[mcp-sales] ...")` logs sanitized messages; `getSafeDbErrorMessage()` strips `DATABASE_URL`/`HYPERDRIVE`/`neondb_owner` details; `create_order` returns identical `NOT_FOUND` errors for missing vs. cross-tenant entities. | Structured logs include correlation metadata (`orgId`, `userId`, `requestId`, `tier`) for observability while **never** logging business rows, PII/emails, secrets, session cookies, connection strings, or tokens. Cross-tenant ID probes continue returning uniform `NOT_FOUND` responses across both shared and dedicated tiers. |
| **Future Background Jobs** (Steps 11–15: DO, Queues, Workflows, Tasks, Events) | Not present yet. | **Durable Objects (Step 11):** instance IDs/names constructed solely via `tenantObjectName(ctx)` (`org:<orgId>:user:<userId>` or `org:<orgId>`). **Queues / Workflows / Tasks / Events (Steps 12–15):** every payload carries a signed/trusted `TenantEnvelope` (`{ orgId, userId, requestId }`), and every consumer/step **re-checks live D1 membership and current role** right before any consequential write or side effect so mid-flight removals/demotions still block execution. |

---

## 4. Cross-Tenant Isolation & Regression Verification (`test/tenancy/`)

- **Dedicated cross-tenant suite:** [test/tenancy/cross-tenant.spec.ts](./test/tenancy/cross-tenant.spec.ts) (runs with `npm.cmd test`, **4 test suites covering all 10 attack scenarios**).
- **Companies & tiers tested:**
  - **Company A (`shared`):** `HYPERDRIVE`, sharing `RlsPostgresEngine("shared")` with a decoy shared tenant `Company C`.
  - **Company B (`enterprise`):** `ENTERPRISE_B_HYPERDRIVE`, registered in D1 `"tenants"` (`tier = "enterprise"`), stored in an isolated `RlsPostgresEngine("enterprise")`.
- **Execution environment note:** Tests run inside Cloudflare Workers runtime (`@cloudflare/vitest-pool-workers` + Miniflare) against **real Miniflare D1**, **real Miniflare KV (`COMPANY_SETTINGS`)**, and **real Better Auth OAuth JWT + PKCE crypto**, paired with stateful PostgreSQL RLS simulators (`RlsPostgresEngine`) enforcing `set_config('app.tenant_id', $1, true)`, `USING`, `WITH CHECK`, and fail-closed `NULL` state. Live Neon SQL execution (`npm.cmd run db:rls:verify`) stays **PENDING** until the Step 07 Neon branch is provisioned.

| # | Attack Scenario | Result | Verification Summary |
| --- | --- | --- | --- |
| 1 | Guessing another company's order / customer / product IDs | **PASS** | `create_order` and `list_orders` targeting Company B or decoy Company C return identical `NOT_FOUND` / `0` orders; Company A never hits `enterpriseDb`. |
| 2 | Accessing another company's notes | **PASS** | `resources/read` for `stockroom://company/<orgA>/notes/secret-b` and `<orgB>/notes/secret-b` return identical `Note not found for this company.` errors. |
| 3 | Accessing another company's resource URIs | **PASS** | Cross-tenant note URIs fail identically to missing URIs; `stockroom://company/settings` exposes only Company A settings (`USD`, never `PKR`). |
| 4 | Accessing another company's KV keys | **PASS** | `tenantKey` rejects traversal/empty segments; updating Company A settings cannot alter or read Company B's `org:<orgB>:settings` KV key. |
| 5 | **Planted bug:** tool query loses its `WHERE` clause | **PASS** | Unfiltered `SELECT org_id, order_id FROM public.orders`, `public.company_settings`, and `staging.flat_sales` inside `forTenant` still return only Company A rows via RLS `USING`; cross-org `INSERT` throws RLS violation (`WITH CHECK`); unfiltered query outside `forTenant` fails closed (`[]`). Confirmed `0006` & `0007` SQL migrations force RLS across all 11 tables. |
| 6 | Switching to a company user does not belong to | **PASS** | `POST /api/auth/organization/set-active` with `organizationId = orgB` fails; `list_my_companies` confirms reconnect requirement without switch inputs. |
| 7 | Access after member removal | **PASS** | Removing an active member via `remove_member` causes their very next `tools/call`, `resources/read`, and `prompts/get` request to fail immediately with `HTTP 403`. |
| 8 | Demoted admin calling admin-only operations | **PASS** | Demoting an admin to `member` in D1 causes `update_company_settings`, `invite_member`, `remove_member`, and `list_company_members` to return `403 FORBIDDEN` on the same unexpired JWT. |
| 9 | Passing another company's ID through tool arguments | **PASS** | No tool declares `orgId`/`org_id`/`organizationId`/`userId`; injected `org_id`/`orgId` payloads are ignored across all tools. |
| 10 | Cross-tenant sweep across all tools, resources, and prompts | **PASS** | All 12 MCP tools, 2 resources, and `tenant_sales_brief` prompt isolate strictly to Company A or fail safely. |

**Latest verified local check suite (`step-07-multi-tenancy/`):**
- `npm.cmd run typecheck` (`wrangler types && tsc`): **PASS** (exit `0`)
- `npm.cmd test` (`vitest run`): **PASS** (**14 test files passed, 77 tests passed**)
- `npx.cmd wrangler deploy --dry-run`: **PASS** (`Total Upload: 4850.93 KiB / gzip: 885.05 KiB`)

---

## 5. Manual Resource Provisioning & Migration Commands (Cloudflare & Neon)

Keep secrets, passwords, and connection URIs out of committed files (`.dev.vars` and `hyperdrive.json` are git-ignored).

### A. Neon Shared & Dedicated Enterprise Databases
1. Create shared Step 07 branch `step-07` from your `step-06` branch (`br-dry-king-bdzlyip9`) in Neon Console (plus `step-07-dev` if maintaining a local dev branch).
2. Create a dedicated Neon branch/database (or separate Neon project) for your enterprise tenant, with the same `stockroom_app` least-privilege role (`LOGIN`, `NOBYPASSRLS`).
3. Put owner URIs in local git-ignored `.dev.vars` (or transient terminal env):
   - `DATABASE_URL` = shared `step-07` owner URI
   - `<ENTERPRISE_BINDING_NAME>_DATABASE_URL` (for example `ENTERPRISE_ACME_HYPERDRIVE_DATABASE_URL`) = enterprise owner URI
4. Run numbered migrations `0001`–`0007` across **all** tenant databases in one pass:
   ```cmd
   npm.cmd run db:migrate:all -- --dry-run
   npm.cmd run db:migrate:all
   ```

### B. Cloudflare D1 (`AUTH_DB`) & Hyperdrive Bindings
1. **Create Step 07 D1 database & apply auth migrations (`0001`–`0003`):**
   ```cmd
   npx.cmd wrangler d1 create learn-mcp-step-07-auth
   npx.cmd wrangler d1 migrations apply learn-mcp-step-07-auth --remote
   ```
   Replace `"00000000-0000-0000-0000-000000000000"` in `wrangler.jsonc` with the returned D1 UUID.
2. **Create Shared Hyperdrive config (`learn-mcp-step-07-db`, caching disabled):**
   - Option 1 (git-ignored `hyperdrive.json`, using `cf` once migrated): replace `YOUR-STEP-07-NEON-DIRECT-HOST.aws.neon.tech` and `PASTE-PASSWORD-HERE` in `hyperdrive.json`, run `npx cf hyperdrive create --body "$(cat hyperdrive.json)"` (PowerShell: `--body (Get-Content hyperdrive.json -Raw)`), then remove credentials from `hyperdrive.json`.
   - Option 2 (`wrangler` CLI):
     ```cmd
     npx.cmd wrangler hyperdrive create learn-mcp-step-07-db --connection-string="<SHARED_STOCKROOM_APP_DIRECT_URI>" --caching-disabled=true
     ```
   - Add `{ "binding": "HYPERDRIVE", "id": "<SHARED_HYPERDRIVE_ID>" }` to `wrangler.jsonc`.
3. **Create Dedicated Enterprise Hyperdrive config (caching disabled):**
   ```cmd
   npx.cmd wrangler hyperdrive create learn-mcp-step-07-enterprise-db --connection-string="<ENTERPRISE_STOCKROOM_APP_DIRECT_URI>" --caching-disabled=true
   ```
   - Add `{ "binding": "<ENTERPRISE_BINDING_NAME>", "id": "<ENTERPRISE_HYPERDRIVE_ID>" }` (for example `ENTERPRISE_ACME_HYPERDRIVE`) to `wrangler.jsonc`.
   - Register the enterprise organization row in remote D1 `"tenants"` (`tier = 'enterprise'`, `database_binding_name = '<ENTERPRISE_BINDING_NAME>'`).
4. **Upload Worker secrets in your own terminal before deploying:**
   ```cmd
   npx.cmd wrangler secret put BETTER_AUTH_SECRET
   npx.cmd wrangler secret put BETTER_AUTH_URL
   ```
5. **Create Workers KV namespace (`COMPANY_SETTINGS`):**
   ```cmd
   npx.cmd wrangler kv namespace create COMPANY_SETTINGS
   ```
   Replace `"00000000000000000000000000000000"` in `wrangler.jsonc` under `kv_namespaces` with the returned namespace ID.

---

## 6. Optional Per-Company SSO Evaluation (`@better-auth/sso`)

- **Evaluation status:** **NOT IMPLEMENTED** (architecture & requirements verified; deferred cleanly without unconfigured dependencies).
- **Compatibility with existing architecture:** Better Auth's open-source `@better-auth/sso` plugin fits `AUTH_DB` (D1) + `organization` directly: each enterprise organization links its OIDC provider (`ssoProvider` row with `organizationId`) so employees signing in via their company's IdP automatically land as `member` in that `organizationId` with a verified email (`emailVerified = true`), which also unlocks invitation acceptance cleanly.
- **Why deferred here:** `@better-auth/sso` is not installed in `package.json`, no D1 `ssoProvider` migration exists in `migrations/`, and no external enterprise OIDC identity provider (issuer, client ID/secret, JWKS, redirect callbacks) is provisioned to verify it end-to-end.
- **Required work to enable later:**
  1. Install `@better-auth/sso` (`1.7.29` matching `better-auth`) and add the `ssoProvider` D1 migration (`0004_sso_provider.sql`).
  2. Configure `sso({ organizationProvisioning: { disabled: false, defaultRole: "member" } })` in `src/auth.ts` and expose an OIDC login button/flow on `/sign-in` (filtering `oauth_query` via `buildSignedOAuthQuery`).
  3. Ensure multi-company users signing in via OIDC still pass through `/select-organization` when `memberships.length > 1` so tokens remain strictly bound to the user's chosen `org_id`.
