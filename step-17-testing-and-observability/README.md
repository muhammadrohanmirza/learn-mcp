# Step 17: Testing, Evals and Observability

Prove the server works, keep proving it on every change, and see what it does once real users arrive. You add automated tests that run the Worker the way Cloudflare does, integration tests that call the server over MCP, an **eval set** that checks the model picks the right tool and widget for realistic requests in Claude and ChatGPT, and structured logs, traces and metrics on Cloudflare. You also write down the server's architecture, the few boundaries every change must stay inside, and add a check that blocks any change that crosses one, because from here on coding agents write most of your changes and nobody can read every line.

> 🏬 **Stockroom's ask:** Stockroom ships changes every week and can't afford a reworded tool description that silently breaks a customer's workflow. It wants tests, evals and logs that catch it first.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/). Writing the checks before trusting what a coding agent built.
- [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/). What to log and measure once the server is live.
- [Field guide F7, Seeing the server's spans](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f7-seeing-the-servers-spans). Tracing tool calls on Cloudflare.
- [18.13 How do you prove companies stay apart?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/). Tests that prove isolation, not just assume it.
- [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/). Logs that answer "who did this?".
- [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page). Testing widgets.
- [15.10 Architecture is the control](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/). When agents write most of the code, you govern the shape of the system with boundaries and checks that block.
- *Optional:* [16.8 Watching it run: telemetry](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/watching-it-run/). Telemetry for skills.

**Optional reading.** Not required, and it adds nothing to the submission checklist:

- [Software Factories, Light and Dark](https://addyo.substack.com/p/software-factories-light-and-dark) (Addy Osmani, July 2026; one practitioner's view, not a study). Osmani argues that checking code, not writing it, limits how much autonomy an agent should get: give a loop only "as much autonomy as you can cheaply and reliably verify." He recommends types, test seams and clear boundaries to help catch mistakes. This step puts part of that argument into practice with tests, evals and an architecture check. Those checks give you evidence, not a guarantee. The article doesn't change what you build.

**Official docs.** Keep these open while you build:

- [Cloudflare Workers: Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/). Running tests inside the Workers runtime, with bindings.
- [MCP Inspector](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector). Calling the server by hand while you debug.
- [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/). Storing and searching structured logs.
- [Workers traces](https://developers.cloudflare.com/workers/observability/traces/) and [custom spans](https://developers.cloudflare.com/workers/observability/traces/custom-spans/). Following one tool call through the database, queues and workflows.
- [Workers metrics and analytics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/). Requests, errors and CPU time.
- [Claude API: MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector). Calling your remote MCP server from the Claude API, so the eval set can run automatically.

## Why this step matters

By now the server has many moving parts, and a change to one tool description can make the model stop choosing it. Tests catch broken code, evals catch broken behaviour, and logs and traces tell you what happened when a client reports a problem. These are also what let you change a client's server with confidence, which is what they are paying you for.

## Why this technology in an MCP server: tests, evals and observability

- **What it is.** Unit and integration tests run with Vitest inside the Workers runtime; an eval set of realistic prompts with the expected tool and widget for each; structured logs, traces and metrics in Cloudflare.
- **Why an MCP server uses it.** An MCP server has two kinds of correctness: the code must do the right thing, and the model must choose the right tool from your descriptions. Ordinary tests cover the first, and evals cover the second: an automated run through the Claude API on every release, plus a manual pass in each client. Observability covers what neither can predict.
- **What it solves.** Regressions shipped to clients, tools the model silently stops using after a description change, and bug reports you can't reproduce.
- **Alternatives.** Jest or another test runner (Vitest is what Cloudflare supports for the Workers runtime), hosted eval tools, and monitoring services such as Sentry, Datadog or any OpenTelemetry backend.

**In the Agent Factory Stack.** Vitest in the Workers runtime is the stack's test tool, and evals check the protocol layer from a real client's side. See [Where each technology appears in this bootcamp](../docs/agent-factory-stack.md#where-each-technology-appears-in-this-bootcamp) in the stack guide.

## What you will learn

- Run unit tests in the Workers runtime with real bindings (KV, D1, Durable Objects, Queues)
- Write integration tests that call the server over MCP, signed in as test users
- Build an eval set of realistic prompts with expected tools and widgets, run it automatically through the Claude API's MCP connector, and run a manual pass in Claude and ChatGPT
- Log every tool call as structured data, without secrets or full personal data
- Trace a tool call across Neon, queues and workflows, and read metrics
- Write the server's boundaries in `ARCHITECTURE.md` and enforce them with an architecture check that blocks a change
- Run tests in CI on every push

## What you will build

A test suite (unit, integration and isolation tests), an `evals/` folder with 30 prompts and their expected tools and widgets plus a results table per client, structured logging and tracing for every tool call, an `ARCHITECTURE.md` with the server's boundaries and a check that enforces them, a CI workflow that runs the tests and the check, and a short `OBSERVABILITY.md` on where to look when something breaks.

## Key concepts

- **Unit test**: Checks one function on its own.
- **Integration test**: Calls the server the way a client does, over MCP.
- **Eval**: A realistic prompt with the expected tool or widget, run against a real model to check behaviour.
- **Structured log**: A log line as data (tool, user, duration, result) that you can search and count.
- **Trace**: The path of one request through every service it touched.
- **Architecture check**: A script in CI that fails any change crossing a boundary in `ARCHITECTURE.md`, such as a tool that imports the database driver directly.

## Outline

1. What to test in an MCP server
2. Unit tests in the Workers runtime
3. Integration and isolation tests over MCP
4. Evals for tool and widget selection
5. Structured logs, traces and metrics
6. Architecture rules as checks
7. CI on every push

## Prerequisites

- [Step 16](../step-16-security-hardening/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 16 code into `step-17-testing-and-observability/`.**

```text
Copy my step-16 code into step-17-testing-and-observability/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-17 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and plan the testing.**

```text
List what this server needs tested: each tool, resource, prompt, widget, Durable Object, queue consumer, workflow, task and event, plus auth and per-user isolation. Propose a test plan with unit tests, integration tests over MCP and an eval set, and tell me what each one catches that the others don't.
```

**3. Add unit and integration tests.**

```text
Set up Vitest with Cloudflare's Vitest plugin so tests run in the Workers runtime with our bindings. Write unit tests for the core logic and integration tests that call the server over MCP as two test users, including tests that prove one user can't see the other's data.
```

**4. Build the eval set.**

```text
Create evals/ with 30 realistic prompts from a sales manager and staff, each with the expected tool, arguments and widget. Write an npm run evals script in two parts. First, a choice-only eval: read the tool definitions from my staging server's tools/list, send each prompt to the Claude API with those definitions, and check which tool and arguments the model chooses, without running anything. Second, a short run of read-only prompts with my staging server attached through the MCP connector, which really runs the tools it calls and returns no widgets, so keep write tools out of it and check widgets in the manual pass. Write a results table (it needs an Anthropic API key in .dev.vars and costs a little per run). Then use the results to review the whole tool set, not one tool at a time: list tools that overlap or that the model confuses (for example several tools that could each answer "what's new?"), propose merging, renaming or removing them, and let me decide each change. Then help me run a manual pass in claude.ai, Claude Desktop and ChatGPT, record pass or fail per client, and suggest description changes for any that fail.
```

**5. Add observability.**

```text
Log every tool call as structured JSON (tool, user ID, duration, result, error type, never secrets or full personal data), enable Workers Logs and traces, add custom spans around database, queue and workflow calls, and write OBSERVABILITY.md explaining where to look when something breaks.
```

**6. Write down the architecture and check it on every change.**

```text
Help me write ARCHITECTURE.md for this server. Ask me, one at a time, which module alone may open a database transaction and set the tenant, which may build KV keys and Durable Object names, which may read secrets from env, and which folders may import which. Propose rules from what the code does today, for example: only the tenant module opens a transaction or calls set_config; tools, resources and widgets never import the database driver; KV keys and Durable Object names are built only by the tenant helpers; no tool input schema has an orgId or userId field. I decide each rule. Then write scripts/check-architecture.sh, which searches the source for each rule that a search can check and fails, naming the rule, file and line, when it finds the thing outside the files the rule allows. It must fail, not pass, if a folder is missing or a search fails, and its top comment must say what it cannot catch. Run it and show me the output. If it fails on code I have not changed, stop and help me decide whether the rule or the code is wrong. Then, on purpose, add a direct import of the database driver to one tool without committing it, run the check to show it fails, and undo that edit.
```

Write the failure the check printed in `NOTES.md`. If it did not fail, the check does not enforce that rule yet. `ARCHITECTURE.md` and the check are yours: an agent may propose a change to a rule, but never change a rule and the code it governs in one commit.

**7. Run it in CI and deploy.**

```text
Add a CI workflow that runs the tests and scripts/check-architecture.sh on every push. Deploy, trigger a few tool calls from Claude and ChatGPT, and show me the logs, a trace and the metrics for them with cf (npx cf o11y telemetry query, and npx cf observability tail for live logs).
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)
- Vitest in the Workers runtime, and CI

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A team rewords the description of `get_sales_summary`. Unit and integration tests pass, but in Claude the model now picks `list_orders` for "how did we do in March?". Which check would have caught this before release? *Choose one.*

- **A.** A snapshot test that fails whenever any of the tool descriptions change in the code
- **B.** An eval set of realistic prompts with expected tools, run against a real model
- **C.** A code review by a teammate who reads every description change with care
- **D.** A contract test that the tools/list response still matches its JSON Schema

**2.** A test calls each tool's handler function directly with a fake user. Which important path does it miss? *Choose one.*

- **A.** The tool's return type and its error types, which only a full type check can confirm
- **B.** The arguments the model is likely to send to it in production
- **C.** Sign-in, validation and routing, which only a call over MCP goes through
- **D.** The speed of the handler when many different users call it at once

**3.** A user reports "the report tool said done, but nothing was saved". The team has only free-text logs. What would make this quick to diagnose next time? *Choose one.*

- **A.** Logging the full request and response bodies, so every detail is kept
- **B.** Structured logs per call, and a trace of each call across services
- **C.** Error alerts that email the team the moment any tool throws
- **D.** Longer log retention, so last month's free-text logs can still be searched

**4.** `ARCHITECTURE.md` says only the tenant module may open a transaction. A coding agent adds a tool that imports the database driver directly. Tests still pass. What should stop the change? *Choose one.*

- **A.** The rule in `ARCHITECTURE.md`, which coding agents read before they change any code
- **B.** A reviewer who reads every file in every pull request before it is merged
- **C.** A lint rule in the editor that underlines a driver import in tool files
- **D.** A check in CI that fails any change crossing a boundary, such as that import

**5.** A team wants to change a boundary in `ARCHITECTURE.md` and the code it governs. Why should these be separate changes? *Choose one.*

- **A.** So the rule change is reviewed on its own, not slipped in to make a crossing pass
- **B.** So the architecture check can be published and versioned as a separate package
- **C.** So the code change can be reverted on its own if the new boundary causes a bug
- **D.** So the merge order is clean, with the code change merged first and the rule after

**6.** Tests that use KV, D1 and Durable Objects pass with hand-written mocks, but the deployed server fails on the same paths. What should the tests use? *Choose one.*

- **A.** More detailed mocks, copied from the Cloudflare documentation for each binding
- **B.** Integration tests run by hand against a deployed staging Worker before each release
- **C.** Snapshot tests that save each response and compare it again on the next run
- **D.** Cloudflare's Vitest plugin, which runs tests in the Workers runtime

**7.** An eval script calls the Claude API with the team's MCP server attached and must record which tool Claude called and with what arguments. How should it find them? *Choose one.*

- **A.** Turn on streaming and parse the text deltas for the tool's name as they arrive
- **B.** Set `tool_choice` to the expected tool, then record that the call was made
- **C.** Read the tool-use blocks in the response content, with their name and input fields
- **D.** Read the response's `stop_reason`, which names the tool Claude called last

**8.** The eval set has 30 prompts and passes 29. The team wants to add an LLM judge to grade answer quality. Before trusting the judge, what should they do? *Choose one.*

- **A.** Calibrate it against answers that people have labelled, and check that it agrees with them
- **B.** Use a stronger model as the judge than the model whose answers it grades
- **C.** Ask the judge to explain each grade, and trust it if the explanations sound reasonable
- **D.** Run the judge twice and keep only the grades that are the same both times

**9.** A learner runs a long step 17 eval build in a cloud thread on their fork. What should they know about the thread's uncommitted work? *Choose one.*

- **A.** It is kept in the project's Context tab, even when the thread's sandbox is reset
- **B.** It can be lost if the sandbox can't resume, so have it pushed to the thread's branch
- **C.** It is copied to the learner's local clone each night, so nothing needs pushing
- **D.** It is merged into the fork's main branch once the thread is marked as resolved

**10.** A trace shows `create_order` taking 9 seconds: 8.5 seconds are spent waiting for a Neon connection. What is the most likely next step? *Choose one.*

- **A.** Add an index on the orders table's key columns, so the insert query runs much faster
- **B.** Raise the tool's timeout to 30 seconds, so slow calls finish instead of failing
- **C.** Move order creation to a queue, so the tool returns before the insert runs
- **D.** Check how the Worker reaches Neon, such as Hyperdrive pooling or a sleeping branch

**11.** The automated eval through the Claude API passes 30 of 30 prompts. Why does the step still ask for a manual pass in Claude and ChatGPT? *Choose one.*

- **A.** The API run uses a smaller model than the apps, so its results don't apply to what users see
- **B.** Automated evals can't check tool calls, so the manual pass is the only way to see which tool was used
- **C.** The API run checks tool choice, not each client's widgets, confirmations or tool loading
- **D.** It doesn't need one: once the API eval passes, every client will choose and run the tools the same way

**12.** Tests and the architecture check run only when a learner remembers to run them on their laptop. What should change? *Choose one.*

- **A.** Run typecheck, tests and the architecture check in CI on every push, and fail on any error
- **B.** Add a reminder to `NOTES.md` to run all of the checks by hand before every commit and every push
- **C.** Run the checks weekly on the main branch, and fix whatever failures turn up
- **D.** Ask Claude Code to run the checks at the end of each thread and to report back what it found

**13.** A trace of `bulk_import_orders` stops at the queue, and the consumer's spans show up as a separate, unlinked trace. What should change? *Choose one.*

- **A.** Log the consumer's work at a higher level of detail, so it can be matched by its time stamps
- **B.** Stop using a queue for imports, so that the whole import stays inside a single traced request
- **C.** Give the consumer its own service name, so that its traces are easier to find in the dashboard
- **D.** Pass the trace context with the request ID in the message, then continue the trace in the consumer

**14.** An eval case checks only the final text of Claude's answer. What should each case record as well? *Choose one.*

- **A.** The model's temperature setting, so that the very same answer comes back on every run of the case
- **B.** The expected tools, their key arguments and the expected widget, each one scored apart from the text
- **C.** A full copy of the model's reply, so that later runs can be compared with it word for word
- **D.** Nothing more: if the text is right, the tool and its arguments must have been right as well

**15.** A tutorial sends server logs to the client with MCP's logging notifications. What does this bootcamp use instead, and why? *Choose one.*

- **A.** MCP's logging notifications, the standard way to show server logs in the chat
- **B.** `console.log` only, as Workers keep every log line for a full year without any setup being needed
- **C.** OpenTelemetry logs and traces on the server, as the 2026-07-28 spec deprecated MCP logging
- **D.** A `get_logs` tool that the model calls to fetch the recent log lines whenever a user asks it to

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. B.** Tool choice is model behaviour, so it is measured with evals that run realistic prompts on a real model. (A) only notices that the text changed, not how the model reacts, (C) relies on a reader predicting the model, and (D) checks the response's shape, not tool choice. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**2. C.** An integration test calls the server the way a client does, through auth and the protocol. (A) is the type checker's job, (B) is for evals, and (D) is a load test. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**3. B.** Structured logs and traces let you search for the call and follow it through Neon, queues and workflows. (A) floods the logs and stores data it shouldn't, (C) says something failed but not where, and here nothing even threw, and (D) keeps more of the same logs that are hard to search. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/)

**4. D.** When agents write most of the code, a blocking check governs the shape of the system. (A) is guidance, (B) doesn't scale, and (C) warns in the editor but doesn't block a change that passes CI. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [15.10 Architecture is the control](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/)

**5. A.** A rule changed in the same pull request as the code it governs can be bent to fit that code, so the rule change gets its own review. (B) is about packaging, not review, (C) is about rollback, not keeping the rule honest, and (D) misses the point, since code that crosses the old rule would fail the check if merged first. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.10 Architecture is the control](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/)

**6. D.** Running tests in the real runtime catches what mocks hide. (A) still mocks, (B) uses the real runtime but only by hand before releases, so it doesn't check each change, and (C) checks that output didn't change, not that it was right. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**7. C.** The API returns tool calls as structured content blocks, so read those. (A) still parses free text, (B) forces the tool, so the eval no longer tests Claude's choice, and (D) misreads `stop_reason`, which says why the turn ended, not which tool ran. *Domain 2, Applications and Integration (2.1 Messages API Mechanics). Read:* [14.9 Reading SDK-shaped code](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/reading-sdk-code/)

**8. A.** A judge is a measuring tool, and it must be checked against human labels. (B) may help, but still leaves the judge unchecked, (C) trusts plausible text, and (D) checks consistency, not accuracy. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**9. B.** A cloud sandbox pauses between turns, and if it can't resume the thread continues from a fresh clone, so uncommitted changes can be lost. Work in progress belongs on the thread's own branch, which the learner reviews. (A), (C) and (D) describe features that don't exist. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**10. D.** The trace points at the wait for a connection, so look at how the Worker connects. (A) tunes the query when the time is spent before it runs, (B) hides the delay behind a longer timeout, and (C) moves the write off the request instead of fixing the connection. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [19.17 What if the database is slow or asleep?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/a-database-behind-a-stateless-server/)

**11. C.** Each client renders, confirms and loads tools in its own way, so a person checks the parts the API can't show. (A) invents a model difference; (B) is false: the API run records tool calls; and (D) assumes all clients behave like the API. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page)

**12. A.** CI runs the same checks every time, so nothing depends on memory. (B) depends on remembering, (C) lets broken code sit for days, and (D) trusts a report instead of a gate. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.9 After the merge](https://agentfactory.panaversity.org/building-ai-workers/code-review/after-the-merge/)

**13. D.** Linking work across a queue means passing the trace context with the message. (A) matches by guesswork, (B) gives up background work to make tracing easier, and (C) makes traces easier to find but doesn't link them. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [Field guide F7, Seeing the server's spans](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f7-seeing-the-servers-spans)

**14. B.** An MCP eval tests what the server makes possible: the right tool, with the right arguments, and the right screen. (A) tries to fix the output instead of checking it, (C) makes the test fail on harmless wording changes, and (D) can pass on a lucky answer with a wrong tool. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**15. C.** The spec moved logging out of the protocol, and OpenTelemetry gives structured logs and traces that link across services. (A) uses the deprecated feature, (B) overstates how long logs are kept and gives no structure or traces, and (D) hands logs to the model, which may expose data. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [Field guide F7, Seeing the server's spans](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f7-seeing-the-servers-spans)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-17-testing-and-observability/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tests pass in CI, and evals/ has results from the automated run and from the manual pass in both clients. If you have no Claude API credits, a complete manual pass replaces the automated run: all 30 prompts in both claude.ai (or Claude Desktop) and ChatGPT, with first-pass and final results in `evals/`, the `npm run evals` script still written, and the reason in `NOTES.md` (as in [The Quratulain Zero-Cost AI Workflow](../docs/quratulain-zero-cost-ai-workflow.md))
- [ ] Tenant isolation: the cross-tenant suite runs in CI on every push
- [ ] `ARCHITECTURE.md` lists the server's boundaries, the architecture check runs in CI, and `NOTES.md` shows the failure it printed for your deliberate driver import
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing passing CI, your eval results, and a trace of a tool call from **Claude** or **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-17-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Cloudflare Workers: testing](https://developers.cloudflare.com/workers/testing/vitest-integration/)
- [Cloudflare Workers: observability](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)

---

← [Step 16: Security Hardening for MCP Servers](../step-16-security-hardening/) · [Roadmap](../README.md#roadmap) · [Step 18: Deploying and Testing on claude.ai, Claude Desktop and ChatGPT](../step-18-deploy-and-test/) →
