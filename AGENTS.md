# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, Cursor and others) working in this repository. Read it before making changes. Where it conflicts with a direct instruction from a maintainer, the maintainer wins.

## What this repo is

**Build and Sell MCP Apps: The CCDV-F Bootcamp Part I** (repo `learn-mcp`) is a hands-on bootcamp that teaches developers to build **remote MCP servers** in small, incremental steps. It is a companion to [The AI Agent Factory, Second Edition](https://agentfactory.panaversity.org/) by Panaversity.

- **Name:** call this program a **bootcamp** ("The CCDV-F Bootcamp Part I"; its sequel on self-improving AI Workers is "Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II"), not a course, workbook or lab. "Lab" is reserved for the book's in-chapter exercises (for example Lab 20b). Use "repo" only for the Git repository itself (forking, the repo root, files).
- **Teaching principle: learn by building.** This bootcamp teaches a hands-on way of learning. The book gives the concepts, and the bootcamp is where learners practise them. Every step must end with something the learner builds, deploys and tests themselves in Claude (and ChatGPT). Don't add steps or sections that are only reading or explanation; link the book for theory and keep the step focused on building.
- **Aim: self-directed learners.** Beyond the skills and the exam, the aim is learners who take responsibility for their own learning: curious, reflective and persevering, driven by passion and purpose (the Self-Directed Learner outcome in Singapore MOE's [Desired Outcomes of Education](https://www.moe.gov.sg/education-in-sg/desired-outcomes); the book's version is [Take charge of your own learning](https://agentfactory.panaversity.org/how-to-use-this-book/#take-charge-of-your-own-learning)). Keep `docs/take-charge-of-your-own-learning.md` (the learner-facing guide, the same in all four programs apart from each one's examples) and the README's short "Take charge of your own learning" section that links it, and keep the **Reflection** item (what I learned, what was hard and how I got past it, what I will learn next on my own) as the last item before the tag in every step's submission checklist, including new steps. Write steps that leave the learner to decide, check and explain, rather than hand them a finished answer to copy.
- **Desired outcomes.** The book and all four programs share four desired outcomes, modelled on Singapore MOE's Desired Outcomes of Education: a self-directed learner, a confident AI-native professional, a builder who contributes, and a responsible steward of AI. They are in `docs/desired-outcomes.md` (with how this program builds each one and a stage table of all five stages) and, word for word, in the book's [The outcomes this book aims for](https://agentfactory.panaversity.org/how-to-use-this-book/#the-outcomes-this-book-aims-for); change them everywhere together. Every new step should serve at least one outcome, and its evidence should show it.
- **Learning framework (PALF).** The book and every program teach with the Panaversity AI Learning Framework (PALF): Read, Build, Defend, Panaversity's framework for learning in the AI era: the book at home for understanding, the steps (in a class or alone, in the learner's fork) for skill, and defences, reasoning with AI closed and grading against the public rubric for proof. Classes are built on the steps, not on the book's chapters (a flipped classroom). It is in `docs/ai-learning-framework.md`, linked from the README's "How you learn" section and the Student Guide, and in the book's [The Panaversity AI Learning Framework](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend); change them together, and keep the page's step numbers, defences and gates in sync when steps change.
- **North star:** *Generative UI + MCP*. Apps are built around user intent rather than navigation. The model decides which interface to show at runtime, and the MCP server supplies the tools, data, skills and governance behind it.
- **Why it exists:** this bootcamp is hands-on preparation for the CCDV-F exam (Claude Certified Developer: Foundations) and its Panaversity mirror, PCDV-F, and for monetizing these skills in the international market. It is part of [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan) in the book. The book teaches two products, MCP Apps and self-improving AI Workers, and **this bootcamp covers MCP Apps only**, so keep AI Worker topics out; they belong in Part II. Learners should come away able to build MCP servers and apps for paying international clients, as FDEs or for their own startups, and ready for CCDV-F. Favour realistic, client-ready examples over toy ones.
- **Companion book:** this bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Each step's `## Learn first` section links the book lessons (URL pattern `https://agentfactory.panaversity.org/building-ai-workers/<chapter>/<lesson>/`). The book is updated continuously, so check that links still resolve when you edit a step, and keep the step and the book consistent.
- **Book edition:** link only to the current (second) edition at `agentfactory.panaversity.org`. **Never use or link `agentfactory1.panaversity.org`**, which is the deprecated first edition, and never link a page that redirects there (old `/docs/...` paths do). Check that every book link loads directly before adding it.
- **Book chapters:** the bootcamp draws only on **chapters 12 to 20** of the book. `Learn first` links must come from those chapters. Where they don't cover a technology (for example Durable Objects, Queues, Workflows or the Events extension), say so in a note and link the official docs instead. Links in the root README that aren't lessons (the PCAO-F appendix, the FDE plan, the certification roadmaps) may stay. The exam-preparation steps 22 to 24 may also link the book's exam pages (the [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/)), the FDE plan and Anthropic's CCDV-F exam guide in `Learn first`.
- **Audience:** learners who have already passed PCAO-F (Panaversity Certified Associate: Foundations) and now prepare for CCDV-F (and its Panaversity mirror, PCDV-F), and who follow the steps in a Claude project (see **How learners work** below). Write instructions for that workflow, and mention the **Code** tab of Claude Desktop, and the `claude` CLI, only as fallbacks. Every change should make the bootcamp easier to follow, not just make the code work.
- **Status:** every step is ready to build, which means its learning instructions are complete. It does not mean a reference implementation has been independently built and tested, so never claim that (the roadmap's **Instructions** column says "Ready to build" for this reason). Each step folder has a README (what to build, the book lessons, the prompts and the submission checklist) and **no starter or solution code**: learners write the code themselves, with Claude, in their own fork, and submit it. Don't add solution code to this repo, and don't describe the code as "coming soon".
- **How learners work (workflow standard):** the Panaversity AI Method (book: How the Panaversity team works), local first, with a human in the loop. Learners clone their fork locally with GitHub Desktop, create a Claude project, add the local folder and their GitHub fork to it, and work in the project's threads by default. Claude edits files and runs commands locally, and is told never to commit or push. The learner reviews, commits, tags and pushes in GitHub Desktop, and opens any pull request in GitHub Desktop or on github.com, only inside their own fork. For long-running work while their computer is off, they start a cloud session on their GitHub fork and review its branch themselves. Because a rule in a prompt is not a permission, the README also tells learners to give Claude least access (routine step commands under narrow permissions, anything sensitive or irreversible approved by hand, never a `git push`), use bootcamp-only Cloudflare, Neon and Stripe (test mode) accounts, and keep production credentials off the machine they build on. Before committing a step, learners run its tests and checklist, improve in graded rounds (the Dr. Gilsdorf method, where a failed test always outweighs a grade, and the second AI's review is best done by opening the same folder in Codex, review only, or else from a zip Claude makes for ChatGPT on the web) and commit by hand. The root README's "How we work" section and `docs/panaversity-ai-method.md` are the learner-facing versions; keep all three in sync, and keep the method page matching the book's [How the Panaversity team works](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/) page.

## Target clients

- **Primary testing:** claude.ai and Claude Desktop.
- **Must also work in:** ChatGPT, connected as a custom MCP server in **ChatGPT Plugins** (formerly called developer mode).
- **Out of scope:** anything that needs a self-hosted chat front end, such as AG-UI, CopilotKit or A2UI renderers. Don't add these.

To stay portable, **use only standard MCP and MCP Apps APIs** (`@modelcontextprotocol/ext-apps`). Don't use client-specific APIs (for example ChatGPT-only `window.openai` calls or Claude-only behaviour) unless a step explicitly teaches the difference, and even then keep a standard fallback.

The Skills over MCP, Tasks and Events extensions stay in the roadmap even where client support is still rolling out. Don't remove those steps. Note the support status in the step instead.

## Tech stack

| Area | Choice |
| --- | --- |
| Language | TypeScript (strict mode), the default language everywhere: the work is harness engineering, not model engineering (`docs/why-typescript-and-workers.md`). Don't add Python code to a step |
| TypeScript tooling | TypeScript 7 for type-checking only (`noEmit`), while the Cloudflare CLI (`cf` 1.0) builds the code with Cloudflare's Vite plugin 2.0. Each step is configured in a typed `cloudflare.config.ts`, not `wrangler.jsonc`. Types come from `cf workers types` (a `typecheck` script runs `cf workers types && tsc`, with `.cloudflare/types` in the tsconfig `include`), with `@types/node` installed and the tsconfig using `moduleResolution: "bundler"` and `isolatedModules`. Each step sets `compatibilityDate` to the day it is created, in UTC (a local date ahead of UTC is rejected), and adds no `nodejs_compat` flag, because Node.js compatibility is on by default from 2026-08-04 |
| Schemas and validation | Zod 4: one schema for every tool input, output and structured result, giving the TypeScript type, the runtime check and the JSON Schema. No second validation library |
| Development | Claude in a Claude project (threads) on the learner's local clone; the Code tab of Claude Desktop as a fallback |
| Git and GitHub | GitHub Desktop for the learner's own Git work (clone, diff, commit, tag, push, sync). Claude may read git status and diffs, but never commits or pushes |
| Hosting | Cloudflare Workers, deployed with the Cloudflare CLI (`cf` 1.0, generally available since 2026-12-08 and Cloudflare's recommended default). It replaces Wrangler in every step; a step still on `wrangler.jsonc` is converted with `cf migrate` (see **Copying a step**) |
| MCP transport | Streamable HTTP at `/mcp` |
| MCP server | Cloudflare's stateless `createMcpHandler` (`agents/mcp/server`) with MCP SDK v2 (the `@modelcontextprotocol/server` package, at the version your `agents` release lists as a peer dependency; never `@modelcontextprotocol/sdk`, which is v1), created once at module level. Never the deprecated `McpAgent` class |
| Search by meaning | pgvector on Neon in the same tables and under the same row-level security, `bge-m3` embeddings on Workers AI (`@cf/baai/bge-m3`, 1,024 dimensions) via the `AI` binding, from step 8 on. No separate vector database |
| Tenancy | Shared tables with row-level security by default, dedicated Neon databases for an enterprise tier, one tenant context per request (step 7) |
| Auth | Better Auth (OAuth), from step 4 on, with the organization plugin for companies (tenants) and roles. Chosen because it supports single sign-on through its open-source `@better-auth/sso` plugin (OIDC and SAML), which enterprise clients expect |
| Notes store | Cloudflare Workers KV, for the notes example in steps 2 to 4 |
| Auth database | Cloudflare D1, used only for auth data |
| Business database | Neon serverless Postgres, from step 5 on (Hyperdrive and row-level security from step 6) |
| UI | MCP Apps widgets built with React, from step 9 on |
| Per-user state | Cloudflare Durable Objects, from step 11 on |
| Background work | Cloudflare Queues, from step 12 on |
| Durable jobs | Cloudflare Workflows, from step 13 on (also the engine behind MCP Tasks in step 14) |
| Tests | Vitest with Cloudflare's Vitest plugin (`@cloudflare/vitest-plugin`, reading `cloudflare.config.ts` through `config: true`; the old name `@cloudflare/vitest-pool-workers` no longer gets updates), so tests run in the Workers runtime |
| Evals | An automated eval script through the Claude API's MCP connector, from step 17 on, plus a manual pass in each client |
| Payments | Stripe in test mode, step 20 |

Don't introduce another language, host, auth library or database without a maintainer asking for it. `docs/agent-factory-stack.md` explains this stack to learners (as "the Agent Factory Stack", a recommended default rather than an industry standard); keep its step mapping, and the step numbers in its diagrams (`assets/src/diagram-agent-factory-stack-*.svg`), in sync with this table and the steps.

## Repository layout

```
.
├── AGENTS.md                 # this file
├── CLAUDE.md                 # imports AGENTS.md, because Claude project threads read CLAUDE.md
├── README.md                 # bootcamp overview and roadmap
├── SUBMITTING.md             # how students fork, tag and submit
├── RANKING.md                # public ranking of graded forks (rank, name, grade out of 1000, date graded; no fork links or deduction reasons), updated after each grading
├── LICENSE                   # MIT
├── .gitignore                # keeps node_modules, .cloudflare, .wrangler and .dev.vars out of forks
├── .claude/skills/           # vendored Anthropic mcp-server-dev skills (do not edit)
├── assets/                  # README hero images and the Agent Factory Stack diagrams (rendered at 2x from assets/src/*.svg), and step diagrams, all as light and dark PNGs
├── docs/                     # student guides: fde-hackathon.md (the hackathon announcement), becoming-an-fde.md (How to Become a Forward Deployed Engineer: adapted with permission from Muhammad Usman Akbar's seminar, credited at the top, rewritten so every build choice is the Agent Factory Stack and each idea maps to a step; outside numbers are cited as the sources' claims; keep its step mappings in sync when steps change), panaversity-ai-method.md (the five-step method mapped to the bootcamp, linked from the README and every step's `## Build it with Claude Code`), desired-outcomes.md (the four shared outcomes and this program's stage), ai-learning-framework.md (the Panaversity AI Learning Framework: Read, Build, Defend, for this program), take-charge-of-your-own-learning.md (how to be a self-directed learner, linked from the README, the method page and every step's Reflection item), agent-factory-stack.md, cloudflare-cli-with-your-agent.md (Let Claude Run the Cloudflare CLI: Claude runs every cf command and the learner approves and questions it, with agent rules for Claude, Codex and OpenCode and prompts that teach each command), quratulain-zero-cost-ai-workflow.md (the Quratulain Zero-Cost AI Workflow, credited to Quratulain Bilal, the first learner to complete this bootcamp: how to do the work for $0 of new spending, written for this program only: it covers how to reach zero cost here and never mentions the other Panaversity programs), why-typescript-and-workers.md, workers-vs-cloud-run.md, affordable-agentic-ai.md, costs-and-cleanup.md, ccdv-f-skills-map.md, student-guide.md (the Student Guide for learners taking the bootcamp in a class: 15 classes mapped to the steps, with objectives, deliverables, in-class and at-home work, and the reading for the next class; its diagrams are assets/class-*-light/-dark.png from assets/src/class-*.svg. It is kept in sync with a Claude doc of the same name and an instructor-only Instructor Guide; it must never link instructor material or slide decks. When steps change, update the affected classes)
└── step-NN-<name>/           # one folder per step
    └── README.md             # what to build, Claude Code prompts, practice questions, references (no solution code)
                              # step-24-timed-practice/ also holds mock/ and mock-b/ (questions.md, answers.md)
```

### Step folders

- Name them `step-NN-<descriptive-name>`: a two-digit number plus a short kebab-case name (e.g. `step-01-hello-world`). Never rename an existing step folder without asking, because the README links and the book reference these paths.
- The current steps are:
  0. `step-00-readiness-check` (titled "Step 00: Are You Ready? Readiness Check"): a short self-check (Git and GitHub, terminal, reading TypeScript, HTTP and JSON, SQL basics, secrets, working with Claude in a Claude project) with a test per skill, so learners can test out. Not graded and not counted in the 21 build steps (steps 1 to 21; steps 22 to 24 prepare for the exam); it ends with the learner's fork set up and a `NOTES.md` of results, and it points to book lessons (chapters 12 to 20) and official docs rather than teaching the skills itself. Keep it short and don't grow it into a module
  1. `step-01-hello-world`: minimal remote MCP server on Cloudflare
  2. `step-02-tool-design`: designing good tools
  3. `step-03-resources-and-prompts`: resources and prompts, the other two MCP primitives
  4. `step-04-auth`: Better Auth + D1, with companies (tenants) and roles through the organization plugin
  5. `step-05-relational-databases`: the server connects to Neon; relational design, SQL and 1NF to 3NF, with read-only schema tools
  6. `step-06-neon-production`: production data tools: Hyperdrive, paginated and transactional tools, row-level security
  7. `step-07-multi-tenancy`: multi-tenant architecture: isolation models, tenant context, shared and dedicated databases, tenant-scoped helpers, cross-tenant tests
  8. `step-08-semantic-search-pgvector`: search by meaning with pgvector on Neon: passages, bge-m3 embeddings on Workers AI, tenant-scoped search that cites or abstains, a retrieval question set in CI
  9. `step-09-generative-ui-mcp-apps`: React widgets via MCP Apps
  10. `step-10-skills-over-mcp`: Skills over MCP: a shared skill plus per-company skills
  11. `step-11-durable-objects`: per-user state (draft orders, rate limits) with Durable Objects
  12. `step-12-queues`: background bulk imports with Queues
  13. `step-13-cloudflare-workflows`: durable jobs with Cloudflare Workflows
  14. `step-14-tasks`: long-running work with Tasks, backed by the step 13 Workflow
  15. `step-15-events`: Events
  16. `step-16-security-hardening`: threat model and hardening (tokens, least privilege, elicitation confirmations, injection, secrets, audit)
  17. `step-17-testing-and-observability`: tests in the Workers runtime, evals, logs and traces
  18. `step-18-deploy-and-test`: production deploy and cross-client testing
  19. `step-19-generative-ui-dashboard`: intent-driven sales dashboard (generative UI)
  20. `step-20-billing-and-distribution`: Stripe plans, usage limits, and directory listing
  21. `step-21-capstone-mcp-app`: capstone, a complete client-ready MCP app built from a required core plus justified extras
  22. `step-22-know-the-exam`: exam preparation: the Connector Exam and CCDV-F, the blueprint mapped to the learner's fork, a TypeScript scorer for the practice questions, and a first timed sitting of the book's Connector sample exam
  23. `step-23-revise-weak-domains`: exam preparation: a revision plan by objective, fault drills planted by Claude on a throwaway `drill/<objective>` branch of the learner's own server and diagnosed without AI, Domain 3 drills in Claude Code, one gap from the guide's "How to Prepare" list built, and a pace drill
  24. `step-24-timed-practice`: exam preparation: the sample exam's readiness gate (two sittings in a row at 85 percent or better, no domain below 75 percent), two fixed 70-question mocks in `mock/` and `mock-b/`, and a booking decision
- **Exam-preparation steps (22 to 24).** These come after the capstone and prepare learners for PCDV-F Exam 3 (the Connector Exam) in the CCDV-F 1.1 style. They add no code to the MCP server, create no Worker, branch or database, and are graded pass or fail on the evidence in their `work/` folders, outside the hackathon. They still keep learners building: a scorer with tests, fault drills on the learner's own server, a guide gap built. Keep them out of the step-copy chain, and never let a prompt open the mocks or a sample exam question.
- **Every step from 1 to 21 builds on the remote MCP server.** Each step adds to the same deployed server and is tested through it in Claude and ChatGPT. No standalone exercises: database design, SQL, background jobs and everything else are learned by building them into the server and exposing them through its tools.
- **Each step is self-contained and starts from a copy of the previous step's code.** Never import code across step folders. A learner must be able to `cd` into any step and run it on its own.
- Each step has its own `package.json`, `cloudflare.config.ts`, `tsconfig.json` and lockfile. There is no root workspace.
- **The client: Stockroom.** Every step is framed as work for one fictional client, **Stockroom**, a startup that sells AI-native back-office software to small distributors and retailers (its customers are the tenants), with the learner as its FDE. Steps 1 to 20 build Stockroom's sales assistant, and the step 21 capstone builds its next product, Stockroom Inventory. Each step README has a one- or two-sentence `> 🏬 **Stockroom's ask:**` blockquote right after the summary paragraph, giving the business reason for the step. Keep it when editing a step, keep it a light touch (no extra sections), and keep it consistent with the root README's "Your client: Stockroom" section.
- Keep the running example consistent: a notes server stored in Workers KV (steps 2 to 4, per-user from step 4) that grows into a sales-data server on Neon (step 5 onward) and ends in the generative UI dashboard (step 19). The step 21 capstone is a new product (Stockroom Inventory by default) built from a required core plus at least two extras the student justifies; keep its requirements table (with its Core or extra column) in sync when a step is added or removed. Never keep data in a Worker's memory between requests (book lesson 17.4).
- Each of steps 1 to 21 deploys as its own Worker named `learn-mcp-step-NN` (e.g. `learn-mcp-step-03`), so earlier steps stay live while they are graded.
- **One Neon branch per step.** From step 5, each step uses its own Neon branch (`step-NN`), created from the previous step's branch when the step is copied (steps 6 to 20, see **Copying a step**), so a later migration never breaks an earlier step that is still being graded. The capstone (step 21) starts a new Neon project or branch.
- Each step's first Claude Code prompt copies the previous step's code into the new folder by pointing to **Copying a step** below. Keep that prompt short and keep the rules in that one section, not in each step.
- Prompts must never ask Claude to write or edit a step's `README.md`. Learner write-ups go in `NOTES.md` in the step folder.

### Copying a step

Steps 2 to 20 start by copying the previous step. When a learner asks for that, do all of this, and list the plan before creating anything:

- Copy only source and config files. Skip the bootcamp's `README.md` (it must not change), `NOTES.md`, `node_modules/`, `.cloudflare/`, `.wrangler/`, `dist/` and `.dev.vars`.
- If the previous step still has a `wrangler.jsonc` (it was built before the bootcamp moved to the Cloudflare CLI), convert the copy: the learner commits the plain copy in GitHub Desktop first, because `cf migrate` refuses to run while `git status` shows any change. Then run `cf migrate --dry-run`, then `cf migrate`, and resolve every item it lists: Durable Object `migrations` become `exports.durableObject({ storage: "sqlite" })` entries, Workflow bindings are added by hand with `exports.workflow()` and `bindings.workflow()`, and D1 migration folders move to `--dir` on `cf d1 migrations apply` ([Migrate a Wrangler project](https://developers.cloudflare.com/cf/wrangler/migrate/)). Update the `package.json` scripts from `wrangler` to `cf`, and delete `wrangler.jsonc` once nothing runs Wrangler. `cf migrate` keeps Wrangler's bundler for a plain Worker, so then move the step to Cloudflare's Vite plugin (a `vite.config.ts`, as the step 01 scaffold has), remove `wrangler` from its devDependencies, and confirm the typecheck and tests still pass, so every step builds the same way.
- Change the old step number to the new one everywhere it appears: the Worker name (`learn-mcp-step-NN`) in `cloudflare.config.ts`, `package.json`, the server name in the code, `BETTER_AUTH_URL`, and queue and Workflow names. The step then deploys beside the earlier ones, and none of its resources is shared with them (a queue has one consumer, so a shared queue name lets a later step take an earlier step's messages).
- Give the step its own resources, never the previous step's:
  - Steps 3 and 4: a new KV namespace for the notes (`learn-mcp-step-NN-notes`).
  - From step 5: a new D1 sign-in database (`learn-mcp-step-NN-auth`) with the auth migrations applied, and a fresh `.dev.vars` from `.dev.vars.example` with a newly generated `BETTER_AUTH_SECRET`. If the account already has the free plan's 10 D1 databases, stop and show the options in `docs/costs-and-cleanup.md`.
  - From step 6: a Neon branch `step-NN` from the previous step's branch, with any new migrations applied. Step 6 points a temporary `DATABASE_URL` secret at it until the server moves to Hyperdrive, then deletes that secret.
  - From step 7: a new Hyperdrive config (query caching off) for the new branch and for each dedicated company's database. Its request holds a database password, so write `hyperdrive.json` without it and give the learner the `npx cf hyperdrive create` command to run in their own terminal (`docs/cloudflare-cli-with-your-agent.md`, Hyperdrive section). The Worker reaches Neon only through Hyperdrive and holds no connection string; only the migration scripts use the owner's connection string, from a git-ignored file.
- Set `compatibilityDate` to today's date in UTC.
- Run `npm install`, then confirm the typecheck and tests pass.

## Multi-tenancy

Multi-tenancy is a first-class theme of this bootcamp, because the servers learners build for clients serve many companies. Keep these rules in every step:

- **Where the tenant comes from.** The company (`orgId`), user, role and tier are resolved once per request by step 7's tenant module. The company comes only from the verified token, chosen when the user connects; there is no switch-company tool. Membership and role are re-checked against the database on every request, so removal or demotion takes effect on the next call. No tool, resource or prompt ever takes a company or user ID as input.
- **Data.** Every business row carries `org_id`. Shared-tier companies use shared tables with row-level security, set per transaction (step 6); enterprise companies may get a dedicated Neon database behind the tenant router (step 7). Tools never know which tier they use, and migrations run across every tenant database.
- **Names.** KV keys, Durable Object names, cache entries and log fields start with the company (`org:<orgId>:...`), built with the tenant helpers.
- **Background work.** Every queue message, Workflow run, task and event carries the tenant envelope (`orgId`, `userId`, `requestId`), and the handler re-checks it before touching data.
- **Authority at run time.** Background work can run long after the request that started it, and the user may have been removed or demoted since. So a handler acting for a user re-checks that user's current membership and role in the database right before each consequential action (a write, a send, a payment, an approval), never trusting the role captured when the work began. If the right is gone, it stops, records a clear reason and does nothing. Work that runs with no person behind it (a scheduled job) runs under its own service identity with the least scope it needs (book lesson 20.14), and the audit log says so. Steps 12 to 16 test a removal and a demotion mid-run.
- **Skills and caching.** Per-company skills (step 10) are listed and served only to that company, and any list or read result that depends on the caller is returned with `cacheScope: "private"`, so no shared cache hands one company's answer to another.
- **Confirmations.** An elicitation's `requestState` is sealed and bound to the company and user who started the call, and a retry from anyone else is refused.
- **Per-company config, sign-in and billing.** Settings and limits are per company (cached in KV), SSO providers are linked to a company's organization, and plans and usage are counted per company (step 20).
- **Proof.** From step 7, every step keeps a cross-tenant test suite passing, and every step README from step 8 on has a `Tenant isolation:` item in its submission checklist. A cross-tenant leak fails a step outright (see the rubric in `SUBMITTING.md`).

## Working in a step

Run commands from inside the step folder, not the repo root. The steps will typically use:

```bash
cd step-NN-<name>
npm install
npm run dev          # local Worker (cf dev)
npm test             # tests, once a step has them
npm run deploy       # cf deploy
```

If a step's `package.json` defines different scripts, follow that file. When you create a step, provide `dev`, `test`, `deploy` and (from step 9) `build:widgets` scripts so the commands stay the same across steps.

- **The agent runs the Cloudflare CLI, the learner doesn't.** Learners never type `cf` or `wrangler` commands: step prompts ask Claude (or Codex or OpenCode) to run them, and the learner approves each one and asks Claude to explain it. The one exception is a secret value: Claude writes the `cf workers secrets update <NAME>` command, and the learner runs it in their own terminal and pastes the value at its prompt, so no key enters a chat. Browser approvals and dashboard deletions are also by hand. `docs/cloudflare-cli-with-your-agent.md` is the learner-facing guide (agent setup for Claude, Codex and OpenCode, and prompts that teach each command); keep new steps consistent with it.
- **Local testing:** use the MCP Inspector against the local `/mcp` endpoint before deploying.
- **Secrets:** use `cf workers secrets update <NAME>` (Wrangler's `secret put`), run by the learner in their own terminal, for deployed values and `.dev.vars` for local values. Never commit secrets, `.dev.vars`, connection strings or tokens. Commit a `.dev.vars.example` with placeholder values instead.
- **Databases:** D1 migrations go through `cf d1 migrations apply <database-id>`, which takes the database ID, not its name, and writes to the **remote** database unless you add `--local` (Wrangler defaulted to local), so apply them with `--local` first. Neon schema changes go through migration files committed in the step. Never run destructive SQL against a shared database without asking.
- **Deploying:** only deploy when asked. A deploy publishes a public URL.

## Coding conventions

- TypeScript in strict mode, ES modules, `async`/`await`. No `any` without a comment explaining why.
- Validate every tool input with a Zod 4 schema, and keep input schemas tight: required fields, enums, length limits. Wrap every input and output schema in `z.object(...)`: SDK v2 deprecates passing a bare shape such as `{ name: z.string() }`.
- Treat tool names, descriptions and schemas as prompts. They are written for the model, so make them clear and specific.
- Return structured content alongside a short text summary.
- Set tool annotations correctly (`readOnlyHint`, `destructiveHint`, etc.).
- Return clear, recoverable errors rather than throwing opaque ones.
- Ask before anything costly or irreversible. Destructive tools and actions that spend money confirm with the user through elicitation (form mode for a confirmation, URL mode for payment or anything sensitive), using the stateless `input_required` pattern with a `requestState` sealed by HMAC and bound to company, user, tool, arguments and an expiry, plus a plain two-call fallback for clients without elicitation (steps 16 and 20).
- Follow the 2026-07-28 spec (the next release is planned for March 2027; when it ships, review the steps against its changelog). Don't use what it removed (protocol sessions, the `initialize` handshake) or deprecated (Sampling, Roots, the Logging feature, the HTTP+SSE transport), even when older tutorials show them: use OpenTelemetry for logs and traces, and prefer Client ID Metadata Documents over Dynamic Client Registration. Prompts are still in the spec but rarely used, so teach skills (step 10) for reusable procedures and keep prompts to step 3.
- Durable Objects, Queues and Workflows are part of the MCP server: define and bind them in the same Worker that serves `/mcp`, and drive them from MCP tools (and through Tasks from step 14). Never run long work inside a single tool call or keep state in memory. Pick the store or runtime by the job:
  - **Workers KV**: small, read-mostly data that can be up to a minute stale (the notes in steps 2 to 4, config, caches).
  - **D1**: auth data only.
  - **Neon**: business records, the source of truth, with row-level security forced on every business table: `USING` and `WITH CHECK` on `current_setting('app.tenant_id', true)`, the company set per transaction with `set_config(..., $1, true)` through one helper, a connector role without `BYPASSRLS`, the company in every key, and Hyperdrive query caching off (book chapter 19).
  - **pgvector** (step 8 on): passages and embeddings in Neon under the same policies. Search tools cite document and line, abstain below a threshold, and are measured by a retrieval question set in CI.
  - **Durable Objects** (step 11 on): small per-key state that must be strongly consistent, such as drafts, rate limits, quotas, live sessions and subscriptions. Name each object with the tenant helper from the verified company and user IDs (`org:<orgId>:user:<userId>`), or from the company ID alone for company-wide state, never from tool input. Not a business database.
  - **Queues** (step 12 on): many independent pieces of background work or fan-out. Delivery is at least once, so every consumer write must be idempotent, with a dead-letter queue for repeated failures.
  - **Workflows** (step 13 on): one job with ordered steps, waits (`step.sleep`, `step.waitForEvent`), per-step retries and a status the model can check.
- Scope every data access to the authenticated user and their company (from step 4 onward). Business rows in Neon carry an `org_id`, and row-level security enforces it per transaction from step 6.
- **Architecture is the control.** When coding agents write most of the code, nobody reads every line, so the learner governs the shape of the server instead (book lesson 15.10). From step 17, each step keeps an `ARCHITECTURE.md` of the server's boundaries (for example, only the tenant module opens a transaction or sets the tenant; tools never import the database driver) and a `scripts/check-architecture.sh` that CI runs and that fails any change crossing one. Never change a rule and the code it governs in the same change.
- Keep responses small enough for a model's context: paginate and summarize.
- Widgets (step 9+) are React, bundled into self-contained `ui://` resources. Respect host theming and keep payloads small.
- Prefer clarity over cleverness. This is teaching code, so a learner should be able to read every file. Add short comments that explain *why*, not *what*.
- Keep dependencies minimal and pin versions in each step.

## Bundled skills

`.claude/skills/` contains Anthropic's `mcp-server-dev` skills, vendored unchanged under Apache 2.0:

- `build-mcp-server`: the entry point for deployment model, tool design, auth and references.
- `build-mcp-app`: MCP Apps widgets, iframe sandbox and payload budgeting.
- `build-mcpb`: packaging local servers as bundles. This bootcamp mostly builds remote servers, so it is rarely needed.

Use these skills when building steps. **Don't edit the vendored files.** Note that the vendored `build-mcp-server` Cloudflare reference (`references/deploy-cloudflare-workers.md`, last verified upstream 2026-03) still shows the deprecated `McpAgent` class and Wrangler rather than `cf`. This bootcamp uses `createMcpHandler` instead, and the step prompts say so explicitly; keep them that way until upstream catches up. The skills also show SDK v1 and features the 2026-07-28 spec removed or deprecated (`initialize`, Sampling). **Where a skill and a step prompt disagree, follow the step** (the root README tells learners the same). To update them, follow `.claude/skills/README.md`.

## Writing step READMEs

Every step's `README.md` follows the same structure, so keep it:

1. `# Step NN: <Title>`
2. A one-paragraph summary
3. `> 🏬 **Stockroom's ask:** …`, the business reason for the step in one or two sentences
4. An optional client-support note (for extensions still rolling out)
5. `## Learn first` (book lessons to study before the step, each with a one-line reason, then an **Official docs** list of deep links to the Cloudflare, Neon, Better Auth and MCP pages the step needs, each with a one-line reason)
6. `## Why this step matters`
7. `## Why this technology in an MCP server: <technology>` (bullets: **What it is**, **Why an MCP server uses it**, **What it solves**, **Alternatives**, then a one-line **In the Agent Factory Stack.** paragraph linking the relevant section of `docs/agent-factory-stack.md`)
8. `## What you will learn` (bullets)
9. `## What you will build`
10. `## Key concepts` (bold term, then a one-sentence definition)
11. `## Outline` (numbered)
12. `## Prerequisites` (link the previous step and the main README)
13. `## Build it with Claude Code` (a one-line `> 🧭` note linking `docs/panaversity-ai-method.md`, then numbered instructions, each followed by a copy-paste prompt in a ```` ```text ```` block)
14. `## Testing targets`
15. `## Practice questions` (see below)
16. `## Submission checklist`
17. `## References`
18. Footer navigation: previous step · Roadmap · next step

Steps 22 to 24 (exam preparation) leave out `## Why this technology in an MCP server`, add a `> ⏱️` time note and a `> 🧭` note that the step deploys nothing after Stockroom's ask, and keep every other section.

**Practice questions.** Every step from 1 to 24 has a `## Practice questions` section of scenario questions in the CCDV-F 1.1 style (fifteen in each of steps 1 to 21, enough to cover what the step teaches, and ten in each of steps 22 to 24): four options, one right answer, "*Choose one.*", and a `> 📝` note saying they aren't graded and add nothing to the submission checklist. The answers are collected at the end of the section, under `### Answers` in a `<details>` block, never next to their question. Each answer gives the letter, why each wrong option is wrong, the exam domain and objective (for example *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping)*, the format step 22's scorer parses), and a link to the book lesson (chapters 12 to 20) to read. Spread the right answers across A to D within each step, and don't let the options give the answer away: across a step or mock, the right answer should be the longest option no more than about a quarter of the time (and not the shortest much more often either), wrong options should be mistakes a learner could really make, not ones that argue against themselves, and "always", "never" or a two-part "X, and Y" shape shouldn't mark which options are wrong or right. The two mocks in `step-24-timed-practice/mock/` and `mock-b/` are fixed so scores can be compared: each has 70 questions in the Connector sample exam's domain counts (2, 16, 9, 10, 2, 5, 13 and 13 for domains 1 to 8), a domain table at the end of `answers.md`, and no question shared with the sample exam, the other mock or the practice questions. Claude wrote the questions; an expert check of the keys is still owed, so never describe them as verified. If you change a question, keep its domain and the mock's counts, and update the domain table.

Step 10 also has an optional, ungraded `## Check your progress: the Connector sample exam` section between its practice questions and its submission checklist: a first timed sitting of the book's PCDV-F Connector sample exam once every chapter from 12 to 20 has been built, which step 22 compares with its own sitting. It adds no checklist item.

Step 00 (the readiness check) is the other exception to this structure: it has the summary, Stockroom's ask, a `## How it works` section (the order of work and a study-time table), the seven checks (each with "You're ready if", a test and "If not, read"), then `## Why this step matters`, `## What you will build`, `## Prerequisites`, `## Build it with Claude Code`, `## Submission checklist`, `## References` and the footer.

Style:
- Write plain, friendly English for learners, in full sentences. Explain jargon the first time it appears.
- Prompts are written as the learner would type them to Claude Code. They are specific and self-contained, and they ask Claude to plan or explain before writing big changes.
- The first instruction in each step tells the learner to start a new thread for the step in their bootcamp's Claude project and to work inside the step folder. Don't give terminal-only keyboard shortcuts. Describe UI actions in the Claude app instead, generically where the projects UI may still change.
- **Tooling standard for Git:** learners do routine Git work (clone, read a diff, commit, tag, push, sync) in GitHub Desktop, beside Claude Code in Claude Desktop. Write those instructions as GitHub Desktop actions (for example, tag with **History**, right-click the commit, **Create Tag…**, then **Push origin**), with git commands at most as a collapsed command-line fallback. Prompts never ask Claude to commit or push; they end with the learner reviewing and committing in GitHub Desktop.
- Link to official docs (modelcontextprotocol.io, developers.cloudflare.com, better-auth.com/docs, neon.com/docs) rather than copying them. Prefer deep links to the exact page, and check each one loads.
- Steps carry no status banner. If a step is ever withdrawn or reworked, say so in the **Instructions** column of the roadmap table in the root `README.md`.

## Keeping things in sync

When you add, rename or reorder a step, update all of these together:
- the step folder name
- the roadmap table in `README.md`
- the previous/next links in the neighbouring step READMEs
- the step list in this file
- the step count badge in `assets/src/hero-light.svg` and `assets/src/hero-dark.svg`, then re-render both PNGs (2560×1280)
- the milestones table and the CCDV-F skills map in `README.md`
- the capstone requirements table in step 21
- `docs/ccdv-f-skills-map.md` (its Steps column) and `docs/costs-and-cleanup.md` (its Steps column and the Neon branch count)
- the practice questions of any step whose content changes, and the steps 22 to 24 READMEs if the exam guide, the sample exam or the FDE plan changes

## Students and submissions

This repo is a student assignment. Students **fork** it, work in their fork, and submit once through a form that asks for the fork's URL, the last step completed and that step's live server URL (see `SUBMITTING.md` section 8). Everything else is judged from the fork: code, `step-NN-done` tags, `NOTES.md` (with each step's live `/mcp` URL and any defence video link) and screenshots saved in each step folder as `claude.png` and `chatgpt.png`. Keep the step checklists and `SUBMITTING.md` consistent with what the form asks.

- **Never open pull requests to `panaversity/learn-mcp` on a student's behalf**, and never suggest it. Student work stays in their fork.
- **Questions go in an issue.** A student with a question, or who finds a prompt or link that doesn't work, creates an issue in the bootcamp repo (https://github.com/panaversity/learn-mcp/issues). Issues are for questions only, never for submitting work, and must not contain secrets. Keep this in the root README and in `SUBMITTING.md` (Getting help), beside the no-pull-requests rule.
- If you are helping a student in their fork, don't commit or push: they review, commit and push in GitHub Desktop. Only if they explicitly ask you to, push to *their fork's* `origin`, never anywhere else.
- Each finished step is tagged `step-NN-done` (e.g. `step-01-done`) and pushed to the fork.
- Students deploy to their own Cloudflare and Neon accounts. Never hard-code a maintainer's account IDs, URLs or secrets.
- Students shouldn't edit bootcamp-owned files (`README.md`, `AGENTS.md`, `SUBMITTING.md`, `.claude/skills/`, step `README.md` files), because that causes conflicts when they sync their fork. Their notes go in `NOTES.md` inside the step folder.
- Every step README ends with a `## Submission checklist`, placed before `## References`. Keep it when editing a step.
- At the end of each milestone (steps 4, 8, 10, 15, 18 and 21) students record a **project defence** (`SUBMITTING.md` section 10): a short screen recording explaining one tool end to end and one tenant-isolation decision in their own words. It is a pass-or-fail gate in the rubric, and those steps' submission checklists have a matching item. If milestones change, update the list in `SUBMITTING.md`, the root README, `docs/panaversity-ai-method.md` and the affected checklists together.
- **Grading.** The AI Examination Board grades forks with a private skill, grader pack and queue in the private `panaversity/board-grading` repo, which only Board graders can open. Don't invent a grading process here or put grading material in this repo: the public parts are only the rubric in `SUBMITTING.md` section 9 and `RANKING.md`.
- Grading follows the rubric in `SUBMITTING.md` (section 9). Keep it consistent with the steps' submission checklists, and keep the submission form link (https://forms.gle/u1m8F7UjDJxk3J9M6, in `SUBMITTING.md` section 8 and the root README) unchanged unless a maintainer supplies a new one.
- `RANKING.md` is the public ranking of graded forks: rank, name, the final grade out of 1000 and the date graded (no letter-grade or adjustment columns), with an "as of" date and time at the top. Update it (rank, grade, date and the "as of" line) whenever a fork is graded. Each grade is the grade in the student's AI Examination Board letter with any deduction for missing defence or demo videos added back, so everyone is ranked on the same rule; the defences are still required to pass. Each name links to the student's GitHub profile (`https://github.com/<login>`). Never add fork links, contact details or any other reasons for a grade; those stay in each student's private feedback from The AI Examination Board. It is one consolidated ranking, to be based on the grades for this bootcamp (Part I), Part II and the AI-Native Founders Academy, plus Claude (for example CCDV-F) and Panaversity (for example PCDV-F) certification exam scores. Panaversity uses it to choose FDEs to deploy to its clients and AI-native startups to work with, and it is meant to be employers' go-to directory of top AI talent in Pakistan, so keep it accurate and up to date. So far it holds only Part I grades; how these are combined is not yet decided.

## Git

- Make small, focused commits with descriptive messages, e.g. `step-03: add Better Auth with D1`.
- Don't commit build output, `node_modules/`, `.cloudflare/`, `.wrangler/`, `.dev.vars` or secrets.
- Don't rewrite published history.

## Useful references

- MCP specification: https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro
- MCP 2026-07-28 key changes: https://modelcontextprotocol.io/specification/2026-07-28/changelog
- MCP extensions overview: https://modelcontextprotocol.io/extensions/overview
- Extensions client support matrix: https://modelcontextprotocol.io/extensions/client-matrix
- MCP Apps: https://modelcontextprotocol.io/extensions/apps/overview
- MCP Apps SDK: https://github.com/modelcontextprotocol/ext-apps
- Cloudflare MCP docs: https://developers.cloudflare.com/agents/model-context-protocol/
- Better Auth: https://better-auth.com/docs
- Neon: https://neon.com/docs
