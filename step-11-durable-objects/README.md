# Step 11: Per-User State with Durable Objects

Some state can't wait a minute to be consistent and doesn't belong in the business database: a draft order a user builds over several tool calls, or a count of how many times they called a write tool this minute. Your MCP server keeps that kind of state in Cloudflare Durable Objects. A Durable Object is one named object (for example, one per user) with its own storage, and every request for that name reaches the same object, so reads and writes are strongly consistent. The objects are defined and bound inside the same Worker that serves `/mcp`, and the server's tools call them.

> 🏬 **Stockroom's ask:** Reps build an order over several messages, and one customer's script once hammered the write tools. Stockroom wants a draft order that survives between messages and an exact per-user rate limit.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

> **Note:** The book mentions Durable Objects only in passing (in the connectors field guide), not in a lesson yet. The lessons below give the ideas this step relies on. Use the [Durable Objects docs](https://developers.cloudflare.com/durable-objects/) for the feature itself.

- [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/). Why the Worker keeps nothing in memory, and why state needs a shared place every copy can reach.
- [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/). A plan check on every call, which needs an exact per-user count.
- [18.11 Can one company's answer reach another by accident?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/one-order-slip-per-request/). Nothing on a shared note, and where call counts for rate limits belong.
- *Optional:* [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/). Keeping one user's state from leaking into another's.

**Official docs.** Keep these open while you build:

- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/). Naming, storage, consistency and alarms.
- [Cloudflare: rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). Cloudflare's built-in alternative for simple rate limits, to compare with your own. Its counts are approximate and kept per location, so it can't give an exact per-user limit.
- [Cloudflare: MCP handler API](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/). Why the stateless handler keeps no session, and where cross-request data should live instead (a Durable Object is one of the answers).

## Why this step matters

Client servers need limits and multi-call flows: "no more than 20 orders a minute", "build the order, review it, then submit". Workers KV is too slow to agree with itself for this, and Neon is the wrong place for short-lived drafts and counters. Durable Objects give each user their own consistent little store right next to your server. Your `/mcp` handler stays stateless, as Cloudflare's handler docs recommend: the Durable Object holds application state behind the verified user ID, not an MCP session.

## Why this technology in an MCP server: Cloudflare Durable Objects

- **What it is.** A Durable Object is a named instance of a class, such as one per user, with its own storage. Every request for that name reaches the same object, so its reads and writes are strongly consistent, and it can set alarms.
- **Why an MCP server uses it.** The Worker is stateless and KV can be briefly out of date, but some MCP state must be exact: a draft order built over several tool calls, a rate limit, a user's event subscriptions. A Durable Object gives each user that exact state right next to your server. Cloudflare's handler docs point to Durable Objects for exactly this: durable data behind an authenticated handle, while the MCP handler itself stays stateless.
- **What it solves.** Lost or conflicting state across tool calls, and limits that two parallel calls could both slip past.
- **Alternatives.** Rows in Postgres with locking (slower and adds database load), an external store such as Redis, or Cloudflare's built-in rate-limiting binding for simple limits (approximate and counted per location, not exact).

**In the Agent Factory Stack.** Durable Objects are one of the Cloudflare services the stack adds only when a step needs them, and one of the parts that ties you to Cloudflare. See [Cloudflare services, one at a time](../docs/agent-factory-stack.md#cloudflare-services-one-at-a-time) in the stack guide.

## What you will learn

- Explain what a Durable Object is: one named instance per key, with its own storage and strongly consistent reads and writes
- Define a Durable Object class and bind it to your MCP server's Worker
- Route each signed-in user to their own object, and call it from tool handlers
- Build a multi-call flow (a draft order) whose state lives in the object
- Enforce a per-user rate limit for write tools, with a clear error the model can act on
- Use an alarm to clean up stale state, and know when Durable Objects are the wrong choice

## What you will build

A `UserState` Durable Object, one per signed-in user, that holds a draft order and a rate-limit counter. New tools `add_to_draft`, `view_draft`, `clear_draft` and `submit_draft` build an order over several calls, and `submit_draft` writes it to Neon through `create_order`. Every write tool checks the user's rate limit first, and an alarm clears drafts left untouched for a day.

## Key concepts

- **Durable Object**: A class whose instances each have a unique name, private storage and a single place where they run.
- **Strong consistency per key**: All requests for one name reach one object, so two calls can't both read a stale count.
- **Routing by ID**: Turning the signed-in user's ID into the object's name, so users never share an object.
- **Alarms**: A timer an object sets for itself, used here to expire stale drafts.
- **Right tool for the job**: Durable Objects for small per-key state, Neon for business records, KV for data that can be a little stale.

## Outline

1. Where state is allowed in a stateless server
2. Durable Objects in one picture
3. Defining and binding the `UserState` object
4. A draft order built over several tool calls
5. Per-user rate limits
6. Alarms for clean-up
7. A stateless handler with stateful objects behind it
8. Testing in Claude and ChatGPT

## Prerequisites

- [Step 10](../step-10-skills-over-mcp/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 10 code into `step-11-durable-objects/`.**

```text
Copy my step-10 code into step-11-durable-objects/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-11 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and plan the Durable Object.**

```text
Read the Cloudflare Durable Objects docs (https://developers.cloudflare.com/durable-objects/) and explain Durable Objects in plain words: naming, storage, consistency and alarms. Then plan a UserState Durable Object for this MCP server, one per signed-in user, holding a draft order and a rate-limit counter. Confirm that the /mcp handler stays stateless (createMcpHandler) and explain how keeping state in a Durable Object differs from the old McpAgent pattern of one Durable Object per MCP session.
```

**3. Create and bind the object.**

```text
Create the UserState Durable Object class, add its binding and an exports entry (exports.durableObject with storage "sqlite") to cloudflare.config.ts, and add a helper that gets the signed-in user's object with the step 7 tenantObjectName helper (org:<orgId>:user:<userId>). Explain why the name must come from the verified company and user IDs and never from tool input, and add a test that two users with the same user ID in different companies never share an object.
```

**4. Build the draft order tools.**

```text
Add add_to_draft, view_draft, clear_draft and submit_draft. Keep the draft in the user's UserState object. submit_draft should validate the draft, create the order in Neon with the existing create_order logic, and clear the draft only after the order is saved. Set the right tool annotations.
```

**5. Add a per-user rate limit.**

```text
Add a rate limit in UserState: at most 20 write-tool calls per user per minute. Check it at the start of every write tool, and when it's exceeded return a clear, recoverable error that tells the model when to try again.
```

**6. Clean up with an alarm.**

```text
Set an alarm in UserState that clears a draft left untouched for 24 hours. Explain what happens to the object when no requests arrive.
```

**7. Deploy and test.**

```text
Deploy, then give me prompts to try in Claude and ChatGPT that build a draft order over several messages, submit it, and trigger the rate limit. Some clients run "parallel" calls one after another while the limit refills, so ask for enough calls to pass it at that pace, and prove the limit in a unit test with truly simultaneous calls. Show me the Durable Object namespace with cf (npx cf durable-objects namespaces list).
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** Two write calls from the same user arrive at the same moment, and a per-user rate limit stored in Workers KV lets both through when only one should pass. What change fixes it? *Choose one.*

- **A.** Keep the count in a Durable Object named for the user, which takes calls in turn
- **B.** Lower the KV expiry for the count to one second, so the stored value is always fresh
- **C.** Check the rate limit twice in a row before allowing the write, so stale reads are caught
- **D.** Keep the count in a module-level variable, because each user always reaches the same Worker

**2.** A developer names each user's Durable Object from a `userId` argument that the model passes to `add_to_draft`. What is the risk, and what is the fix? *Choose one.*

- **A.** None, as long as the tool's schema checks that `userId` is a valid user ID format
- **B.** The object may not exist yet; create it first in a separate tool call made by the model
- **C.** The names may clash; add a random suffix and store it, so two users never collide
- **D.** The model could reach another user's draft; name it from the verified company and user

**3.** A user builds a draft order over several messages, then disappears. Drafts pile up for months. Which Durable Object feature handles this? *Choose one.*

- **A.** A cron job in a separate Worker that lists every object in the namespace and deletes old ones
- **B.** An alarm the object sets for itself, which clears the draft if it hasn't been touched for a day
- **C.** A KV expiry on the draft's key, so storage forgets it automatically after twenty-four hours
- **D.** A tool the model calls at the end of each conversation, telling the object to clear itself

**4.** A team proposes storing all orders in Durable Objects, one per user, instead of Neon. Why does the bootcamp keep orders in Neon? *Choose one.*

- **A.** Durable Object storage has no transactions, so an order and its lines could be half saved
- **B.** Each Durable Object can hold only 10 GB, which a busy user's orders would fill
- **C.** Orders are business records, queried across users under row-level security, in Neon
- **D.** Durable Objects can't run SQL, so orders couldn't be filtered or sorted

**5.** When a user hits the write limit, the tool returns `{"error":"429"}`. The model keeps retrying immediately. What should the tool say? *Choose one.*

- **A.** A named error code such as `RATE_LIMITED`, which the model already knows means it should wait
- **B.** That the limit is reached, when the user can try again, and that retrying sooner won't work
- **C.** An HTTP 429 status with a `Retry-After` header, so the client's own retry logic backs off first
- **D.** The current usage count and the limit, so the model can work out for itself what to do

**6.** `submit_draft` writes the draft to Neon through `create_order` and then clears the draft. A network error happens after the order is saved but before the draft is cleared. The user retries. What should the design guarantee? *Choose one.*

- **A.** That the retry creates a second order, because the user asked to submit the draft again
- **B.** That the retry fails until an admin clears the draft by hand, to avoid double orders
- **C.** That the draft is cleared before the order is written, so a failure never leaves a draft behind
- **D.** That the retry sees the order already exists for that draft, so it doesn't create it twice

**7.** A learner wants Claude to try two designs for the draft-order Durable Object at once, in two Code tab sessions on the same repository, without one session's edits touching the other's files. What should they turn on? *Choose one.*

- **A.** Worktree for each session, so each one works on its own branch in its own folder
- **B.** Plan mode in both sessions, so neither one writes until the learner has approved it
- **C.** Split view, so the learner can watch both sessions edit the same folder side by side
- **D.** Accept edits in only one session, so the other one asks before it changes any file

**8.** A Durable Object wraps a slow call to an external API in `blockConcurrencyWhile` before updating the draft. Other calls for the same user now wait. Why? *Choose one.*

- **A.** The awaited call holds the object's storage lock, which also blocks other users' objects
- **B.** One object serves all of a user's requests, and this code holds the rest until the slow work ends
- **C.** The external API rate-limits by object name, so the other calls are rejected
- **D.** The object restarts after each awaited call, so later requests wait for it to warm up

**9.** A repository has two similar files, `draft-order.ts` and `draft-orders.ts`. Asked to fix the draft limit, Claude Code edits the wrong one. How should the developer prompt to avoid this? *Choose one.*

- **A.** Describe the draft limit in more detail, so the agent can find the right code
- **B.** Raise the effort level, so the agent spends longer searching for the right file to edit
- **C.** Name the exact file with an @ reference, and ask for a plan before any change is made
- **D.** Ask Claude to search the repo for every file mentioning the draft limit and update them all

**10.** A test of the draft tools passes alone but fails when run with the rate-limit tests. Both use the same test user. What is the most likely cause? *Choose one.*

- **A.** The tests run in parallel, and one Durable Object can't serve two test files at once
- **B.** The test environment resets object storage between files, so the draft tests lose their setup
- **C.** The tests share one object, so the rate-limit tests use up the draft tests' calls
- **D.** Durable Objects keep state in memory only, so the draft tests read stale values

**11.** A learner adds a `DraftOrder` Durable Object class and its binding, but the deploy fails, saying the new class needs a migration. What should they add? *Choose one.*

- **A.** A SQL migration in the Neon migrations folder that creates a `draft_orders` table for the object
- **B.** A new name for the class, as Durable Object classes can't share a Worker with the `/mcp` handler
- **C.** A `nodejs_compat` flag in `cloudflare.config.ts`, as Durable Objects need Node.js APIs to start
- **D.** An `exports` entry in `cloudflare.config.ts`: `DraftOrder: exports.durableObject({ storage: "sqlite" })`

**12.** How should `add_to_draft` reach the same user's draft object on every call, whichever copy of the Worker answers? *Choose one.*

- **A.** Create the object with `newUniqueId()` on each call, so each call gets a fresh object with no old state
- **B.** Build the name with the tenant helper from the verified IDs, then get the object with `idFromName`
- **C.** Keep the object's stub in a module variable after the first call, so later calls reuse the same object
- **D.** Pick one of ten objects at random for each call, so the load is spread across several objects

**13.** Where does a draft order kept by a Durable Object survive the object being restarted or moved? *Choose one.*

- **A.** In the object's own storage, written before it replies, since class fields are lost when it restarts
- **B.** In the object's class fields, as a Durable Object keeps its memory for as long as its name exists
- **C.** In Workers KV, written by the object after each change, so that any Worker can read the draft faster
- **D.** In a global variable in the Worker, so the draft is available to every object that needs it

**14.** A company's daily import quota must be shared by all of its users. How should the Durable Object for it be named? *Choose one.*

- **A.** One object per user, named `org:<orgId>:user:<userId>`, so each user's imports are counted where they work
- **B.** A counter in Workers KV per company, updated by each import before the import begins
- **C.** One object per company, named from the company ID alone, such as `org:<orgId>:quota`
- **D.** A counter in each copy of the Worker's memory, added up from all copies once a day

**15.** To keep it simple, a developer puts every company's rate limits in one Durable Object named `limits`. Under load, every write slows down. Why? *Choose one.*

- **A.** Durable Objects have a small fixed storage limit, so one object can't hold every company's rate limits
- **B.** The object is in one region, and every request is slow because Workers can't reach other regions
- **C.** Durable Objects charge for each key they store, so the object slows down once the bill rises
- **D.** One object runs its requests one at a time, so a single object for everyone becomes a bottleneck

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. A.** A Durable Object gives strongly consistent per-key state, so two calls can't both read a stale count. (B) and (C) keep an eventually consistent read, and (D) is wrong, because users reach many copies. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**2. D.** Object names come from the tenant helper and the token, such as `org:<orgId>:user:<userId>`. (A) checks the format, not whose ID it is, (B) misses the risk, and (C) breaks routing to the same object. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**3. B.** An object can set an alarm for itself and clean up its own state. (A) needs a list of objects you don't keep, (C) uses the wrong store, and (D) depends on the model remembering. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**4. C.** Durable Objects hold small per-key state, while business records, reports across users and row-level security belong in Neon. (A) is false because Durable Object storage supports transactions, (B) misjudges the limit, which one user's orders would not reach, and (D) is false because SQLite-backed Durable Objects run SQL. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.1 Why move the data out of the code?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/why-a-database-now/)

**5. B.** A clear error says what happened and what to do next. (A) names the problem but not when to try again, (C) speaks to the HTTP client, which doesn't retry the model's tool calls, and (D) gives numbers without the reset time or the advice to stop retrying. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/)

**6. D.** Make the submit idempotent, for example with a draft or request ID stored with the order. (A) duplicates, (B) blocks the user, and (C) can lose the order. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

**7. A.** With Worktree on, each session gets its own Git worktree and branch, so their edits stay apart. (B) stops both from building, (C) only changes how the sessions are shown, and (D) still lets both edit the same files. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**8. B.** Each object is one place where a key's requests are handled, and `blockConcurrencyWhile` holds the others until it finishes, so slow work inside it delays them all. (A), (C) and (D) are false. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**9. C.** Give precise context and check the plan before edits. (A) adds detail but still leaves the agent to choose between two similar files, (B) costs more without removing the ambiguity, and (D) finds both files again and still leaves the agent to choose. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**10. C.** Tests that share a user share one object, so state leaks between them; give each test its own user or reset the state. (A), (B) and (D) are false. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [13.11 Tests first: the TDG loop](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/)

**11. D.** Durable Object classes are created, renamed and deleted through `worker.exports` in `cloudflare.config.ts` (it replaced Wrangler's `migrations` list), which tells Cloudflare about the class and its storage. (A) confuses the object's own storage with the business database; (B) is false; this bootcamp binds them in the same Worker; and (C) is not needed; Node.js compatibility is on by default from 2026-08-04, and it's unrelated. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**12. B.** The same name always leads to the same object, so `org:<orgId>:user:<userId>` from the token finds that user's draft. (A) loses the draft on every call, (C) keeps state in one copy's memory, which other copies don't have, and (D) scatters one user's draft across objects. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**13. A.** A Durable Object can be evicted when idle; its storage persists, its in-memory fields don't. (B) assumes memory lives forever, which it doesn't, (C) adds a slower, eventually consistent copy and gives up the strong consistency, and (D) keeps state in memory the bootcamp forbids. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**14. C.** Company-wide state gets one object per company, so every user's request goes through the same counter. (A) gives each user their own quota, so the company limit is never enforced, (B) can let two imports through at once, since KV is eventually consistent, and (D) loses counts and can't enforce a limit in time. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**15. D.** Durable Objects scale by having many objects, one per key; a single object for everything becomes the bottleneck. (A) blames storage, but the slowdown comes from every request queuing for one object; (B) misreads it; the issue is one object serving everyone, not where it is; and (C) invents a pricing rule that slows objects down. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-11-durable-objects/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: every Durable Object is named from the company and user (`org:<orgId>:user:<userId>`), never from tool input, and the cross-tenant suite still passes
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing a draft order built over several messages and submitted, plus the rate-limit error, in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-11-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Cloudflare: Model Context Protocol](https://developers.cloudflare.com/agents/model-context-protocol/)

---

← [Step 10: Skills over MCP](../step-10-skills-over-mcp/) · [Roadmap](../README.md#roadmap) · [Step 12: Background Work with Queues](../step-12-queues/) →
