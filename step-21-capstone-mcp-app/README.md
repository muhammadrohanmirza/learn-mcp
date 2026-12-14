# Step 21: Capstone: A Complete MCP App for a Real Client

Build one complete, client-ready MCP app with the simplest design that meets a client's needs. Every capstone has the same core: a multi-tenant remote MCP server on Cloudflare Workers with sign-in, business data in Neon with row-level security, screens chosen from intent, security, tests, production deploys and a price. On top of that core, you add only the extras the client actually needs (company SSO, a dedicated database for an enterprise customer, search by meaning, skills, Durable Objects, Queues, Workflows, Tasks, Events, self-serve billing, a directory listing and more), and you justify each one. The capstone grades your judgment, not how many technologies you use. This time you don't extend the sales server. You start Stockroom's next product from a brief (or a product for a client of your own), which is the job you'll do as an FDE or a founder, and the result is your portfolio piece.

> 🏬 **Stockroom's ask:** Stockroom's sales assistant is selling, and its customers now want inventory and purchasing too. This time Stockroom hands you a brief instead of prompts. (You may bring a client of your own instead.)

> **Note:** Some extensions (Skills over MCP, Tasks and Events) may still be rolling out in Claude or ChatGPT. Check the [client support matrix](https://modelcontextprotocol.io/extensions/client-matrix). If you choose one of them, make sure the app still works through plain tools where a client doesn't support them yet.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/). Deciding what the client actually needs before building.
- [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/). Core MCP plus extensions as one connector, the common mistakes, and (in its last section) where the check of who has paid goes when the app has screens.
- [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/). A product serves many companies, and each company's people and data stay apart.
- [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/). Choosing how tenants are separated in Neon.
- [Lab 20b, a full interactive app](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/lab-review-workspace/). A worked example of a full app, end to end.
- *Optional:* [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/). Knowing what the app is doing once real users arrive.

**Official docs.** Keep these open while you build:

- [MCP specification (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28). The protocol, for every design decision you make.
- [MCP extensions overview](https://modelcontextprotocol.io/extensions/overview). All the extensions your app uses, in one place.
- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization). Companies, members and roles for a multi-tenant app.
- [Neon: branching](https://neon.com/docs/introduction/branching). A separate branch for the new product and for testing.
- [Cloudflare Workers: pricing](https://developers.cloudflare.com/workers/platform/pricing/). Your running costs, for pricing the product.
- [Neon: plans](https://neon.com/docs/introduction/plans). Database costs, for pricing the product.

## Why this step matters

Every earlier step taught one technology on the same sales server, with the prompts written for you. Clients don't arrive with prompts. They arrive with a business problem, and you decide which parts to use and how they fit. The capstone proves you can take a brief, design the product, build it with Claude Code, ship it to the AI apps the client already uses, and explain your choices. It is the piece you show to clients and employers, and it pulls together what you practised for the PCDV-F and CCDV-F exams.

## Why this technology in an MCP server: The right ones, together

- **What it is.** The capstone combines the bootcamp's core technologies with the extras a real client needs. The requirements table below marks each feature as core or extra, and maps it to the technology and step that teaches it.
- **Why an MCP server uses it.** Each technology solves a different problem for an MCP server: Workers make it reachable, resources and prompts give users data and starting points, OAuth says who is calling, Neon holds the business data, pgvector searches it by meaning, KV caches it, MCP Apps shows it, skills teach the model the job, Durable Objects keep exact per-user state, Queues and Workflows run long work, Tasks and Events give that work a standard face, security hardening, tests and environments keep it safe and reliable, and billing and directory listing make it a product.
- **What it solves.** A real client's problem, end to end, in the AI apps they already use.
- **Alternatives.** Use the simplest piece that meets each requirement, and say why in NOTES.md. An extra you add without a client need costs points, because clients pay for a product they can run, not for a tour of the bootcamp. A client on another cloud may need other hosting or databases, but the MCP design (tools, auth, widgets, skills, tasks and events) carries over unchanged.

**In the Agent Factory Stack.** The capstone uses the whole stack, and the guide says when a client's situation justifies something else. See [When to choose something else](../docs/agent-factory-stack.md#when-to-choose-something-else) in the stack guide.

## What you will learn

- Turn a client brief into an architecture, choosing the right Cloudflare service and MCP feature for each requirement (the rules in [AGENTS.md](../AGENTS.md))
- Build a multi-tenant MCP server from scratch, where each company's users and data stay apart
- Combine the core technologies with only the extras a client needs, into one product that works in Claude and ChatGPT
- Plan fallbacks for extensions a client doesn't support yet
- Evaluate the product with realistic prompts, and document it for a client handover
- Present the product: a short demo, an architecture diagram and a price you could charge

## What you will build

**Stockroom Inventory**: Stockroom's next product, an AI-native inventory and purchasing app for the same small distributors and retailers. Their staff run the stockroom by asking Claude or ChatGPT, and the right screen appears in the chat. You may pick another client and domain instead (for example a clinic's appointments or a contractor's jobs), as long as your product meets this table. Build every **Core** row. Then pick at least two **Extra** rows that your client needs, and for each one write in NOTES.md the need, why something simpler isn't enough, and what it costs to run. For each extra you leave out, write one line on why the client doesn't need it.

| Requirement | Core or extra | Stockroom feature | Technology (step) |
| --- | --- | --- | --- |
| Remote server, good tools | Core | Tools for products, stock levels, suppliers and purchase orders, with annotations and recoverable errors | Workers, tool design (1, 2) |
| Reference data and starter prompts | Extra | Supplier terms and the product catalog as resources, and prompts such as "weekly stock check" | Resources and prompts (3) |
| Sign-in, many companies | Core | Each company has its own staff, roles (staff, manager) and data | Better Auth + D1, organization plugin (4), per-company row-level security (6) |
| Company sign-in (SSO) | Extra | A company's staff sign in with the company's own identity provider, for a client whose customers ask for it | Better Auth SSO plugin (4) |
| Tenant isolation everywhere | Core | Shared tables with row-level security, per-company settings, tenant-scoped keys, objects, messages, runs and events, and a cross-tenant test suite | Multi-tenant architecture (7) |
| Enterprise tier | Extra | A dedicated Neon database for one enterprise customer, behind the tenant router, for a client that sells to companies who require it | Multi-tenant architecture (7) |
| Business data | Core | Products, stock movements, suppliers and purchase orders, in a schema normalized to 3NF | Relational design + Neon Postgres (5, 6) |
| Search by meaning | Extra (core if the product answers questions from documents) | Supplier terms, return rules and the product catalog searchable by meaning, citing document and line or abstaining, measured by a question set in CI | pgvector retrieval (8) |
| Fast, slightly stale data | Extra | Supplier catalog and settings cached for quick lookups | Workers KV (2 to 4, 7) |
| Screens in the chat | Core | Stock table, reorder form, purchase-order card and a KPI dashboard, chosen by the model from intent | MCP Apps + generative UI (9, 19) |
| Know-how | Extra | A `weekly-reorder-review` skill that checks low stock, proposes orders and explains them, plus a per-company playbook (reorder rules and approvers) served only to that company | Skills over MCP (10) |
| Consistent per-user state | Extra | A purchase-order draft built over several messages, and per-user rate limits | Durable Objects (11) |
| Background work | Extra | Bulk import of a supplier price list or stock count from CSV, with failed rows reported | Queues (12) |
| Multi-step job with waiting | Extra | Purchase-order approval: manager approves, the order is sent, the app waits for the delivery confirmation and sends reminders | Workflows (13) |
| Long-running work, standard face | Extra | A month-end stock valuation report that clients can track | Tasks, backed by a Workflow (14) |
| Telling the client when something happens | Extra | `stock.low`, `po.approved` and `delivery.received` events | Events (15) |
| Safe against attack | Core | A threat model, token audience checks, least-privilege tools, elicitation confirmations before destructive actions, and an injection test on supplier and order notes | Security hardening (16) |
| Proven and observable | Core | Unit and integration tests, an eval set for tool and screen choice, structured logs and traces | Testing, evals and observability (17) |
| Production | Core | Staging and production environments, CI/CD and a release checklist with rollback | Deploy and test (18) |
| A price | Core | A monthly price with the Cloudflare and Neon costs behind it, in CLIENT.md and NOTES.md | Billing and distribution (20) |
| Self-serve plans and billing | Extra | Plans per company with usage limits checked on every call, and Stripe test-mode checkout, for a product sold to many companies (a bespoke build for one client is usually invoiced instead) | Billing and distribution (20) |
| Directory listing | Extra | A directory submission pack, for a product that customers should find in Claude's and ChatGPT's directories | Billing and distribution (20) |

## Key concepts

- **Brief to architecture**: Map each client requirement to the simplest technology that meets it, and write down why.
- **Core and extras**: The core is what every multi-tenant MCP product needs. An extra earns its place only when a client need calls for it.
- **Multi-tenancy**: One deployment serves many companies, and every query, object name and queue message carries the company and user it belongs to.
- **Graceful fallback**: When a client doesn't support an extension, plain tools still get the job done.
- **Evaluation**: A fixed set of realistic prompts with the expected tools and screens, run in each client before every release.
- **Handover**: Documentation, a demo and a test plan that let a client run and trust what you built.

## Outline

1. The client brief and choosing a product
2. Architecture: mapping requirements to technologies
3. A fresh project, tenants and sign-in
4. Data model and core tools
5. Screens and generative UI
6. The extras the client needs, and why
7. Production deploy, evaluation and fallbacks
8. Demo, documentation and pricing
9. Validating with a client

## Prerequisites

- [Step 20](../step-20-billing-and-distribution/), and every step before it
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)). The prompts here are shorter than in earlier steps on purpose: you make more of the decisions.

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 20 code into `step-21-capstone-mcp-app/` as a starting skeleton.**

```text
Copy my step-20 code into step-21-capstone-mcp-app/ so I can build on it. Copy only the source and config files: skip README.md (this folder already has the bootcamp's README, which must not change), NOTES.md, node_modules/, .cloudflare/, .wrangler/, dist/ and .dev.vars. Then rename the Worker in cloudflare.config.ts to learn-mcp-step-21 so it deploys alongside my earlier steps instead of replacing them, run npm install, and confirm the project still builds. Don't change any features yet.
```

**2. Switch to plan mode and design the product.**

```text
Read step-21-capstone-mcp-app/README.md and the technology rules in AGENTS.md. I'm building Stockroom Inventory (or tell me if I name another product). Propose the architecture: tenants and roles, Neon tables, the tools with their annotations, and the widgets for every Core row. Then interview me about the client's needs and propose which Extra rows to add, at least two, with the need, why something simpler isn't enough and the running cost for each, and one line for each extra we leave out. If we choose Skills, Tasks or Events, include a fallback for clients that don't support them yet. Write the agreed design to step-21-capstone-mcp-app/NOTES.md.
```

**3. Start the product on a clean base.**

```text
Remove the sales-specific code, keeping the auth, Workers, widget build and test setup. Create a new D1 database for Stockroom Inventory's sign-in and a new Neon project or branch for its data, add tenants and roles (and single sign-on with Better Auth's SSO plugin only if we chose that extra), and make every query and tool scoped to the signed-in user's company.
```

**4. Build the data model and core tools.**

```text
Create the Neon schema and seed data for two sample companies, then build the core tools for products, stock, suppliers and purchase orders. If we chose search by meaning, make supplier terms and the catalog searchable with pgvector, citing or abstaining, with a retrieval question set. Add tests that one company can never see another's data.
```

**5. Build the screens.**

```text
Build the stock table, reorder form, purchase-order card and KPI dashboard widgets, and write tool and widget descriptions so the model picks the right screen from the user's intent.
```

**6. Add only the extras you chose.**

```text
Read the extras we chose in NOTES.md. Build each one the way its step taught it, scoped to the caller's company, with tests. Don't add anything that isn't on that list. If building an extra shows it isn't needed after all, tell me so we can drop it and update NOTES.md.
```

**7. Ship and evaluate.**

```text
Write SECURITY.md with a threat model and a test for each risk, add unit and integration tests, structured logs and traces, then set up staging and production environments with CI/CD. Then write an evaluation of 25 realistic prompts from a stockroom worker and a manager, with the expected tools and screens, and help me run it in claude.ai, Claude Desktop and ChatGPT and record the results in NOTES.md.
```

**8. Make it a product and prepare the handover.**

```text
If we chose self-serve billing, add plans per company with usage limits checked on every call and Stripe test-mode checkout outside the chat, with step 20's billing tests. If we chose directory listing, write DISTRIBUTION.md with the submission pack. Then add to NOTES.md: an architecture diagram in Mermaid, setup steps for a new client, known limits and fallbacks, a three-minute demo script, and a suggested monthly price with your reasoning.
```

**9. Validate it with a client.**

```text
Help me write CLIENT.md for a real small business, or a classmate playing one: discovery notes from a 30-minute interview about how they track stock today, a one-page proposal with scope and what is out of scope, a price with the costs behind it, notes from a live demo with their feedback, and five acceptance tests in their words, each marked passed or failed after they try the app.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A capstone brief asks for inventory tools, purchase-order screens and per-company data. A student adds Queues, Workflows, Events and pgvector "to show everything". How is this judged? *Choose one.*

- **A.** Well, if each extra has its own tests and passes in CI
- **B.** Badly, because every extra must answer a client need and be justified
- **C.** Neutrally, because only the core rows are ever graded in the capstone
- **D.** Well, as long as each technology works in both Claude and ChatGPT

**2.** The client needs "answers to supplier-terms questions, with the source". Which requirement row does this make core rather than extra? *Choose one.*

- **A.** Background work with Queues, because answers take a long time
- **B.** Durable Objects, because answers must be strongly consistent
- **C.** Search by meaning with citations, as it answers from documents
- **D.** Skills over MCP, because the answers follow a fixed procedure

**3.** A purchase order is drafted over several messages and must never be lost between them. Which extra fits, and why? *Choose one.*

- **A.** A Durable Object per user, for small state that must be consistent
- **B.** Workers KV, because drafts are read-mostly and can be a minute stale
- **C.** A Workflow, because a draft is a job with ordered steps and a status
- **D.** A Queue, because each line of the draft is independent background work

**4.** The capstone client's customers don't use Claude, only ChatGPT, which lacks the Tasks extension. What should the capstone do for long reorder reports? *Choose one.*

- **A.** Ask the client to move its customers to Claude, where Tasks works
- **B.** Send progress notifications and partial rows while one call runs
- **C.** Stream the report into a widget as its rows arrive
- **D.** Plan a fallback with plain start and status tools

**5.** A student's capstone evaluation is 25 realistic prompts. Which record makes the results useful to the client? *Choose one.*

- **A.** The expected tool and screen per prompt, and the result in each client
- **B.** A pass rate per client, and the count of failed prompts for each
- **C.** The expected tool per prompt, with pass or fail from a run in Claude
- **D.** The result in each client per prompt, with a note on how it looked

**6.** The brief says "one large retailer requires its own database". Which design answers it with least change to the tools? *Choose one.*

- **A.** A separate Postgres schema per retailer, selected in each tool's query
- **B.** A dedicated Neon database for the retailer behind the tenant router
- **C.** A separate set of tools for the retailer with its own names
- **D.** Shared tables with stricter row-level security for the retailer's rows

**7.** A student writes `CLIENT.md` with discovery notes, a proposal and a price. What else must it include to support a handover? *Choose one.*

- **A.** An architecture diagram of every Cloudflare binding
- **B.** A recorded demo of each tool working in Claude
- **C.** The client's acceptance tests, with their results
- **D.** A list of every technology the student considered and rejected

**8.** Deep into a long capstone session, Claude Code's context is nearly full and it starts losing track of earlier decisions. The learner wants to keep working on the same task. What should they do? *Choose one.*

- **A.** Run `/clear`, which empties the context but carries over a summary of the decisions
- **B.** Keep going, since Claude Code holds the whole session in its context window anyway
- **C.** Start a new session and paste the full transcript in, so that nothing is left out
- **D.** Run `/compact` with what to keep, and write lasting decisions into `NOTES.md`

**9.** A student wants to add Events to the capstone because "managers might like alerts". The client never asked. What should the student write in NOTES.md? *Choose one.*

- **A.** A design for the alert events, with their payload schemas and topics
- **B.** A copy of the Events step's README, so the grader can follow it
- **C.** A cost estimate for running Events at the client's expected volume
- **D.** Why it's left out, or the need, cost and fallback if it's added

**10.** The capstone's tools take a `supplierId` argument chosen by the model. One supplier belongs to another company. What must the server do? *Choose one.*

- **A.** Look it up in the caller's company only, else say "not found"
- **B.** Trust the ID, because the model only sees the caller's suppliers
- **C.** Return the supplier with its company name, so the model can warn the user
- **D.** Accept the ID if the supplier is active, and log each lookup

**11.** How should the student set the price in the capstone's `CLIENT.md`? *Choose one.*

- **A.** From the lowest price of any similar product found online, so the client can't find a cheaper option
- **B.** From the client's value and the real cost of serving each company, with limits that cover it
- **C.** From the hours the build took, multiplied by an hourly rate, with nothing added for running costs
- **D.** Leave the price out for now, as the client should suggest one after seeing the demo

**12.** What should the capstone's architecture diagram show? *Choose one.*

- **A.** The Worker, each store and what it holds, the tenant boundary, sign-in and the fallbacks
- **B.** The folder tree of the project, with each source file and the tests that cover each one
- **C.** Only the parts the client will see: Claude, ChatGPT and the widgets that appear in them
- **D.** Every Cloudflare product, including ones the capstone doesn't use, to show the options

**13.** A requirement says, "Reorders over a set amount need a manager's approval, which may take days." Which piece fits? *Choose one.*

- **A.** A Queue, with a consumer that retries the reorder every hour until a manager approves it
- **B.** A Durable Object holding the reorder in memory until a manager approves
- **C.** One long tool call that waits for the manager to reply in the chat before placing the order
- **D.** A Workflow whose step waits for the approval event and re-checks the approver first

**14.** Two clerks scan stock for the same item at the same moment, and the count must stay right. Stock levels are business records. Which design fits? *Choose one.*

- **A.** A Durable Object per warehouse as the only copy of the stock, never written to Neon
- **B.** Workers KV with one key per item, so every copy of the Worker can read the count quickly
- **C.** Change the count in Neon inside a transaction, so that concurrent scans apply in order
- **D.** A counter in the Worker's memory, written to Neon once every minute

**15.** The client asks for a tool that lets the model run any SQL, for ad hoc questions. What should the student offer? *Choose one.*

- **A.** The SQL tool, connected as the owner role, so that every question the client has can be answered
- **B.** Fixed, parameterized read tools for the questions they ask, plus a skill to combine them
- **C.** The SQL tool, with a list of banned words such as `DROP` and `DELETE` that it refuses to run
- **D.** The SQL tool, but only for admins, as they can be trusted with any query they choose to run

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. B.** The capstone grades judgment: extras earn their place only with a client need. (A) and (D) reward volume, and (C) misreads the rubric. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/)

**2. C.** When the product answers from documents, cited search becomes core. (A), (B) and (D) don't address grounded answers. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/)

**3. A.** Small per-user state that must be consistent fits a Durable Object. (B) can lose a change between messages, (C) and (D) are for jobs and background work. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**4. D.** Plan a fallback for an extension a client doesn't support. (A) moves the problem onto the client's customers, (B) keeps the work inside one long call, and (C) still holds one request open for the whole report. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/)

**5. A.** A useful eval records expected and actual results per prompt, per client. (B) counts failures without saying which, (C) covers only one client and leaves out the expected screen, and (D) records results with nothing to compare them against. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**6. B.** The tenant router hides the tier from the tools. (A) makes every tool choose the schema, (C) multiplies code, and (D) keeps shared tables, which doesn't meet the requirement. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/)

**7. C.** Acceptance tests and their results let the client check the work against what it asked for. (A) describes the build without proving it, (B) shows a demo but not the client's own criteria, and (D) belongs in NOTES.md, if anywhere. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**8. D.** Compacting replaces the history with a summary you can steer, and decisions written to a file survive any session. (A) is wrong because `/clear` starts over with no summary, (B) is wrong because the window is finite, and (C) refills the context with the same problem. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/)

**9. D.** Each extra is justified by need, cost and fallback, or its absence explained in a line. (A) designs the feature without justifying it, (B) copies material the grader already has, and (C) gives the cost alone, without the need or a fallback. *Domain 8, Tools and MCP (8.3 Capability Mechanism Selection). Read:* [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/)

**10. A.** Every lookup is scoped to the caller's company, and a foreign row looks missing. (B) trusts the model, (C) leaks, and (D) checks status, not ownership. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**11. B.** A price must cover what each company costs to serve and reflect the value, and plan limits keep the costs in check. (A) ignores costs and value, (C) ignores running costs, and (D) skips a required part of the handover. *Domain 5, Model Selection and Optimization (5.3 Cost Diagnosis and Optimization). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**12. A.** The diagram explains how the product works and where each company's data lives, for the client and the grader. (B) shows the code layout, not the architecture, (C) hides the server, and (D) adds noise. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**13. D.** One job with ordered steps and a long wait is what Workflows are for. (A) is for many independent messages, not waiting for a decision, (B) is for small consistent state, and memory isn't where waiting work belongs, and (C) times out. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/)

**14. C.** Stock levels are business records, so they belong in Neon, where transactions keep concurrent changes correct. (A) makes a Durable Object the business database, which it isn't, (B) can lose a change, since KV is eventually consistent, and (D) keeps state in memory. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.1 Why move the data out of the code?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/why-a-database-now/)

**15. B.** Fixed SQL with parameters keeps the model to queries someone wrote and reviewed. (A) gives the model full power, (C) relies on a filter that is easy to get around, and (D) still lets any text become a query. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-21-capstone-mcp-app/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: at least two sample companies (plus a dedicated-database company if you chose the enterprise tier), and the cross-tenant suite proves they never see each other's data
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Every Core row is implemented, and at least two Extra rows, each justified in NOTES.md (with a fallback where a client doesn't support an extension yet)
- [ ] NOTES.md has the architecture, evaluation results, setup steps, demo script and price
- [ ] CLIENT.md has the discovery notes, proposal, price, demo feedback and acceptance test results
- [ ] Project defence recorded (up to ten minutes: it works, one tool end to end, one tenant-isolation decision, one change you made; see [SUBMITTING.md](../SUBMITTING.md#10-defend-your-project)) and its link added to this step's NOTES.md
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing at least three different screens chosen from intent in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] A demo video of up to three minutes is recorded, and its link is in NOTES.md
- [ ] **Required reading:** you read [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/) and the three pages after it, and `NOTES.md` says in a short paragraph which service you would sell first, to whom, and at what price per result
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-21-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview)
- [Extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)
- [Cloudflare: Model Context Protocol](https://developers.cloudflare.com/agents/model-context-protocol/)
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/), [Queues](https://developers.cloudflare.com/queues/) and [Workflows](https://developers.cloudflare.com/workflows/)

---

← [Step 20: Billing and Distribution: Charging for Your Server and Listing It](../step-20-billing-and-distribution/) · [Roadmap](../README.md#roadmap) · [Step 22: Know the Exam](../step-22-know-the-exam/) →
