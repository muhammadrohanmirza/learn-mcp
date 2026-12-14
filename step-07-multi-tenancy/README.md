# Step 07: Multi-Tenant MCP Servers and Databases

Almost every server you build for a client, and every product you sell, serves many companies from one deployment. Each company (a *tenant*) has its own people, settings and data, and no tenant may ever see another's. Steps 4 to 6 gave every user a company, put an `org_id` on every row and turned on row-level security. This step makes multi-tenancy the architecture of the whole server: you choose an isolation model for each kind of customer, carry one tenant context through every tool call, give each company its own settings and sign-in, build tenant-scoped helpers that every later step reuses for keys, Durable Objects, queue messages, Workflow runs, tasks and events, and prove isolation with a cross-tenant test suite.

> 🏬 **Stockroom's ask:** Stockroom is signing many small distributors on a shared plan and one large retailer that insists on its own database and its own sign-in. One deployment must serve them all, and a single leak between them would end Stockroom's business.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/). A product serves many companies, and each company's people and data stay apart.
- [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/). The company comes from the verified token, never from what the model sends.
- [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/). Keys, caches, logs and background work must carry the company too.
- [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/). Creating a company, inviting and removing members, and closing it.
- [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/). Shared tables, a schema per company or a database per company, and when to use each.
- [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/). Setting the company for one transaction only, so a pooled connection never leaks it.
- [19.11 How does each company keep its own rules and data?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/each-companys-own-rules-and-data/). Per-company settings and rules without per-company code.
- [19.12 How do you prove the data stays apart?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/). Tests that try to cross the line, and must fail.
- [Field guide F9, The multi-tenant sign-in checklist](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f9-the-multi-tenant-sign-in-checklist) and [F7, The multi-tenant data checklist](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f7-the-multi-tenant-data-checklist). The checks you will turn into tests.
- *Optional:* [18.13 How do you prove companies stay apart?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/) and [19.10 What can still leak when the rows are safe?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/). What row-level security does not cover.

**Official docs.** Keep these open while you build:

