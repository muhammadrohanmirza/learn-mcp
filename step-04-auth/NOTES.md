# Step 04: Auth — Stockroom AI Remote MCP Server (`learn-mcp-step-04`)

- **Live MCP Endpoint:** `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/mcp`
- **Cloudflare Worker URL:** `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev`
- **Worker Name:** `learn-mcp-step-04`
- **Deployment Version ID:** `548d3f28-9f1c-4e00-965d-efa9def66676`

---

## Project Overview

Step 04 adds OAuth 2.1 authentication, multi-tenant company authorization, and per-user/per-company data isolation to Stockroom AI's remote sales notes MCP server on Cloudflare Workers.

Using **Better Auth (`1.7.29`)** with **Cloudflare D1** as the authentication database and **Cloudflare Workers KV** for sales notes storage, every `/mcp` request is authenticated via signed JWT access tokens (`requireMcpAuth`), checked against live D1 company membership and role records, and isolated per organization and user. Both modern **Client ID Metadata Documents (CIMD)** and **Dynamic Client Registration (DCR)** fallback are enabled for compatibility with Claude and ChatGPT remote MCP clients.

---

## Implemented Features

Verified in the `step-04-auth/src/` implementation:

- **Better Auth Authentication (`src/auth.ts`, `src/auth-pages.ts`):** Email/password sign-up and sign-in endpoints backed by Cloudflare D1 via Kysely + `kysely-d1`, plus hardened server-rendered HTML UI pages at `/sign-in`, `/select-organization`, and `/consent` with HTML escaping, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, and `Content-Security-Policy` headers.
- **OAuth 2.1 Authorization & Discovery (`src/index.ts`, `src/auth.ts`):** Authorization Code flow with `S256` PKCE, consent approval/denial handling, refresh token support, RFC 9728 Protected Resource Metadata (`/.well-known/oauth-protected-resource` and `/.well-known/oauth-protected-resource/mcp`), RFC 8414 Authorization Server Metadata (`/.well-known/oauth-authorization-server`), OpenID configuration (`/.well-known/openid-configuration`), and public JWKS endpoint (`/api/auth/jwks`).
- **D1 User, Session & OAuth Storage (`migrations/`):** Stores Better Auth users, sessions, accounts, verifications, JWKS keys, OAuth clients/tokens/consents, organizations, members, and invitations in Cloudflare D1 (`AUTH_DB`).
- **Multi-Tenant Company Support (`src/org-db.ts`, `src/auth.ts`):** Uses Better Auth's `organization()` plugin with support for users belonging to multiple companies and an interactive `/select-organization` chooser during `postLogin` when a user has multiple memberships (single-company users bind automatically).
- **Admin and Member Roles (`src/org-db.ts`, `src/index.ts`):** Supports `admin` and `member` company roles (`creatorRole: "admin"`), normalized through `normalizeCompanyRole()`.
- **Automatic Personal Company Creation (`src/auth.ts`, `src/org-db.ts`):** `databaseHooks.user.create.after` and `postLogin.shouldRedirect` call `createPersonalCompanyForUser()` to provision a personal company for new users (`"<Display Name>'s Company"`), assign them the `admin` role, and backfill `activeOrganizationId` on their initial session.
- **Workers KV Notes Storage (`src/index.ts`):** CRUD tools and the `note://{id}` resource template persist notes and metadata in Cloudflare Workers KV (`NOTES`).
- **User & Organization Note Isolation (`src/index.ts`):** Every KV read, list, write, and delete uses `userNotesPrefix(auth)` / `userNoteKey(auth, noteId)` keyed strictly as `org:<orgId>:user:<userId>:note:<noteId>`, derived from verified JWT + D1 context via `AsyncLocalStorage<RequestContext>` (never from tool inputs).
- **Admin-Only Company Member Listing (`src/index.ts`, `src/org-db.ts`):** `list_company_members` checks `auth.role !== "admin"` and returns a structured `403 FORBIDDEN` error to callers with the `member` role.
- **Protected `/mcp` Endpoint (`src/mcp-auth.ts`):** Rejects unauthenticated or invalid requests with HTTP `401` and RFC 9728 `WWW-Authenticate` challenge headers, and enforces `403` when `org_id` is missing or D1 membership is inactive.
- **JWT Verification & Live D1 Re-Check (`src/mcp-auth.ts`, `src/auth.ts`):** `customAccessTokenClaims` verifies D1 membership before minting tokens and embeds `org_id` (alongside `sub`, `iss`, `aud` bound to `${baseURL}/mcp`, `exp`, `iat`, `sid`, `scope`, `azp`). `authenticateMcpRequest()` uses `@better-auth/mcp`'s `requireMcpAuth()` (in-process JWKS verification) and immediately re-queries `getUserMembership(env.AUTH_DB, userId, orgId)` on every `/mcp` call so membership removals and role demotions take effect on the next request.
- **CIMD & OAuth Client Compatibility (`src/cimd-fetch.ts`, `src/auth.ts`):** Configures `@better-auth/cimd` with `metadataProfile: "mcp-2026-07-28"` and a Workers-safe SSRF-hardened `fetchClientMetadataResource` (HTTPS-only, credential-free URLs, disallowed localhost/private/RFC 6890 IPv4 and IPv6 literals, GET/HEAD only, `redirect: "manual"`, 5s timeout, paired with `global_fetch_strictly_public`), alongside DCR fallback (`allowDynamicClientRegistration: true`, `allowUnauthenticatedClientRegistration: true`). Public CORS (`Access-Control-Allow-Origin: *`) is restricted to `/.well-known/*`, `/mcp`, `/api/auth/jwks`, and public OAuth token/registration/revocation/introspection/userinfo endpoints, excluding cookie-authenticated browser endpoints (`/sign-in`, `/oauth2/consent`, `/oauth2/continue`, `/oauth2/authorize`).

