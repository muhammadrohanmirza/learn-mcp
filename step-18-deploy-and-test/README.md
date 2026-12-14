# Step 18: Deploying and Testing on claude.ai, Claude Desktop and ChatGPT

Take the server to production on Cloudflare and verify it properly across all target clients: separate environments, a custom domain, secrets per environment, a CI pipeline that runs the step 17 tests and gates each deploy, safe releases with rollbacks, and a cross-client test plan.

> 🏬 **Stockroom's ask:** Stockroom is going live with paying customers. It needs staging and production, safe releases with a rollback, and proof that everything works in each AI app its customers use.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [17.8 How do you put a connector online safely?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/securing-a-remote-server/). Access keys, Origin checks and staging.
- [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers). Deploying step by step.
- [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/). Testing what the agent built.
- [20.16 How do today's products do this?, "How to show your connector's screen in your app"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-todays-tools-realize-it/#how-to-show-your-connectors-screen-in-your-app) and [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page). What Claude and ChatGPT support today, and how to connect and test in each, step by step.

**Official docs.** Keep these open while you build:

- [Cloudflare CLI: modes](https://developers.cloudflare.com/cf/projects/#modes). Separate dev, staging and production from one `cloudflare.config.ts`, selected with `--mode`.
- [Cloudflare CLI: use cf in CI](https://developers.cloudflare.com/cf/ci/). Build once with `cf build`, then deploy that exact build with `cf deploy --prebuilt`.
- [Cloudflare Workers: secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Secrets per environment.
- [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/). Viewing your structured tool-call logs.
- [Workers metrics and analytics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/). Requests, errors and CPU time.
- [Cloudflare: GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/). Running tests and deploys in CI.
- [Cloudflare: rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/). Undoing a bad release.
- [Neon: branching](https://neon.com/docs/introduction/branching). A database branch per environment.
- [MCP security best practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices). The release security checklist.

## Why this step matters

A server that works on your laptop isn't done. This step covers what it takes to run reliably for real users in Claude and ChatGPT, and how to catch client-specific differences before your users do.

## Why this technology in an MCP server: environments, CI/CD and safe releases

- **What it is.** Separate dev, staging and production modes in `cloudflare.config.ts`, each with its own secrets, D1, Neon branch and bindings; a CI/CD pipeline that tests and deploys; versioned releases with rollbacks; and a manual test plan for each client.
- **Why an MCP server uses it.** An MCP server is used by real people through several hosts, and Claude and ChatGPT don't behave identically. Clients paying for your server expect it to stay up, to be changed safely and to be fixed quickly when something breaks.
- **What it solves.** Releasing untested changes straight to clients, not knowing why a tool call failed, and client-specific bugs that only users discover.
- **Alternatives.** Other CI/CD services, Cloudflare's own Git integration (Workers Builds), or deploying by hand from a laptop, which doesn't scale past one developer and one client.

**In the Agent Factory Stack.** Before a production deploy, know which parts of the stack move with you and which tie you to Cloudflare. See [The honest trade-off: lock-in](../docs/agent-factory-stack.md#the-honest-trade-off-lock-in) in the stack guide.

## What you will learn

- Set up separate dev, staging and production modes with the Cloudflare CLI
- Manage secrets and configuration safely
- Run the step 17 tests and automated evals in a CI/CD pipeline that gates every deploy
- Release safely with versions, gradual rollout and rollbacks
- Run a manual test plan in claude.ai, Claude Desktop and ChatGPT
- Watch production with the logs and traces from step 17 after each release

## What you will build

A production deployment of the sales server on a custom domain, staging and production environments, a CI/CD pipeline that tests before it deploys, a release checklist with rollback steps, and a cross-client test plan.

## Key concepts

- **Environments**: Isolated configs and databases per stage.
- **CI/CD**: Tests run automatically on every push, and deploys happen only when they pass.
- **Rollback**: Returning production to the previous version in one step.
- **Cross-client testing**: Same server, different hosts. Verify behavior in each.

## Outline

1. Environments and custom domains
2. Secrets and configuration
3. CI/CD with the step 17 tests
4. Releases and rollbacks
5. Cross-client manual test plan
6. Release checklist

## Prerequisites

- [Step 17](../step-17-testing-and-observability/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 17 code into `step-18-deploy-and-test/`.**

```text
Copy my step-17 code into step-18-deploy-and-test/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-18 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Plan the production setup.**

```text
Plan a production setup for this server on Cloudflare: separate dev, staging and production environments, custom domain (declared under domains in cloudflare.config.ts, so cf deploy attaches it), secrets, separate D1 and Neon databases per environment, and the Durable Object, Queues and Workflow from steps 11 to 13 bound in each environment.
```

**3. Configure environments.**

```text
Implement the modes in cloudflare.config.ts (a switch on mode) and add npm scripts that deploy each one with cf deploy --mode. In CI, build once with cf build and deploy that build with cf deploy --prebuilt. Make sure no secret is committed.
```

**4. Add CI/CD.**

```text
Extend the CI workflow from step 17 so every push runs the tests, merges to main deploy to staging, and a manual approval deploys to production. Before that approval, run the step 17 automated eval script against staging (with the Anthropic API key as a CI secret) and block the release if the pass rate drops.
```

**5. Run the cross-client test plan.**

```text
Write a manual test plan as a markdown checklist covering every tool and widget in claude.ai, Claude Desktop and ChatGPT, then walk me through running it.
```

**6. Prepare the release.**

```text
Create a release checklist covering versioning, changelog, gradual rollout, rollback and what to watch in the logs and traces after each release. Then do a practice rollback.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A team deploys straight to production from a laptop with `cf deploy`. A broken release reaches every client. Which pipeline change prevents this? *Choose one.*

- **A.** Deploy at a quiet time of day, so fewer customers meet a broken release
- **B.** Ask a second developer to watch the logs for ten minutes after every deploy
- **C.** Deploy from CI only after the checks pass, to staging first, then production
- **D.** Deploy from the laptop, but run the tests locally just before each deploy

**2.** A learner tells a thread: "Remember that my Neon project is in the Singapore region and staging uses the branch `step-18-staging`." A week later, a new cloud thread needs those facts. Where does it find them? *Choose one.*

- **A.** In project memory, whose `MEMORY.md` index each new cloud thread reads at the start
- **B.** In the old thread's own notes, which stay with that thread and aren't shared
- **C.** In the repo's `CLAUDE.md`, which the thread edited and then committed on its own
- **D.** In the old thread's transcript, which every new thread reads in full when it starts

**3.** A new release breaks `create_order` for half of users. What is the fastest safe response? *Choose one.*

- **A.** Write a hotfix and send it through the full pipeline before anything else
- **B.** Roll back to the previous version, then fix the bug through the pipeline
- **C.** Disable the `create_order` tool for everyone until the bug is found
- **D.** Deploy the last commit again with a cache purge, in case a stale build was served

**4.** The server works in Claude. In ChatGPT, one widget shows no data and a tool is never chosen. What does this tell the team? *Choose one.*

- **A.** ChatGPT needs its own server build, kept on a separate branch for its users
- **B.** ChatGPT caches tool lists, so reconnecting the app will fix both problems
- **C.** Each AI app must be tested separately, with a written test plan for each
- **D.** The tool's annotations are wrong, since annotations decide what ChatGPT calls

**5.** A teammate stores the Stripe secret key as a plain text binding in `cloudflare.config.ts`, separate for staging and production. What should change? *Choose one.*

- **A.** Nothing, because the file has separate sections for each environment
- **B.** Store it as a Worker secret per environment, not in a committed file
- **C.** Store it in the source code, behind an `if` statement for each environment
- **D.** Store it in KV, so it can be changed without redeploying the server

**6.** A new release changes `list_orders` from returning `customer` to `customer_name`. A client's saved prompts start failing. What release practice would have helped? *Choose one.*

- **A.** Keep the old field for a while, and announce the change
- **B.** Bump the server version, so clients see a release
- **C.** Rename the field back after users complain, and keep both names forever
- **D.** Update the tool description, so the model uses the new name

**7.** After each release, the team watches the error rate and tool-call durations for an hour. What is this for? *Choose one.*

- **A.** To tune the autoscaling limits for the new release
- **B.** To set the alert thresholds for the next release
- **C.** To find the slowest tool so it can be optimised in the next sprint
- **D.** To decide early whether to roll back the release

**8.** A custom domain is added for production. A client still sends tokens issued for the old `workers.dev` URL. What happens, and what does the team need to do? *Choose one.*

- **A.** Nothing; tokens work on any URL that reaches the same Worker
- **B.** The server must accept both audiences forever, so old tokens keep working
- **C.** Clients reconnect, because the token audience changed with the URL
- **D.** The server must issue new tokens itself and push them to each connected client

**9.** A staging deploy runs the eval set through the Claude API's MCP connector. The API key used is the team lead's personal admin key. What should the team use instead? *Choose one.*

- **A.** The lead's key, stored as an encrypted CI secret and rotated each month
- **B.** A shared team admin key, kept in the company's password manager vault
- **C.** A key in a git-ignored `.env` file, which the CI job reads at build time
- **D.** A key scoped to the eval workspace, stored as a CI secret and rotated

**10.** A team's release checklist for deploying and testing the server should be used the same way by every developer in Claude Code, and updated through review. Where should it live? *Choose one.*

- **A.** As a skill in the repository's `.claude/skills/` folder, reviewed like any other change
- **B.** In each developer's `~/.claude/skills/` folder, synced from a team template
- **C.** In a wiki page the team links from `CLAUDE.md`, edited by whoever releases
- **D.** In a hook that prints the checklist whenever a session in this repository starts

**11.** Staging and production share one KV namespace and one Neon branch. A staging test overwrote production settings. What should change? *Choose one.*

- **A.** `cf` modes, each with its own bindings and secrets, pointing at its own Neon branch
- **B.** Prefix every staging key with `staging:`, so both environments can keep sharing the same namespace
- **C.** Run the staging tests only at night, when production has few users and little of its data changes
- **D.** Deploy staging to a second Cloudflare account, and copy production's resource IDs into it

**12.** A team wants a new version to reach 10 percent of requests first, then everyone if it behaves. What does Cloudflare offer? *Choose one.*

- **A.** Deploy to a second Worker with a different name and ask 10 percent of users to switch connectors
- **B.** Upload the new version, deploy it gradually beside the old one, then raise it or roll back
- **C.** Deploy to everyone and turn on the new code for 10 percent of users with a flag in Workers KV
- **D.** Deploy at night, when about 10 percent of users are active, and check the logs in the morning

**13.** What should the manual cross-client test plan record for each release? *Choose one.*

- **A.** A single run in Claude, as the other clients use the same model and will choose the same tools
- **B.** Only the prompts that failed in the last release, so that the plan stays short and quick to run
- **C.** A note that the automated eval passed, as it already runs the prompts against the server
- **D.** The same prompts in claude.ai, Claude Desktop and ChatGPT, with the tool, the widget and screenshots

**14.** Right after a production deploy, what quick check shows the server really works? *Choose one.*

- **A.** Opening the Worker's URL in a browser and checking that the page doesn't return a 500 error
- **B.** A smoke test on production's `/mcp`: list tools, then make one read call as a test user
- **C.** Checking that `cf deploy` printed a success message and a new version ID at the end
- **D.** Waiting for a user to report a problem, as real use is the best test of production

**15.** A release needs a new `customer_email` column. The team deploys the code first, and it fails until the migration runs. What order is safer? *Choose one.*

- **A.** Deploy the code and the migration at the same moment, so neither runs for long without the other
- **B.** Deploy the code first, but catch the database error in each tool until the column exists
- **C.** Stop the Worker, run the migration, then deploy the code and start the Worker up again afterwards
- **D.** Run a backward-compatible migration first, deploy the code, then remove old parts later

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. C.** CI gates each deploy on the checks and goes through staging. (A) and (B) don't stop a bad release, and (D) depends on someone remembering. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**2. A.** Asking Claude to remember saves a note to project memory, and each new cloud thread reads its `MEMORY.md` index at the start. (B) ignores project memory, (C) is the repo's rules file, which Claude should not commit to, and (D) would waste context. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**3. B.** A rollback restores the last good version at once. (A) is safe but slow while half of users stay broken, (C) breaks the half of users it still worked for, and (D) guesses at a stale build instead of restoring the last good version. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**4. C.** The same server behaves differently in different hosts, so each one is tested with its own plan. (A) forks the server before finding the cause, (B) guesses at a cache before finding the cause, and (D) misreads annotations, which describe side effects rather than drive tool choice. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page)

**5. B.** Secrets go in Worker secrets per environment. (A) and (C) commit it, and (D) puts a secret in a data store readable by the code paths that read KV. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [17.8 How do you put a connector online safely?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/securing-a-remote-server/)

**6. A.** Changes that break clients need a transition and a clear notice. (B) signals a release but still breaks callers, (C) reacts too late, and (D) helps the model but not saved prompts or code that read the old field. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.9 After the merge](https://agentfactory.panaversity.org/building-ai-workers/code-review/after-the-merge/)

**7. D.** Watching production right after a release is how you decide quickly to roll back. (A) tunes scaling that Workers handle for you, and (B) and (C) plan later work instead of acting on this release. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/)

**8. C.** A token's audience names the server's URL, so a new resource needs new tokens. (A) skips the audience check, (B) weakens it permanently, and (D) isn't how tokens are issued: clients get them by signing in. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/)

**9. D.** Use a key with the least scope, kept as a CI secret and rotated. (A) still uses a personal admin key, (B) shares an admin key and keeps it outside CI, and (C) can't reach CI, since the file is never committed, and leaves the key on laptops. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [17.8 How do you put a connector online safely?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/securing-a-remote-server/)

**10. A.** A project skill travels with the repo and changes through review. (B) drifts between laptops, (C) changes without review and sits outside the repo, and (D) shows the list at every session start instead of when a release is under way. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/)

**11. A.** Each environment needs its own resources, so a mistake in one can't reach the other. (B) relies on every line of code getting the prefix right, (C) lowers the odds without removing the risk, and (D) copies production's IDs, so staging still writes to production. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**12. B.** Versions and gradual deployments split traffic between two versions, so a bad release reaches few users. (A) makes users do the rollout, (C) ships the new code to everyone and relies on a flag, and (D) isn't a percentage rollout at all. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.9 After the merge](https://agentfactory.panaversity.org/building-ai-workers/code-review/after-the-merge/)

**13. D.** Each client behaves differently, so the plan runs the same prompts in each and records what happened. (A) assumes clients behave the same, (B) misses new failures, and (C) skips what only a client shows. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page)

**14. B.** A smoke test exercises the real path, sign-in and tools included, in seconds. (A) tests a page, not MCP, (C) proves the upload worked, not the server, and (D) lets users find the bugs. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/)

**15. D.** Expand, then deploy, then contract keeps every running version working with the schema. (A) can't be done at the same moment across a database and the Workers, (B) hides errors instead of avoiding them, and (C) takes the service down. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-18-deploy-and-test/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: the cross-tenant suite passes against staging before each production release, and no tenant data or settings are shared between environments
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Project defence recorded (up to five minutes: it works, one tool end to end, one tenant-isolation decision, one change you made; see [SUBMITTING.md](../SUBMITTING.md#10-defend-your-project)) and its link added to this step's NOTES.md
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing your production server passing the cross-client test plan in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-18-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Cloudflare: Model Context Protocol](https://developers.cloudflare.com/agents/model-context-protocol/)
- [Extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)

---

← [Step 17: Testing, Evals and Observability](../step-17-testing-and-observability/) · [Roadmap](../README.md#roadmap) · [Step 19: Generative UI: An Intent-Driven Sales Dashboard](../step-19-generative-ui-dashboard/) →