- [Neon: multitenancy](https://neon.com/docs/guides/multitenancy). Shared tables versus a database or project per tenant on Neon, with the trade-offs.
- [PostgreSQL: row security policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html). The shared-schema guard you added in step 6.
- [PostgreSQL: schemas](https://www.postgresql.org/docs/current/ddl-schemas.html). What a schema per tenant would mean.
- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization). Companies, members, roles, invitations and the active company.
- [Better Auth: SSO plugin](https://better-auth.com/docs/plugins/sso). Linking a company's own identity provider to its organization.
- [Cloudflare Hyperdrive with Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/). One Hyperdrive config per database, including a dedicated tenant database.
- [Cloudflare Workers KV](https://developers.cloudflare.com/kv/). Where per-company settings are cached.

## Why this step matters

Clients rarely want a server for one person. A distributor wants one for every branch, a SaaS founder wants one for every customer, and an enterprise wants its own sign-in and sometimes its own database. Getting tenancy wrong is the most expensive bug an FDE can ship: one company seeing another's orders ends the contract. Getting it right early, with one tenant context and helpers every later feature must use, means Durable Objects, queues, workflows, tasks, events and billing in later steps are multi-tenant from the first line.

## Why this technology in an MCP server: multi-tenant architecture

- **What it is.** One deployment that serves many companies, with a chosen isolation model for their data (shared tables with row-level security, a schema per company, or a database per company), a tenant context taken from the verified token, and tenant-scoped names for everything the server stores or sends.
- **Why an MCP server uses it.** An MCP server acts for signed-in people at many companies, and the model can be steered by any text it reads. The company must therefore come from the token, never from tool input, and every store and message must carry it, so no tool call, background job or event can cross from one company to another.
- **What it solves.** Data leaks between customers, per-customer forks of the code, enterprise customers who need their own sign-in or their own database, and noisy neighbours that slow everyone down.
- **Alternatives.** A separate deployment per customer (simple isolation, but every update ships many times and costs grow per customer), or a database per tenant for everyone (strong isolation, harder migrations and higher cost). Most products use shared tables by default and a dedicated database only for customers who pay or must comply.

**In the Agent Factory Stack.** Tenant isolation spans every layer of the stack, from the verified token in Better Auth to row-level security in Neon. See [Where each technology appears in this bootcamp](../docs/agent-factory-stack.md#where-each-technology-appears-in-this-bootcamp) in the stack guide.

## What you will learn

- Compare the three isolation models (shared schema with row-level security, schema per tenant, database or Neon project per tenant) on isolation, cost, migrations, noisy neighbours and compliance, and choose one per kind of customer
- Resolve one tenant context (company ID, user ID, role, isolation tier) from the verified token at the start of every request, and pass it to every tool, resource and prompt
- Route each company's queries to the shared database or to its own dedicated database, behind one data layer the tools don't need to know about
- Give each company its own settings and limits, cached in Workers KV under company-scoped keys
- Link a company's own identity provider to its organization, so its staff land in the right company
- Build tenant-scoped helpers for KV keys, Durable Object names and a tenant envelope for queue messages, Workflow runs, tasks and events, used in every later step
- Handle a company's life: create, invite, work in another company by reconnecting, remove a member and close a company
- Prove isolation with a cross-tenant test suite that tries every way across the line

## What you will build

The step 6 sales server, made multi-tenant by design:

- `TENANCY.md`: a decision record comparing the three isolation models, with the server's choice: shared schema and row-level security for most companies, and a dedicated Neon database for an "enterprise" tier.
- A `tenant` module that resolves `{ orgId, userId, role, tier }` once per request from the token and hands it to every handler, plus helpers: `tenantKey()` for KV, `tenantObjectName()` for Durable Objects, and a `TenantEnvelope` type for queue messages, Workflow params, tasks and events.
- A tenant router: shared-tier companies go through the shared Hyperdrive config with row-level security, and an enterprise company goes through its own Hyperdrive config to its own Neon database, with the same migrations applied to both.
- Company tools: `list_my_companies`, `get_company_settings`, `update_company_settings` (admin only, cached in KV under `org:<orgId>:settings`), `invite_member` and `remove_member` (admin only).
- Optional: per-company single sign-on, linking one company's OIDC provider to its organization.
- `test/tenancy/`: a cross-tenant suite with two companies (one shared, one dedicated) that tries guessed order IDs, resource URIs, KV keys, a tool with its `WHERE` clause removed, switching to a company you don't belong to, and access after removal. Every attempt must fail.

## Key concepts

- **Tenant**: A customer company. One server serves many tenants.
- **Isolation model**: How tenants' data is kept apart: shared tables with row-level security (pool), a schema per tenant (bridge) or a database per tenant (silo).
- **Tenant context**: The company, user, role and tier resolved from the verified token once per request, never from tool input.
- **Tenant router**: The one place that turns a tenant context into the right database connection.
- **Tenant-scoped key**: A name that starts with the company, such as `org:<orgId>:settings`, so two companies can never share an entry.
- **Tenant envelope**: The company and user carried with every background message, Workflow run, task and event, and re-checked when it is handled.
- **Noisy neighbour**: One tenant's heavy use slowing everyone, handled with per-company limits and, if needed, a dedicated tier.
- **Cross-tenant test**: A test that acts as one company and tries to reach another's data, and passes only if it fails.

## Outline

1. Tenants, and the three ways to keep their data apart
2. Choosing an isolation model per kind of customer
3. One tenant context per request
4. A tenant router: shared and dedicated databases
5. Per-company settings, limits and sign-in
6. Tenant-scoped helpers for keys, objects, messages, runs and events
7. A company's life: invite, switch, remove, close
8. Proving isolation with cross-tenant tests
9. Testing in Claude and ChatGPT

## Prerequisites

- [Step 6](../step-06-neon-production/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 6 code into `step-07-multi-tenancy/`.**

```text
Copy my step-06 code into step-07-multi-tenancy/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-07 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and write the tenancy decision record.**

```text
Read the Neon multitenancy guide and the book lessons linked in this step. Compare shared schema with row-level security, schema per tenant, and database (or Neon project) per tenant on isolation, cost, migrations, noisy neighbours, backups and compliance. Recommend shared schema with RLS for most companies and a dedicated Neon database for an enterprise tier, and write the comparison and decision to step-07-multi-tenancy/TENANCY.md. Then list every place this server touches company data (tools, resources, prompts, KV, logs) and plan how each gets the tenant context. Don't change code yet.
```

**3. One tenant context per request.** Book lesson 18.14 notes that a removed person's token keeps working until it runs out (up to 10 minutes in the book's example). This step closes that gap by checking membership and role against the database on every request.

```text
Add a tenant module that resolves { orgId, userId, role, tier } once per request and passes it to every tool, resource and prompt handler. The company comes only from the verified token: the user picks it when they connect, and a token speaks for one company for its whole life. On every request, check that the user is still a member of that company and read their current role from the membership table, so a removed member or a demoted admin loses access on the next call. Membership decides which company's data a call may touch; the role decides what the call may do there. Add negative tests: a removed member's token, a demoted admin calling an admin tool, and a tool argument that names another company. No tool may accept an org_id or user_id as input. Add helpers tenantKey(ctx, ...parts) for KV keys, tenantObjectName(ctx) for Durable Object names, and a TenantEnvelope type ({ orgId, userId, requestId }) for later queue messages, Workflow params, tasks and events, with unit tests.
```

**4. Route shared and dedicated tenants.**

```text
Add a tenants table (org_id, tier, database binding name) and a tenant router that returns the right database client: shared-tier companies use the shared Hyperdrive config with the company set for one transaction (as in step 6), and an enterprise company uses its own Hyperdrive config pointing at its own Neon database. Create that dedicated database and its own Hyperdrive config the same way as in step 6 (you write hyperdrive.json without the password, I run npx cf hyperdrive create and give you the ID), apply the same numbered migrations to both, and add an npm script that runs migrations across every tenant database. Make sure no tool code knows which tier it is using.
```

**5. Company settings, members and switching.**

```text
Add list_my_companies (which tells the user to reconnect to work in another company; no tool changes the company a token speaks for), get_company_settings and an admin-only update_company_settings (currency, fiscal year start, sales threshold), stored in Neon with RLS and cached in Workers KV under tenantKey(ctx, "settings"), with the cache cleared on update. Add admin-only invite_member and remove_member using Better Auth's organization plugin, and make a removed member lose access on their next call. The plugin's endpoints expect a signed-in browser session, not the connector's OAuth token, so the tools write through Better Auth's database adapter inside the tenant context, checking the caller's admin role themselves, and the invitee accepts on a signed-in page of the server. The server sends no email, so accept an invitation only for a signed-in user whose verified email matches it, and write that limit down in TENANCY.md. Set the right annotations and return clear 403-style errors for members.
```

**6. Optional: per-company single sign-on.**

```text
Using Better Auth's SSO plugin, link one company's OIDC identity provider to its organization, so staff who sign in through it land in that company with the member role. Explain how this differs from the step 4 SSO setup and what happens when someone belongs to two companies.
```

**7. Prove isolation.**

```text
Create test/tenancy/ (inside the existing test/ folder, so the copied Vitest config runs it) with two companies, one shared-tier and one dedicated, and tests that act as company A and try to reach company B through every tool, resource and prompt: guessed order IDs, note and resource URIs, KV keys, a query with its WHERE clause removed (RLS must still block it), switching to a company the user doesn't belong to, and access after removal. Every attempt must fail, and the suite must run with npm test. Record the results in TENANCY.md.
```

**8. Deploy and test.**

```text
Deploy, then give me prompts to try in Claude and ChatGPT as two users in different companies: list orders, change settings as a member (refused) and as an admin, reconnect as a different company, and ask for another company's order by ID (refused). Include a user in two companies who picks each in turn on the deployed server, because a company picker that works locally can loop once deployed. Show me how to confirm which database each company's queries reached.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)
- The cross-tenant suite in `test/tenancy/`

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A product has hundreds of small distributors and one large retailer that requires its data in a separate database for compliance. Which isolation design fits? *Choose one.*

- **A.** A dedicated Neon database for every company, so every customer has the same strong isolation
- **B.** Shared tables with row-level security for everyone, and a contract clause for the retailer
- **C.** A separate copy of the Worker for each company, each with its own code and its own database
- **D.** Shared tables with row-level security for most, and a dedicated database for the retailer

**2.** Every tool currently looks up the user's company and role on its own, in slightly different ways. One tool forgot to check the role. What design removes this class of bug? *Choose one.*

- **A.** An ESLint rule that fails the build when a tool handler doesn't call a `checkRole` function
- **B.** One tenant module that resolves company, user, role and tier from the token once per request
- **C.** A shared `getTenant(orgId)` helper that each tool calls and passes the company ID from its input
- **D.** A review checklist item that asks, for every new tool, whether it checks the user's role

**3.** Company settings are cached in Workers KV under the key `settings`. After the second company signs up, both companies see the same settings. What is the fix? *Choose one.*

- **A.** Build every cache key with the tenant helper, such as `org:<orgId>:settings`
- **B.** Shorten the KV expiry to ten seconds, so each company reloads its own settings quickly
- **C.** Store the settings in the tool's description, which the server builds for each company
- **D.** Keep the settings in module memory, keyed by company, so no KV read is needed

**4.** A user belongs to two companies. A teammate proposes a `switch_company` tool that takes an `orgId`. What does the bootcamp do instead, and why? *Choose one.*

- **A.** Add the tool, but check that the `orgId` passed is one of the user's companies before switching
- **B.** Add the tool, and store the chosen company in a module-level variable for that user
- **C.** The company comes from the token chosen at connect time, so the user reconnects to switch
- **D.** Pick the company with the most recent activity automatically, so the user never needs to switch

**5.** A queue consumer processes an import message hours after a user started it. The message carries the company, user and request ID. What should the consumer do before writing rows? *Choose one.*

- **A.** Write the rows immediately, because the message proves the user was allowed when it was sent
- **B.** Re-check the user's current membership and role, and stop with a reason if it changed
- **C.** Check that the message's request ID is in the audit log and names this user, then write the rows
- **D.** Use an admin connection that skips row-level security, because background work has no user

**6.** A team runs the same migrations on the shared database and on each dedicated database by hand, one at a time. One enterprise database is now two migrations behind. What should change? *Choose one.*

- **A.** Add a check on each request that compares schema versions and logs any drift it finds
- **B.** Run migrations from CI on the shared database, and on others on request
- **C.** Move the enterprise company back to the shared tables to avoid drift
- **D.** A script that applies every pending migration to all tenant databases in one run

**7.** A cross-tenant test suite passes every time. A reviewer asks how the team knows it would catch a leak. What is the best answer? *Choose one.*

- **A.** It runs in CI on every push, so any leak would show up as a failing build the same day
- **B.** It covers every tool, so if a tool leaked data, one of the tests would read the leaked row
- **C.** We planted a bug, a tool with its `WHERE` removed, and the suite failed on it
- **D.** Two senior developers reviewed the tests and agreed that they look complete and correct

**8.** One company's large import slows every other company's tool calls. What is this called, and what is a fitting first fix? *Choose one.*

- **A.** A noisy neighbour; add per-company limits, and move the company to a dedicated tier if needed
- **B.** A cache stampede; turn off KV caching for that company until its import finishes
- **C.** A cross-tenant leak; move the large company to its own database and rotate its secrets
- **D.** A cold start; deploy the Worker to more regions so the import runs closer to the database

**9.** A team wants Claude Code to route every query through the tenant helper, and wants that rule to hold even when a prompt or a tired reviewer misses it. Where should the rule live? *Choose one.*

- **A.** Only in `CLAUDE.md`, because the agent reads that file at the start of every session
- **B.** In `CLAUDE.md` for the agent, and in an architecture check that fails CI on a breach
- **C.** In `CLAUDE.md`, and in a hook that reminds the agent of it after each file edit
- **D.** In `CLAUDE.md`, and in a reviewer subagent the developer runs before merging

**10.** An enterprise company wants its staff to sign in with its own identity provider and land in its own company automatically. Which design does this? *Choose one.*

- **A.** Read the company from the email domain at sign-in, and add the user to that company's organization
- **B.** Give that company's staff a separate connector URL, with its own copy of the server's code
- **C.** Link the company's OIDC provider to its organization, so sign-ins through it map to that company
- **D.** Store the company ID in a cookie on first sign-in, and read it back on every later tool call

**11.** A company cancels its subscription and asks Stockroom to close its account. What does closing a company involve? *Choose one.*

- **A.** Stop its sign-ins, delete its data in every store it used, then record that in the audit log
- **B.** Delete its organization row in the D1 auth database, which removes the company and its data together
- **C.** Turn off the Worker for an hour while the company's rows are deleted from the shared Neon tables
- **D.** Keep all of its data indefinitely in case it returns, and remove only the members from the organization

**12.** A team considers one Postgres schema per company for its 800 small customers. What is the main trade-off? *Choose one.*

- **A.** No trade-off: a schema per company needs no migrations, as each company's schema is created fresh
- **B.** Better isolation than shared tables, but each migration runs 800 times and the catalog keeps growing
- **C.** It removes the need for a tenant context, as the schema name itself tells each query which company it is for
- **D.** It is the cheapest model for small companies, as Postgres charges for each table rather than each schema

**13.** Every tool has `if (tier === "enterprise") useDedicated(); else useShared();` before its query. What should change? *Choose one.*

- **A.** Nothing: having the tier check in each tool makes it visible, which helps reviewers see where data goes
- **B.** Give enterprise companies their own copy of each tool, so their tool code can't reach the shared database
- **C.** Store the tier in each tool's description, so the model can tell the tool which database to use
- **D.** Move the choice into the tenant router, so tools get a scoped transaction without seeing the tier

**14.** An admin removes a member from company A at 10:00. The member's token is still valid until 10:45. What should happen when they call a tool at 10:01? *Choose one.*

- **A.** The tenant module checks membership in the database on each request, finds none and so refuses the call
- **B.** The call succeeds, because the token is valid until 10:45 and was issued while they were a member
- **C.** The call succeeds, but the server marks the token so it will be refused once the client refreshes it
- **D.** The client is told to drop the connector, and the server trusts it to stop sending the old token

**15.** An admin of company A invites a new colleague by email. The colleague signs up with that email address. Which company do they land in, and how? *Choose one.*

- **A.** Company A, because the server matches their email domain to the domain of the admin who sent the invite
- **B.** No company at first, until they call a `join_company` tool with company A's ID as one of its arguments
- **C.** Whichever company they pick from the list of every company on the server, shown to them at sign-up
- **D.** Company A, with the invited role, once they accept it: the invitation links them to the organization

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. D.** Choose the model per kind of customer, and hide the choice behind a tenant router. (A) multiplies cost and migrations for small customers, (B) doesn't meet the retailer's requirement, and (C) multiplies deployments. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/)

**2. B.** One place resolves the tenant from the verified token and hands it to every handler. (A) checks that a call exists but leaves each tool's lookup different, (C) shares the code but takes the company from tool input instead of the token, and (D) relies on reviewers catching the next miss. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/)

**3. A.** Keys, caches and names must carry the company. (B) only shortens the leak, (C) misuses descriptions, and (D) keeps state in memory. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**4. C.** No tool takes a company ID; the company is chosen when the user connects and lives in the verified token. (A) still puts the company in tool input, (B) keeps state in memory, and (D) guesses. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/)

**5. B.** Rights can change after work starts, so the handler re-checks before each consequential action. (A) trusts a stale snapshot, (C) checks that the request happened, not that the user still has the right, and (D) removes the database guard. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/)

**6. D.** Migrations must reach every tenant database, by script, so tools never depend on a tier. (A) detects drift without fixing it, (B) automates only the shared database and leaves dedicated ones to memory, and (C) drops the enterprise tier instead of fixing the process. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

**7. C.** A test that has never failed proves little; a planted bug shows it can. (A) and (B) assume the tests detect leaks, and (D) is opinion, not evidence. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.12 How do you prove the data stays apart?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/)