---

## Available MCP Tools (and Primitives)

| Tool | Annotations / Access | Purpose & Behavior |
| :--- | :--- | :--- |
| `list_notes` | `readOnlyHint: true` (authenticated user) | Lists the caller's sales account notes under `org:<orgId>:user:<userId>:note:` from Workers KV with pagination (`limit` 1–100, `cursor`) and optional `prefix` title filtering (max 200 chars). |
| `get_note` | `readOnlyHint: true` (authenticated user) | Retrieves full content and metadata of a specific note belonging to the caller by `id` (`noteIdSchema`: 1–128 chars, rejecting `:` and control characters). Returns `NOT_FOUND` if missing or owned by another user/org. |
| `create_note` | Write (authenticated user) | Generates a UUID, validates `title` (1–200 chars) and `content` (1–5000 chars), and stores the note + metadata under `org:<orgId>:user:<userId>:note:<id>` in Workers KV. |
| `delete_note` | `destructiveHint: true` (authenticated user) | Permanently deletes a caller-owned note by `id` from Workers KV after verifying it exists under the caller's scoped key. |
| `list_company_members` | `readOnlyHint: true` (**`admin` role only**) | Lists members (name, email, normalized role, join timestamp) belonging to the caller's active Stockroom company from D1 (`limit` 1–100). Returns a structured `403 FORBIDDEN` error if the caller's live D1 role is `member`. |

In addition to the 5 tools, the server exposes:
- **Resource template:** `note://{id}` (`list` and `read` scoped to `org:<orgId>:user:<userId>:note:`).
- **Prompt:** `summarize_notes` (accepts optional `tag` up to 100 chars).

---

## Technical Implementation

### Stack & Key Dependencies (`step-04-auth/package.json`)

