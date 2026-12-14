# Step 14: Long-Running Work with Tasks

Handle work that takes longer than a single request, such as reports, imports and batch jobs, using the MCP Tasks extension so the client can start, track and retrieve results later. The work itself keeps running on the Cloudflare Workflow you built in step 13, and Tasks becomes the standard MCP face for it.

> 🏬 **Stockroom's ask:** Stockroom wants its long jobs to appear as standard MCP tasks, so Claude can track progress and fetch the result without Stockroom's own status tools.

> **Note:** Tasks (`io.modelcontextprotocol/tasks`) is a Beta extension on its way into the core spec. Anthropic announced on November 24, 2026 that Tasks is generally available in Claude and Claude Code for Pro, Max and Ultra plans, and still rolling out to Team and Enterprise. Check the [client support matrix](https://modelcontextprotocol.io/extensions/client-matrix) for ChatGPT and other clients, and keep the step 13 tools as the fallback.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

> **Note:** The book covers the Tasks extension in one section of lesson 20.14 and as an optional lab task, not in a full lesson yet. Use the [MCP Tasks docs](https://modelcontextprotocol.io/extensions/tasks/overview) to fill the gaps.

- [20.14 How does a program sign in with no person?, section "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension). Task handles, `tasks/get` and `input_required`.
- [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/). Waiting on long work.
- [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/). Tasks is in beta, and how fallbacks work.

**Official docs.** Keep these open while you build:

- [MCP: Tasks](https://modelcontextprotocol.io/extensions/tasks/overview). Task handles, `tasks/get` and the task lifecycle.
- [Extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix). Current Claude and ChatGPT support.
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/). The engine behind each task.

## Why this step matters

Real business operations don't always finish in seconds. In step 13 the model had to call your own status tool to check on a job. Tasks is the standard way to do the same thing, so hosts that support it can track the job, show its progress and fetch the result without custom tools.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-tasks-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-tasks-light.png">
  <img src="../assets/diagram-tasks-light.png" alt="Claude starts generate_sales_report and gets a task handle at once. A Cloudflare Workflow runs the job while Claude keeps working. The task moves to input_required, an elicitation form asks the user to confirm an 18-month report, the answer returns through tasks/update, the Workflow resumes, and Claude receives the finished report." width="100%">
</picture>

## Why this technology in an MCP server: The MCP Tasks extension

- **What it is.** Tasks is the MCP extension for long-running work: a call returns a task handle right away, and the client checks it with `tasks/get` until the result is ready.
- **Why an MCP server uses it.** In step 13 the model had to use your own status tools. Tasks is the standard way to do the same thing, so any host that supports it can track progress and fetch results from any server without custom tools.
- **What it solves.** Every server inventing its own start-and-check tools, and long calls that time out or block the conversation.
- **Alternatives.** Custom status tools (kept as the fallback for clients without Tasks support) or progress notifications on a long-held request, which still times out.

**In the Agent Factory Stack.** Tasks put an MCP protocol face on the step 13 Workflow, so one capability spans two layers of the stack. See [Cloudflare services, one at a time](../docs/agent-factory-stack.md#cloudflare-services-one-at-a-time) in the stack guide.

## What you will learn

- Understand the task lifecycle: create, poll or notify, complete, retrieve the result
- Turn a slow tool into a task-based tool
- Back each task with the Cloudflare Workflow instance from step 13, so a task handle maps to a Workflow run
- Keep step 13's status tools as the fallback for clients that don't support Tasks yet
- Report progress and handle cancellation
- Pause a task for the user's answer (the `input_required` status, answered with `tasks/update`), using an elicitation form, for example to confirm a very large report before it runs
- Show task status and results with an MCP Apps widget

## What you will build

The step 13 `generate_sales_report` Workflow, now exposed as an MCP task: starting it returns a task handle (the Workflow instance ID, checked against the caller's company), the client reads progress and the finished report through `tasks/get`, cancelling the task terminates the Workflow run, and a `TaskStatus` widget shows progress and then the report. `start_sales_report` and `get_report_status` stay as the fallback for clients without Tasks support.

## Key concepts

- **Task handle**: An ID the client keeps for work that outlives a request, and checks with `tasks/get`.
- **Task lifecycle**: Working, input required, completed, failed or cancelled, each mapped from the Workflow instance's status.
- **Handle to Workflow run**: Each task ID is one Workflow instance, so any copy of the stateless Worker can answer for it.
- **Ownership check**: Every `tasks/get` and cancel verifies the task belongs to the caller's company, so a guessed ID reveals nothing.
- **Progress and cancellation**: Keeping the user informed and in control.
- **Fallback tools**: Plain start and status tools for clients that don't support Tasks yet.

## Outline

1. Why synchronous tools fall short
2. The Tasks extension
3. Implementing a task on Cloudflare
4. Progress, cancellation and errors
5. A task-status widget

## Prerequisites

- [Step 13](../step-13-cloudflare-workflows/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 13 code into `step-14-tasks/`.**

```text
Copy my step-13 code into step-14-tasks/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-14 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Check the Tasks extension's current client support, then plan.**

```text
Read the MCP Tasks extension docs linked in this step and explain the task lifecycle. Then plan how to expose the generate_sales_report Workflow from step 13 through the Tasks extension: how a task handle maps to a Workflow instance, how status and results are read, and how the step 13 status tools stay as a fallback.
```

**3. Turn the Workflow into a task.**

```text
Make generate_sales_report task-based: starting it creates a Workflow instance and returns a task handle right away, and tasks/get reads the instance's status. Keep start_sales_report and get_report_status working for clients without Tasks support.
```

**4. Add progress and cancellation.**

```text
Report progress from the Workflow's steps, support cancellation by terminating the Workflow instance, and return the saved report as the task's result. When a report would cover more than a year of orders, move the task to input_required with an elicitation form that states the size and asks the user to confirm, have the Workflow wait for the answer (step.waitForEvent), and continue or cancel when the client sends it with tasks/update. Check that the answer comes from the same company and user who started the task, and that this user is still a member of that company when the answer arrives (a task whose user was removed while it waited is cancelled with a clear reason).
```

**5. Show it in the UI.**

```text
Add a TaskStatus widget that shows progress and then the finished report.
```

**6. Test it.**

```text
Add tests that a task ID from another company is refused and that cancelling a task terminates its Workflow run. Then deploy and give me a test plan for starting, watching, cancelling and retrieving a report in each client.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A client supports the Tasks extension and calls `generate_sales_report`. What should the server return immediately? *Choose one.*

- **A.** The finished report, after waiting inside the call for the Workflow to complete
- **B.** A task handle, the Workflow instance ID, which the client checks with `tasks/get`
- **C.** A widget that polls the server every second until the report is ready to show
- **D.** The Workflow's first step result, so the client sees early output while the rest runs

**2.** A learner wants to try their deployed step 14 server from Claude Code, as a remote MCP server reached over HTTP at its `/mcp` URL. Which command adds it? *Choose one.*

- **A.** `claude mcp serve`, run with the server's `/mcp` URL as its first argument
- **B.** `claude mcp add --transport stdio stockroom` followed by the server's URL
- **C.** `claude mcp add-json stockroom` followed by the server's URL
- **D.** `claude mcp add --transport http stockroom` followed by the server's URL

**3.** A client calls `tasks/get` with a task ID from another company. The task exists. What should the server return? *Choose one.*

- **A.** After an ownership check, the same answer as for a task that doesn't exist
- **B.** The task's status only, without the result, because status reveals nothing sensitive
- **C.** An error saying the task belongs to another company and the caller has no access
- **D.** The task and its result, because only the client that started a task knows its ID

**4.** A user cancels a task in the client. The task shows cancelled, but the report is published an hour later. What was missing? *Choose one.*

- **A.** A widget event that hides the report once the task has been cancelled
- **B.** A cancel handler that terminates the Workflow run behind the task
- **C.** A shorter timeout on the publish step, so it fails before it runs
- **D.** An idempotency key on the publish step, so it never runs twice

**5.** ChatGPT doesn't support Tasks yet. A user there asks for the year-end report. What should happen? *Choose one.*

- **A.** The server should return a task handle, which ChatGPT polls on its own
- **B.** The server should queue the report and email it to the user when it is done
- **C.** The plain `start_sales_report` and `get_report_status` tools still do the job
- **D.** The server should return a `resource_link` to a report that fills in later

**6.** Two copies of the Worker answer two `tasks/get` calls for the same task. One returns `working` and the other `unknown task`. What is the likely cause? *Choose one.*

- **A.** The task's state was kept in one copy's memory; derive it from the Workflow instance instead
- **B.** The client called the wrong server URL for the second call, which lacks the Tasks extension
- **C.** Tasks only work with one copy of the Worker, so the deployment needs a single instance
- **D.** The Workflow instance was deleted between the two calls by the platform's cleanup job

**7.** A team maps Workflow states to task states. The Workflow reports `errored` after retries. Which task state fits? *Choose one.*

- **A.** `completed`, with the error inside the result for the model to read
- **B.** `input_required`, so the user can decide whether to try again
- **C.** `working`, because the Workflow may still retry on its own
- **D.** `failed`, with a clear reason the model can pass to the user

**8.** Halfway through wiring Tasks to the Workflow, a developer closes Claude Code for the night. Next morning they want to carry on with the same plan and history. What should they do? *Choose one.*

- **A.** Start a new session, and ask it to read `CLAUDE.md` and the recent diff
- **B.** Open a new session and paste in the code files that were changed yesterday
- **C.** Resume yesterday's session, then check its plan against the current files
- **D.** Resume yesterday's session, and carry on with the plan exactly as it stood

**9.** The task widget shows a progress bar. Progress jumps from 0% to 100% with nothing between. Users think it is stuck. What should change? *Choose one.*

- **A.** Send a progress update every second with the time elapsed so far
- **B.** Poll the status tool every second instead of every minute, so the bar moves
- **C.** Show a spinner instead of a bar, since true progress can't be known
- **D.** Report progress at each Workflow step, so the status shows real stages

**10.** A team asks why Tasks sits on a Workflow rather than replacing it. What is the best answer? *Choose one.*

- **A.** Tasks is how clients track the work; the Workflow is the engine that runs it
- **B.** Tasks only runs inside one tool call, so the Workflow carries work past it
- **C.** Workflows hold the tenant envelope, which the Tasks extension can't carry
- **D.** Tasks stores each step's result itself, so the Workflow just keeps a copy for safety

**11.** A year-end report is so large that the user should confirm it before it runs. The client supports Tasks and elicitation. What should the task do? *Choose one.*

- **A.** Fail with an error that asks the model to call the tool again with a `confirmed: true` argument
- **B.** Hold the original tool call open until the user replies in the chat to confirm the report
- **C.** Run the report first, then ask the user whether to keep it once the cost has already been spent
- **D.** Move to `input_required` with an elicitation form, answered with `tasks/update`, then go on

**12.** A client polls `tasks/get` for a running report every 100 milliseconds. What should it do instead? *Choose one.*

- **A.** Keep polling as fast as it can, so that the user sees the result at the very moment the report finishes
- **B.** Call `generate_sales_report` again each time, as the tool returns the latest status of the report
- **C.** Poll at a sensible interval, or wait for a status notice where supported, then fetch the result
- **D.** Hold one long `tasks/get` call open for as long as it takes, until the report is complete

**13.** A task has completed. How does the client get the report? *Choose one.*

- **A.** It calls `generate_sales_report` again with the same arguments, which returns the saved report
- **B.** It reads the Workflow's output in the Cloudflare dashboard and pastes it into the chat
- **C.** It asks for the task's result by ID, and the server first checks that the caller owns the task
- **D.** It already has the report, because the first response carried both the task handle and the result

**14.** Which tools on the server should become task-based? *Choose one.*

- **A.** Every tool, so the server is consistent and every client can handle all of its tools the same way
- **B.** Slow ones, such as a report that runs for minutes, while quick lookups stay as normal calls
- **C.** Only the destructive tools, so that each delete can still be cancelled while it is running
- **D.** None of them until every client that the server supports has added the Tasks extension

**15.** A member cancels a task, then a teammate in the same company calls `tasks/cancel` with the ID of the member's other running task. What should the server check? *Choose one.*

- **A.** Only that the caller is in the same company, as tasks belong to the company rather than to one user
- **B.** That the caller owns the task or has a role allowed to manage it, not just the same company
- **C.** Nothing extra: anyone who knows a task's ID may cancel it, as IDs are too long to guess
- **D.** Only that the task is still running, so a task that has already finished can't be cancelled by mistake

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. B.** A task returns a handle that maps to the Workflow run, and the client tracks it. (A) blocks the call, (C) builds polling into the UI, and (D) returns a partial result with no handle to track the rest. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**2. D.** A remote server is added with the HTTP transport and its URL. (A) runs Claude Code itself as an MCP server, (B) is for a local process started by a command, and (C) expects a JSON configuration, not a bare URL. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**3. A.** Every task lookup checks ownership, and a foreign task looks the same as a missing one. (B) and (C) leak existence, and (D) relies on secrecy. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**4. B.** Cancelling a task must stop the work behind it. (A) hides the result while the work still runs, (C) is unrelated, and (D) prevents a duplicate, not a cancelled run. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**5. C.** Keep step 13's plain tools as the fallback for clients without the extension. (A) assumes the client polls a task it doesn't support, (B) moves the result out of the chat, where the model can't check or use it, and (D) gives a link with no way to know when the report is ready. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/)

**6. A.** A task ID must map to durable state any copy can read, here the Workflow run. (B), (C) and (D) invent causes. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**7. D.** An errored run is a failed task, with a useful reason. (A) misreports success, (B) asks the user for input that won't fix it, and (C) hides a finished failure. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**8. C.** Resuming keeps the conversation, and checking the plan against the files catches drift. (A) loses yesterday's decisions, (B) gives code without the reasoning behind it, and (D) resumes but trusts a plan the files may no longer match. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/)

**9. D.** Real progress comes from the steps of the job. (A) shows time passing, not work done, (B) polls faster for a status that still only knows the start and the end, and (C) gives up information the Workflow's steps already have. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/)

**10. A.** Tasks is the protocol face that clients track, and the Workflow does the durable work. (B) is false because a task outlives the call that starts it, (C) is not the reason, and (D) is false. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/)

**11. D.** The `input_required` status pauses a task for the user's answer without blocking anything. (A) is the fallback for clients without elicitation, not the first choice when it is supported, (B) makes a long call longer, and (C) asks after spending. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**12. C.** Tasks are made for checking now and then; very fast polling adds load and makes nothing finish sooner. (A) loads the server for no gain, (B) would start a second report, and (D) turns a quick check back into the long call Tasks removed. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**13. C.** Retrieving the result is its own step in the task lifecycle, with the same ownership check. (A) would start the work again; (B) puts a person in the loop for something the protocol already does; and (D) is wrong: the first response returns only a handle. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**14. B.** Tasks are for work too long for one call, and making quick tools into tasks adds steps for nothing. (A) slows every quick answer; (C) confuses slow with dangerous; deletes need confirmation, not tasks; and (D) throws away a feature the fallback tools already cover. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.14 How does a program sign in with no person?, "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension)

**15. B.** Ownership checks apply to every task call, including get, cancel and update, and within a company too. (A) lets one user stop a colleague's work, (C) treats a hard-to-guess ID as permission, and (D) checks state but not who is asking. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-14-tasks/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: a task ID from another company is refused by `tasks/get` and by cancel
- [ ] Authority at run time: a test removes the user while the task waits in `input_required`, and the task is cancelled instead of continuing
- [ ] It works in claude.ai or Claude Desktop. If Claude doesn't support this extension yet, the rest of the server still works there and your NOTES.md records the support status from the [client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)
- [ ] It works in ChatGPT (custom MCP server), with the same exception and NOTES.md entry if ChatGPT doesn't support this extension yet
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing a report task running and finishing (or a note on client support if it isn't available yet) in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-14-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [MCP: Tasks](https://modelcontextprotocol.io/extensions/tasks/overview)

---

← [Step 13: Durable Jobs with Cloudflare Workflows](../step-13-cloudflare-workflows/) · [Roadmap](../README.md#roadmap) · [Step 15: Events](../step-15-events/) →
