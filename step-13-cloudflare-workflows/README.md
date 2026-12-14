# Step 13: Durable Jobs with Cloudflare Workflows

Some jobs take minutes, run in several stages, wait for a person, or must survive a crash. Your MCP server handles them with Cloudflare Workflows: the Workflow is defined and bound inside the same Worker that serves `/mcp`, and runs each job as a series of durable steps: each finished step is saved, a failed step is retried, and the job picks up where it left off. An MCP tool starts the job and returns a run ID straight away, and a second tool lets the model check on it. This uses plain tools, so it works in Claude and ChatGPT today, and step 14 puts the standard MCP Tasks extension on top of it.

> 🏬 **Stockroom's ask:** Year-end sales reports take minutes to build and wait for a manager's approval before they are published. Stockroom wants these jobs to survive crashes and let the model check on them.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

> **Note:** Chapters 12 to 20 of the book, which this bootcamp follows, don't cover durable execution or Cloudflare Workflows. The lessons below give the ideas this step relies on, and the [Cloudflare Workflows docs](https://developers.cloudflare.com/workflows/) teach the feature itself.

- [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/). Why a job's progress can't live in the Worker's memory.
- [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/). Waiting on long work in TypeScript.
- [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/). Long work that a client checks on later, which this step builds by hand and step 14 makes standard.
- *Optional:* [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/). Reporting a failed run so the model knows what to do.

**Official docs.** Keep these open while you build:

- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/). Steps, retries, sleeping and waiting for events.
- [Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/). Step counts, durations and running instances.
- [Workflows pricing](https://developers.cloudflare.com/workflows/reference/pricing/). What durable jobs cost, including the free plan.

## Why this step matters

Real client work includes jobs that don't fit in one request: a year-end report, a month-end close, an approval that waits for a manager. A Worker request that runs too long gets cut off, and anything kept in memory is lost. Workflows gives these jobs a durable home inside the MCP server's own Worker, with retries and waiting built in and nothing extra to host. From this step on, every long or multi-stage job the server runs is a Workflow. This bootcamp standardizes on Workflows for durable execution, and step 14 builds on it.

## Why this technology in an MCP server: Cloudflare Workflows

- **What it is.** Workflows is Cloudflare's durable execution engine. A job is written as named steps whose results are saved, so it survives crashes and redeploys, retries failed steps, and can sleep or wait for an outside event.
- **Why an MCP server uses it.** Some client jobs are multi-stage and slow, or wait for a person: a year-end report, an approval. A tool starts a Workflow and returns a run ID, and the model checks its status with another tool, so long jobs fit the request-and-reply shape of MCP.
- **What it solves.** Jobs that restart from scratch after a failure, approvals with nowhere to wait, and progress nobody can see.
- **Alternatives.** Chaining queue messages or building a state machine on Durable Object alarms by hand, or other engines such as Temporal and Inngest. This bootcamp standardizes on Workflows because they run inside the same Worker.

**In the Agent Factory Stack.** Workflows are one of the Cloudflare services the stack adds only when a step needs them, and the guide is honest about the lock-in they bring. See [The honest trade-off: lock-in](../docs/agent-factory-stack.md#the-honest-trade-off-lock-in) in the stack guide.

## What you will learn

- Explain durable execution: named steps whose results are saved, so a job survives crashes, retries and redeploys
- Write a Workflow class with `step.do` and bind it to your MCP server's Worker, so the server's tools can start and track it
- Start a Workflow instance from an MCP tool and return its run ID right away
- Let the model check progress and fetch the result with a status tool
- Pause a job with `step.sleep`, and wait for a person's approval with `step.waitForEvent`
- Make each step safe to retry (idempotent), and scope every run to the signed-in user
- Know the limits and pricing that matter (Workflows is included in the Workers free plan)

## What you will build

A `generate_sales_report` Workflow that reads a year of Neon sales data in pages, computes the summaries and saves the finished report to Neon. Three tools drive it: `start_sales_report` (returns a run ID), `get_report_status` (shows the current step and, when done, the report) and `approve_report` (sends the approval event that a final "publish" step waits for).

## Key concepts

- **Durable execution**: Running a job as saved steps, so a crash or redeploy resumes the job instead of restarting it.
- **Workflow instance**: One run of a Workflow, with its own ID and status that any copy of your Worker can look up.
- **Steps (`step.do`)**: A named unit of work whose result is saved. A step that already finished is not run again.
- **Retries and idempotency**: Failed steps are retried, so each step must give the same result if it runs twice.
- **Sleeping and waiting (`step.sleep`, `step.waitForEvent`)**: A paused instance uses no CPU while it waits for a time or an outside event.
- **Workflow, Queue or Durable Object**: A Workflow is one job with ordered steps, waits and a status to check. A Queue (step 12) is many independent pieces of work. A Durable Object (step 11) is small per-user state that must always be consistent.

## Outline

1. Why long jobs don't fit in a tool call
2. Durable execution and the Workflows model
3. Writing the report Workflow
4. Starting it from a tool and checking its status
5. Waiting for approval with `step.waitForEvent`
6. Retries, idempotency and per-user scoping
7. Limits, pricing and watching runs with cf
8. Testing in Claude and ChatGPT

## Prerequisites

- [Step 12](../step-12-queues/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 12 code into `step-13-cloudflare-workflows/`.**

```text
Copy my step-12 code into step-13-cloudflare-workflows/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-13 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and plan the Workflow.**

```text
Read the Cloudflare Workflows docs (https://developers.cloudflare.com/workflows/) and explain durable execution, steps, retries, step.sleep and step.waitForEvent in plain words. Then plan a generate_sales_report Workflow for this server: its steps, what each step saves, and the tools that start it and check on it. Show me the plan before writing code.
```

**3. Write the Workflow.**

```text
Create the generate_sales_report Workflow class, declare it with exports.workflow and bind it with bindings.workflow in cloudflare.config.ts. Split the work into named steps: read a year of orders from Neon in pages, compute totals by month, product and customer, and save the report to a reports table in Neon owned by the user. Make each step safe to retry, and explain why each one is idempotent.
```

**4. Drive it from tools.**

```text
Add start_sales_report, which creates a Workflow instance for the signed-in user and returns its run ID right away, and get_report_status, which returns the current step, any error and, when finished, a short summary of the report. Pass the step 7 tenant envelope as the Workflow's params, run every step's queries through the tenant router, and make sure a user can only see their own company's runs. Set the right tool annotations.
```

**5. Wait for approval.**

```text
Add a final publish step that waits for an approval event with step.waitForEvent and a sensible timeout. Add an approve_report tool that sends that event to the user's run, and only for an admin of the company (the role from step 4). Right before publishing, re-check in the database that the approver is still an admin of that company and the run's starter is still a member; if either has lost the right, end the run as refused with a clear reason. Explain what happens to the instance while it waits.
```

**6. Deploy and test.**

```text
Deploy, then give me prompts to try in Claude and ChatGPT that start a report, check on it until it finishes, and approve it. Show me how to watch the runs with cf (npx cf workflows instances list, then get for one run), and how to test that a failed step is retried.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A Workflow's first step reads a year of sales in pages, and the second step saves a report. The Worker is redeployed between the two steps. What happens when the run resumes? *Choose one.*

- **A.** The run starts again from the first step, because a redeploy clears every saved result
- **B.** The run fails, because a Workflow can't continue across two versions of the same Worker
- **C.** The finished first step is not run again; its saved result is used, then the second step runs
- **D.** The run pauses until the new version's code is checked against its saved state

**2.** Code outside any `step.do` in a Workflow sends an email to the manager. The manager gets the same email several times. Why? *Choose one.*

- **A.** The email provider retries on its side, so each send is delivered more than once
- **B.** Code outside steps can run again on replay; put the send inside a named step
- **C.** The manager's mail client shows one copy per alias, so one send looks like several
- **D.** The manager's address appears in the params twice, so the loop sends to it twice

**3.** `start_sales_report` waits for the whole Workflow to finish before returning, and the tool call times out. What should it do instead? *Choose one.*

- **A.** Start the Workflow instance and return its run ID straight away, for a status tool to check
- **B.** Raise the client's tool call timeout to ten minutes, so the Workflow has time to finish
- **C.** Stream partial results back as progress notifications, which keeps the tool call open until done
- **D.** Start the Workflow, return at once, and push the finished report to the chat later as a notification

**4.** The report's final "publish" step must wait for a manager's approval, which may take two days. What should the Workflow use? *Choose one.*

- **A.** A Durable Object alarm that checks Neon for approval and resumes the Workflow
- **B.** `step.sleep` for two days, then read the approval from Neon and publish if found
- **C.** A separate Queue message that the manager's approval tool sends to the Workflow
- **D.** `step.waitForEvent`, which the `approve_report` tool satisfies by sending the event

**5.** A step that writes the report to Neon fails halfway and is retried. The report table now has two partial copies. What should the step be? *Choose one.*

- **A.** Given a longer timeout, so it finishes before the platform retries it
- **B.** Idempotent, for example an upsert keyed by the run ID, so a retry gives the same result
- **C.** Moved out of the Workflow into the status tool, which writes the report when it is read
- **D.** Marked as not retryable, so a failure stops the run and leaves the rows as they are

**6.** `get_report_status` takes a run ID and returns the report. A user from another company passes a run ID they guessed and gets the report. What was missing? *Choose one.*

- **A.** A longer run ID, so that guessing one becomes practically impossible
- **B.** A check that the run's tenant matches the caller's company
- **C.** A rate limit on the status tool, so guessing many run IDs takes too long
- **D.** Run IDs built from a hash of the company and a timestamp

**7.** Developers keep typing the same eight-line prompt to copy a step, changing only the step number each time. What is the best way to reuse it in Claude Code? *Choose one.*

- **A.** A command or skill in the repo's `.claude/` folder, taking the step number
- **B.** Put the whole prompt in `CLAUDE.md`, so the agent runs it at the start of each session
- **C.** A `SessionStart` hook that asks which step to copy whenever a session opens
- **D.** A saved prompt in the team wiki, which each developer pastes in and edits

**8.** A learner is about to have Claude in the Code tab add a Workflow with five ordered steps across several files. They want to read and agree on the approach before any source file changes. What should they do? *Choose one.*

- **A.** Choose Accept edits, then read each change in the diff view after it has landed
- **B.** Ask Claude to describe its approach, then switch to Bypass permissions to save time
- **C.** Choose Plan mode, review the plan Claude proposes, then switch to a mode that edits
- **D.** Turn on Worktree, so the edits wait on their own branch until the learner reads them

**9.** A status tool returns the Workflow's entire saved state, including every page of raw sales data. Answers get slow. What should it return? *Choose one.*

- **A.** The saved state, paged into chunks of 100 rows, and a cursor for more
- **B.** The last 50 log lines from the run, so the model can see how far it got
- **C.** The full saved state, with long field names shortened to save tokens
- **D.** The run's status, the current step, and the finished report when it is done

**10.** A run fails at step three with "Neon timeout" and stops after its retries. Which tool response helps the model most? *Choose one.*

- **A.** "failed", so the model knows the job is over and can tell the user to try again later
- **B.** The error text from Neon, so the model can explain the timeout to the user
- **C.** The failed step, a plain reason, and what to do next, such as starting a new run
- **D.** A status of "retrying", so the user waits for the run to recover

**11.** A Workflow step must retry an outside API in an hour, and nothing needs to run meanwhile. What should it use? *Choose one.*

- **A.** A `setTimeout` of one hour inside a `step.do`, so the timer runs as part of the saved step
- **B.** A loop inside a step that checks the clock until an hour has passed, then calls the API
- **C.** `step.sleep` for an hour: the run pauses without using CPU and resumes after the wait
- **D.** A cron trigger every hour that calls the API for every run that is waiting to retry

**12.** A manager approved a report two days ago. They were removed from the company before the publish step runs. What should the publish step do? *Choose one.*

- **A.** Re-check the approver's current membership and role just before publishing, and stop if they're gone
- **B.** Publish, because the approval was valid when it was given and is saved in the Workflow's state
- **C.** Publish, then send the remaining managers a note that the approver has since left the company
- **D.** Restart the Workflow from the beginning, so a new manager approves the report from scratch

**13.** A report Workflow waits in `step.waitForEvent` for an approval. How does the `approve_report` tool resume it? *Choose one.*

- **A.** It starts the Workflow again with an `approved` flag, so the new run skips straight to publishing
- **B.** It writes `approved` to Workers KV, and a loop in the Workflow checks KV every few seconds
- **C.** It redeploys the Worker, which wakes every waiting Workflow run so each one checks for approval
- **D.** After checking the caller may approve, it sends that one run the event type the step is waiting for

**14.** A developer names Workflow steps with the time, such as `step.do("load-" + Date.now(), ...)`. After a restart, finished steps run again. Why? *Choose one.*

- **A.** `Date.now()` is blocked in Workflows, so the name becomes empty and the step can't save its result
- **B.** Saved results are matched by step name, so a name that changes never matches and the step reruns
- **C.** Step names must be shorter than ten characters, and longer names make the step's result fail to save
- **D.** Each restart deletes the saved results, and the time in the name has nothing to do with it

**15.** A Workflow step returns the full year of raw sales rows, about 60 MB, so the next step can use them. What is the better design? *Choose one.*

- **A.** Return the rows as they are, as Workflows store any step result, whatever its size
- **B.** Split the year into twelve steps that each return a month of rows, so each result stays under the limit
- **C.** Keep the rows in a module variable, so the next step can read them without saving anything at all
- **D.** Write the rows to Neon, returning a small reference from the step for the next step to read

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. C.** Durable execution saves each finished step's result, so a resumed run skips it. (A) and (B) describe a job with no durability, and (D) invents a check the platform doesn't make. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**2. B.** Only a step's result is saved; code outside steps may run again when the run resumes. (A), (C) and (D) invent causes. *Domain 1, Agents and Workflows (1.3 Agent Pattern Diagnosis). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**3. A.** A tool starts long work and returns a handle the model can check. (B) still holds one call open for the whole job, and the server doesn't control the client's timeout, (C) keeps long work in one call, and (D) assumes a stateless server can push into the chat later, leaving the model with no handle. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/)

**4. D.** Waiting for an outside event is what `step.waitForEvent` does, using no CPU while paused. (A) polls from a second system, (B) waits the full two days even when approval comes early and misses a late one, and (C) adds a second system for no gain. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/)

**5. B.** Steps are retried, so each must give the same result if it runs twice. (A) doesn't stop retries after a real failure, (C) mixes reading with writing, and (D) leaves partial data. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

**6. B.** Every lookup checks ownership against the caller's company. (A) and (D) rely on IDs being hard to guess, and (C) slows guessing but doesn't stop a correct guess. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**7. A.** A shared, parameterised command or skill makes a repeated procedure one step. (D) still means pasting and editing by hand every time, (B) runs it when nobody asked, and (C) fires on every session instead of when someone wants a copy. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.4 Who starts a skill: you or the agent](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/commands-and-who-may-start-them/)

**8. C.** Plan mode explores the code and proposes a plan without editing source files, so the approach is agreed first. (A) reviews after the change, (B) removes the checks it was meant to give, and (D) still edits files, only on another branch. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**9. D.** Shape the result to what the model needs. (A) still feeds raw data to the model a page at a time, (B) gives noisy logs instead of a status and result, and (C) trims a little text while every page of raw data still comes back. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**10. C.** A useful failure says where, why and what next. (A) is too thin, (B) passes on internals without saying what to do, and (D) misreports a run that has stopped. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/)

**11. C.** Durable sleeps are part of the Workflow, survive redeploys and cost nothing while waiting. (A) holds a step open past what a step should run, and the timer doesn't survive a restart, (B) burns CPU for an hour, and (D) rebuilds by hand the waiting a Workflow already gives you. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**12. A.** Authority is checked at the moment of the consequential action, not only when the work began. (B) trusts a right that no longer exists, (C) publishes first and reports later, and (D) redoes all the work when the step only needed to stop. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/)

**13. D.** A waiting run resumes when an event of the expected type is sent to that instance. (A) starts a second run and leaves the first waiting, (B) replaces a durable wait with polling, and (C) has nothing to do with resuming a run. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**14. B.** Step names must be fixed, as the Workflow matches each step with its saved result by name. (A) invents a rule; the problem is a name that changes; (C) invents a length limit; and (D) is false; keeping results across restarts is the point of durable execution. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**15. D.** Step results are saved and have size limits, so large data goes to storage and steps pass references. (A) ignores the limits on saved step results, (B) shrinks each result but still saves the raw data in the Workflow's state, and (C) keeps data in memory, lost the next time the run resumes on another machine. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-13-cloudflare-workflows/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: every Workflow run carries the tenant envelope, and status and approval tools refuse another company's runs
- [ ] Authority at run time: a test demotes the approver between approval and publish, and the report is not published
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing a report being started, checked until it finishes, and approved in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-13-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- [Rules of Workflows](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)
- [Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/)
- [Workflows pricing](https://developers.cloudflare.com/workflows/reference/pricing/)

---

← [Step 12: Background Work with Queues](../step-12-queues/) · [Roadmap](../README.md#roadmap) · [Step 14: Long-Running Work with Tasks](../step-14-tasks/) →