- **Runtime & Transport:** Cloudflare Workers (`wrangler@^4.168.0`, `compatibility_date: "2026-08-22"`, `compatibility_flags: ["global_fetch_strictly_public"]`), stateless `createMcpHandler` (`agents@^0.34.1`), `@modelcontextprotocol/sdk@^1.32.2`, `@modelcontextprotocol/server@^2.4.0`.
- **Auth & OAuth:** `better-auth@1.7.29`, `@better-auth/mcp@1.7.29`, `@better-auth/oauth-provider@1.7.29`, `@better-auth/cimd@1.7.29`.
- **Database Access:** `kysely@0.29.9`, `kysely-d1@0.4.0` (Cloudflare D1 adapter; no Drizzle ORM or Hono).
- **Validation & Typechecking:** `zod@^4.0.0` (resolved `4.6.7`), `typescript@^7.0.2` (`noEmit`, `moduleResolution: "bundler"`, `isolatedModules: true`), `@types/node@^24.0.0`.
- **Testing:** `vitest@^4.1.0`, `@cloudflare/vitest-pool-workers@^0.23.0`.

### Bindings (`step-04-auth/wrangler.jsonc`)

- **KV Namespace:** `NOTES` (`id: 368df692733f4090829822a8d10609ae`)
- **D1 Database:** `AUTH_DB` (`database_name: learn-mcp-step-04-auth`, `database_id: 7d8c1be3-f1cf-4876-bb97-def3cf6576ea`, `migrations_dir: migrations`)
- **Worker Secrets (stored out-of-band in Cloudflare secrets / local `.dev.vars`):** `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` (no secrets committed; `.dev.vars.example` provides placeholder documentation only).

### D1 Migrations (`step-04-auth/migrations/`)

- `0001_better_auth.sql` — Initial Better Auth core, organization, JWT/JWKS, and OAuth provider tables and indexes.
- `0002_better_auth_v17_sync.sql` — Schema sync aligning columns, constraints, and OAuth/JWKS/organization indexes with Better Auth `1.7.29`.

### Source Files (`step-04-auth/src/`)

- `src/zod-preload.ts` — Startup Zod v4 initializer module imported before MCP packages.
- `src/index.ts` — Main Worker fetch router (discovery, `/api/auth/*`, `/sign-in`, `/select-organization`, `/consent`, `/mcp`, `/`), CORS policy, `AsyncLocalStorage` request context, KV-scoped tools/resources/prompts, and admin-only `list_company_members`.
- `src/auth.ts` — `createAuth()`, `resolveBaseUrl()`, D1 Kysely setup, `databaseHooks` for automatic personal company creation, `organization()` plugin, `jwt()`, `mcp()` OAuth configuration, `postLogin`, and `customAccessTokenClaims`.
- `src/mcp-auth.ts` — `authenticateMcpRequest()` wrapping `requireMcpAuth` with `sub`/`org_id` checks and live D1 membership/role re-verification.
- `src/org-db.ts` — Parameterized D1 queries for memberships, personal company provisioning, active organization updates, and company member listing.
- `src/auth-pages.ts` — Hardened HTML rendering for `/sign-in`, `/select-organization`, and `/consent`.
- `src/cimd-fetch.ts` — SSRF-hardened `fetchClientMetadataResource` for Workers.
- `src/bad-tool-example.ts` — Unmounted teaching reference carried from earlier steps.

---

## `ZodLazy` Deployment Issue and Resolution

### What Failed

Although all Node/Vitest tests passed, `wrangler dev` and Cloudflare deployment crashed at Worker startup with:

```text
Uncaught TypeError: ZodLazy is not a constructor
```

pointing to `node_modules/zod/v4/classic/schemas.js` (`lazy()`) and `node_modules/@modelcontextprotocol/core` (`JSONValueSchema = lazy(...)`).

### Root Cause