**8. A.** Per-company limits contain one tenant's load, and a dedicated tier is the next step. (B), (C) and (D) name different problems. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/)

**9. B.** Tell the agent where it reads, and enforce what must always hold in a check that blocks. (A) is a reminder only, (C) adds another reminder that blocks nothing, and (D) depends on someone remembering to run the reviewer. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [15.10 Architecture is the control](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/)

**10. C.** Per-company SSO maps the identity provider to an organization. (A) trusts an email domain instead of the company's own identity provider, (B) multiplies deployments, and (D) takes the company from a value the client can change. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/)

**11. A.** A company's data lives in several places (Neon, KV keys under its prefix, Durable Objects, maybe its own database), and closing must reach all of them. (B) leaves every business row and cached key behind, (C) takes every company offline to close one, and (D) ignores the client's request and keeps personal data with no reason. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/)

**12. B.** Schema per tenant sits between shared tables and a database per tenant; for many small companies, shared tables with RLS are usually simpler. (A) ignores that every schema must stay in step as the design changes, (C) still needs a verified tenant to choose the schema, and (D) invents a pricing rule. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/)

**13. D.** One router means one place to get right and to test; tools stay the same whatever tier a company is on. (A) copies a decision into every tool, where one will eventually get it wrong, (B) doubles the tools and the code to maintain, and (C) lets the model influence where data goes, which must come only from the verified tenant. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.11 How does each company keep its own rules and data?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/each-companys-own-rules-and-data/)