1. In Wrangler's **esbuild** single-file bundle, Better Auth dependencies caused `zod/index.js` (`init_zod`), `zod/v4/classic/external.js` (`init_external`), and `zod/v4/classic/schemas.js` (`init_schemas2`) to be wrapped inside lazy `__esm(...)` initializers.
2. In Zod `4.6.7` (`zod/v4/classic/schemas.js`), factory helpers such as `function lazy()` are hoisted `function` declarations, whereas `var ZodLazy = $constructor(...)` is assigned at runtime inside `init_schemas2()`.
3. `@modelcontextprotocol/core` (`2.4.0`) imports `* as z from "zod/v4"` and calls `z.lazy(...)` at top level. Because `zod/package.json` declares `"sideEffects"` excluding `zod/v4/*` re-export barrels, esbuild bound `z.lazy` directly to the hoisted `lazy()` function without emitting `init_external()` / `init_schemas2()` before `@modelcontextprotocol/core`'s `schemas` module.
4. `src/index.ts` previously imported `agents/mcp/server` (pulling in `@modelcontextprotocol/core`) on line 1 before `zod` (line 8), so `init_zod()` had not executed yet when `JSONValueSchema = lazy(...)` ran.

### Exact Fix

1. **Created `src/zod-preload.ts`:** Imports `{ z } from "zod"` and executes `void z.object({ _zodPreload: z.lazy(() => z.string()) });`.
2. **Imported `./zod-preload` first in `src/index.ts`:** Placing `import "./zod-preload";` on line 1 forces esbuild to run `init_zod()` → `init_external()` → `init_schemas2()` before `@modelcontextprotocol/core` evaluates top-level `z.lazy(...)` schemas.
3. **Hardened `BETTER_AUTH_URL` handling via `resolveBaseUrl()` (`src/auth.ts`, `src/mcp-auth.ts`):** Live `wrangler tail` diagnostics after deploying also caught `TypeError: MCP resource must be an absolute URL` when a non-URL secret value was stored in `BETTER_AUTH_URL`. Adding `resolveBaseUrl(configuredUrl, requestUrl)` trims input, accepts only valid `https://` URLs (or `http://localhost` / `http://127.0.0.1`), and safely falls back to `new URL(requestUrl).origin` (`https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev`) otherwise.

---

## Testing Results

All verification checks ran after the final code edit:

- **Automated Vitest Suite (`npm.cmd test`, `workerd` runtime):** **41/41 tests passed** across all 6 test files (0 failed, 0 skipped):
  - `test/index.spec.ts` (12 passed) — health/info, tool/resource/prompt registration, KV CRUD lifecycle, error handling, stateless 20-concurrent-request isolation.
  - `test/auth-oauth.spec.ts` (5 passed) — RFC 9728 & RFC 8414 discovery with CORS, hardened `/sign-in` & `/consent` HTML pages, signup/signin in D1, full OAuth 2.1 Authorization Code + PKCE flow via DCR fallback.
  - `test/org-roles.spec.ts` (5 passed) — automatic personal company creation with `admin` role, single-company auto-bind + `org_id` JWT claim, multi-company `/select-organization` binding, pre-token membership removal block, zero `userId`/`orgId`/`role` tool arguments.
  - `test/mcp-auth.spec.ts` (8 passed) — `401` + `WWW-Authenticate` on missing/malformed/tampered/expired/wrong-audience/wrong-issuer tokens, `403` on missing `org_id`, immediate rejection after D1 member removal, immediate role downgrade enforcement.
  - `test/notes-isolation.spec.ts` (4 passed) — `org:<orgId>:user:<userId>:note:<noteId>` key structure, cross-user isolation inside the same company, cross-organization isolation for the same user, `list_company_members` `admin` pass vs. `member` `403 FORBIDDEN`.
  - `test/cimd-and-edge.spec.ts` (7 passed) — SSRF guardrails (HTTPS, no credentials, localhost/private/RFC 6890 IPv4 & IPv6 blocks, GET/HEAD only), invalid password rejection, consent denial (`access_denied`) & `refresh_token` grant, restricted wildcard CORS checks, `noteIdSchema` length/delimiter checks, and `resolveBaseUrl()` normalization fallback tests.
- **TypeScript & Wrangler Types (`npm.cmd run typecheck`):** Passed (Exit 0).
- **Wrangler Dry-Run (`npx.cmd wrangler deploy --dry-run --outdir dist`):** Passed (Exit 0; `4365.68 KiB` / gzip `772.11 KiB`).
- **Local Wrangler Startup (`npx.cmd wrangler dev --port 8787 --local`):** Started cleanly with no `ZodLazy` error:
  - `GET /` → `200`
  - `GET /.well-known/oauth-protected-resource` → `200`
  - Unauthenticated `POST /mcp` → `401` with `WWW-Authenticate: Bearer resource_metadata="http://127.0.0.1:8787/.well-known/oauth-protected-resource/mcp", scope="notes:read notes:write"`

---

## Cloudflare Deployment

- **Worker Name:** `learn-mcp-step-04`
- **Production Worker URL:** `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev`
- **Production MCP Endpoint:** `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/mcp`
- **D1 Database:** `learn-mcp-step-04-auth` (`AUTH_DB` binding)
- **KV Namespace Binding:** `NOTES` (`368df692733f4090829822a8d10609ae`)
- **Deployment Version ID:** `548d3f28-9f1c-4e00-965d-efa9def66676`
- **Live HTTP Verification After Deployment:**
  - `GET /` → `200`
  - `GET /.well-known/oauth-protected-resource` → `200` (`Access-Control-Allow-Origin: *`, `resource` = `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/mcp`)
  - `GET /.well-known/oauth-protected-resource/mcp` → `200`
  - `GET /.well-known/oauth-authorization-server` → `200` (`Access-Control-Allow-Origin: *`, `S256` PKCE, `client_id_metadata_document_supported: true`, `org_id` in `claims_supported`)
  - `GET /.well-known/openid-configuration` → `200`
  - `GET /api/auth/jwks` → `200` (`Access-Control-Allow-Origin: *`)
  - `GET /sign-in?client_id=test` → `200`
  - `POST /mcp` (unauthenticated) → `401` with `WWW-Authenticate` challenge header
  - `POST /mcp` (forged Bearer token) → `401` with `WWW-Authenticate` `error="invalid_token"`

---

## Live Claude.ai Testing

Manual tests completed in `claude.ai` connected to `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/mcp`:

- **OAuth Account Creation & Authorization:** Created a user account through `/sign-in`, automatically provisioned the personal company `"Muhammad Rohan MIrza's Company"`, approved consent, and connected Claude to the remote server.
- **Tool Discovery (`claude-1.png`):** Claude discovered and accurately summarized all five tools (`list_notes`, `get_note`, `create_note`, `delete_note`, `list_company_members`) without modifying state.
- **Note Creation (`claude-2.png`):** Created note `"Karachi Foods Q4"` (`Follow up with Karachi Foods about cold-chain pricing next Tuesday.`) saved in Workers KV with Note ID **`326c7749-4754-4439-989f-68ba3e02e75c`**.
- **Note Listing & Retrieval (`claude-3.png`):** Listed notes and retrieved full metadata and content for **`326c7749-4754-4439-989f-68ba3e02e75c`**.
- **Admin Company Member Listing (`claude-4.png`):** Called `list_company_members` and returned `"Muhammad Rohan MIrza's Company"` with the current account (`m.rohanmirza2007@gmail.com`) confirmed in the **`admin`** role.
- **Notes Scoping Observation (`claude-5.png`):** Listed notes and confirmed only the newly created `"Karachi Foods Q4"` note appeared.
- **Destructive Tool Inspection (`claude-6.png`):** Inspected `delete_note`'s required `id` parameter (1–128 chars) and behavior without executing deletion, leaving **`326c7749-4754-4439-989f-68ba3e02e75c`** intact.

---

## Security and Limitations