**14. A.** Membership and role are re-checked against the database on every request, so a removal takes effect on the next call. (B) trusts a token for 45 minutes after the right behind it is gone, (C) still serves the removed member until a refresh, and (D) leaves the decision to a client the server doesn't control. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/)

**15. D.** Invitations from the organization plugin decide membership and role, so no one picks their own company. (A) trusts an email domain, which can be shared by people outside the company, (B) takes the company from tool input, which this bootcamp never does, and (C) shows every company to every new user and lets them pick. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-07-multi-tenancy/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only, and no Neon connection strings)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] TENANCY.md has the isolation-model comparison, your decision and the test results
- [ ] Tenant isolation: the cross-tenant suite passes for a shared-tier and a dedicated-tier company, and no tool accepts a company or user ID as input
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing two users in different companies each seeing only their own data, and of a cross-company request being refused, in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-07-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Neon: multitenancy](https://neon.com/docs/guides/multitenancy)
- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization)
- [PostgreSQL: row security policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

---

← [Step 06: Production Data Tools on Neon: Hyperdrive, Writes and Row-Level Security](../step-06-neon-production/) · [Roadmap](../README.md#roadmap) · [Step 08: Search by Meaning with pgvector: Answers That Cite or Abstain](../step-08-semantic-search-pgvector/) →