- **Verified Live Unauthenticated & Tampered Rejection:** Live production probes confirmed `POST /mcp` returns HTTP `401` with RFC 9728 `WWW-Authenticate` when called without a token or with a forged JWT.
- **Verified Admin Listing & Automated Isolation Suite:** Admin-only `list_company_members` worked live in Claude.ai (`admin` role), and `test/notes-isolation.spec.ts` + `test/mcp-auth.spec.ts` verified cross-user isolation, cross-organization isolation, `member` `403` enforcement, and immediate D1 removal/demotion in Vitest (`workerd`).
- **Remaining Live Client Limitation:** **Cross-user tenant isolation has NOT yet been independently verified live in Claude.ai using a second user account.** Checking notes from a single signed-in account (`claude-5.png`) only shows that no other notes appeared for that user; verifying live isolation requires connecting a second separate user account and confirming it cannot list or `get_note` ID `326c7749-4754-4439-989f-68ba3e02e75c`.
- **Cloudflare `BETTER_AUTH_URL` Secret Note:** Update the `BETTER_AUTH_URL` Worker secret in Cloudflare to `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev` (currently `resolveBaseUrl()` guards against a non-URL value stored there by falling back to the request origin).

---

## Screenshots

![Claude.ai discovering all five MCP tools on learn-mcp-step-04](claude-1.png)
*`claude-1.png` — Claude.ai inspecting and categorizing all five discovered tools (`list_notes`, `get_note`, `list_company_members`, `create_note`, `delete_note`) from `learn-mcp-step-04` without modifying data.*

![Claude.ai creating the Karachi Foods Q4 note in Workers KV](claude-2.png)
*`claude-2.png` — `create_note` saving `"Karachi Foods Q4"` into Workers KV and returning Note ID `326c7749-4754-4439-989f-68ba3e02e75c`.*

![Claude.ai listing and retrieving full details of Karachi Foods Q4](claude-3.png)
*`claude-3.png` — `list_notes` and `get_note` retrieving the saved note (`326c7749-4754-4439-989f-68ba3e02e75c`) with timestamps and content.*

![Claude.ai listing company members and confirming admin role](claude-4.png)
*`claude-4.png` — Admin-only `list_company_members` returning `"Muhammad Rohan MIrza's Company"` and confirming the account's `admin` role.*

![Claude.ai checking visible notes for scoping observation](claude-5.png)
*`claude-5.png` — `list_notes` returning only `"Karachi Foods Q4"` while honestly noting that single-account inspection alone does not prove cross-user isolation.*

![Claude.ai inspecting delete_note parameters without deleting](claude-6.png)
*`claude-6.png` — Claude inspecting `delete_note` parameters and authorization behavior safely without deleting note `326c7749-4754-4439-989f-68ba3e02e75c`.*

---

## Final Status and Reflection

- **What was implemented:** End-to-end OAuth 2.1 + Better Auth + D1 authorization for Stockroom's remote MCP server, automatic personal company creation, multi-company selection, `admin`/`member` RBAC (`list_company_members`), per-request live D1 membership re-checks, and `org:<orgId>:user:<userId>:note:<noteId>` KV isolation.
- **Most difficult technical issue & fix:** Resolving `Uncaught TypeError: ZodLazy is not a constructor` caused by esbuild deferring Zod v4 `__esm` initialization behind `@modelcontextprotocol/core`'s top-level `z.lazy(...)` schemas, fixed cleanly via `src/zod-preload.ts` imported first in `src/index.ts`, alongside `resolveBaseUrl()` to protect against malformed `BETTER_AUTH_URL` secrets in production.
- **Claude.ai verification:** Connected `https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/mcp` to Claude.ai, completed OAuth sign-up and consent, and manually verified tool discovery, `create_note`, `list_notes`, `get_note`, `list_company_members`, and `delete_note` inspection.
- **Remaining verification:** Test live cross-user isolation in Claude.ai using a second user account (and optionally test a `member`-role account hitting `list_company_members` live).
- **Current status:** Code implementation, 41/41 automated tests, local Wrangler validation, Cloudflare deployment (`Version ID: 548d3f28-9f1c-4e00-965d-efa9def66676`), live OAuth/MCP endpoint checks, primary-user Claude.ai testing, and `NOTES.md` documentation are complete.
