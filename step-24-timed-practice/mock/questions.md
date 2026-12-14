# Connector Mock Exam A, in the CCDV-F 1.1 style

> ⏱️ **70 questions, 120 minutes.** Sit this only when [step 24](../README.md) tells you to, in one sitting, with every AI app closed and your code shut. Write your answers on paper or in your own `work/mock/my-answers.md` (one line each, such as `12. B`). Don't open [`answers.md`](answers.md) until you have answered all 70.

This mock uses the eight domains of the CCDV-F 1.1 exam guide in the same numbers as the book's [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/), which covers chapters 12 to 20: 2 on domain 1, 16 on domain 2, 9 on domain 3, 10 on domain 4, 2 on domain 5, 5 on domain 6, 13 on domain 7 and 13 on domain 8, in mixed order. Each question has four options and one right answer. The questions were written for this bootcamp. They are not the exam's own, and none is taken from the book's sample exam, from Mock B or from the practice questions in the steps.

**1.** A connector holds an Anthropic API key for running evals. A developer embeds the key in the widget's JavaScript so the widget can call the API directly. What should change? *Choose one.*

- **A.** Use a separate low-limit key for the widget, so a leak costs little
- **B.** Fetch the key at load time from a server tool, not the bundle
- **C.** Encrypt the key in the bundle and decrypt it at runtime in the widget
- **D.** Keep the key on the server, and have the widget call a server tool

**2.** A team's server exposes resources, tools and prompts. They want product managers to pick "Draft quarterly summary" from a menu, with a quarter as input. Which primitive fits? *Choose one.*

- **A.** A tool with a `quarter` input that the model calls on its own
- **B.** A resource at `summary://{quarter}` that the host attaches
- **C.** A list-changed notification sent when each quarter starts and ends
- **D.** A prompt with a `quarter` argument, picked by a person

**3.** A model keeps calling `get_order` with order numbers like "#1042", while the tool expects "1042", and returns "not found". Which change most directly fixes it? *Choose one.*

- **A.** Add a system message telling the model to strip the hash sign from order numbers before calling
- **B.** Force the tool to be called on every turn, so the model has more chances to get it right
- **C.** State the format in the parameter's description with an example, and name it in the error
- **D.** Add a second tool that accepts numbers with a hash sign and calls the first one

**4.** After adding a feature, Claude Code reports "Done, all 42 tests pass." The team's rule is that a reviewer must be able to check every claim in a pull request without rerunning the work, and reviews happen the next morning. What should the developer ask Claude for before opening the pull request? *Choose one.*

- **A.** The names of the 42 tests it says passed, grouped by file
- **B.** A plain-English summary of what changed and why it changed
- **C.** The exact commands it ran, their full output, and the diff
- **D.** A second agent's review that confirms the feature is done

**5.** A developer puts `"Always use list_orders for any question about money"` in the server's instructions. Now the model calls `list_orders` for totals and floods its context. What is the better fix? *Choose one.*

- **A.** Add a second instruction telling the model to use `get_sales_summary` for totals and sums
- **B.** Remove the broad rule, and say in each tool's description which question it answers
- **C.** Make `list_orders` return totals as well as rows, so either tool works
- **D.** Lower the page size of `list_orders`, so that the flood is a little smaller

**6.** A skill served over MCP includes a script and a reference file. The client lists the skill but loads the script only when the model asks for it. What is this called? *Choose one.*

- **A.** Progressive disclosure: short metadata first, the rest when needed
- **B.** Lazy authorization: the script is checked only when it is used
- **C.** Eventual consistency: the script arrives after the skill's text
- **D.** Context compaction: the client summarizes the skill to save space

**7.** An OAuth flow starts, but the client can't find where to sign in. The server returns a 401 with no other information. What is missing? *Choose one.*

- **A.** A `WWW-Authenticate` header that names the server's resource metadata
- **B.** A link to the login page, placed in the description of every tool on the server
- **C.** A 302 redirect from `/mcp` to the authorization server's home page
- **D.** A cookie that tells the client which authorization server to use

**8.** An MCP server's description for `search_policies` reads "Search." The model rarely calls it, and users get generic answers. Which change helps most? *Choose one.*

- **A.** Rename it to `search`, which is shorter and easier for the model to match
- **B.** Say what it searches, when to use it, what it returns, and when it will abstain
- **C.** Mark it `readOnlyHint: true`, so the model knows that it is safe to call
- **D.** Call it automatically on every user message, before the model writes its answer

**9.** A team wants to compare two tool descriptions for `find_products`. Which evaluation is most defensible? *Choose one.*

- **A.** Run each on the same 20 prompts once, and keep the higher-scoring one
- **B.** Have a judge model score both descriptions against a rubric
- **C.** Run fixed prompts several times with each version, and compare the pass rates
- **D.** Run live traffic on each for a day, and compare error rates

**10.** A webhook handler for Stripe returns 500 when the database is busy. Stripe retries the event an hour later, and it succeeds. A second event arrives during the retry window, out of order. What must the handler do? *Choose one.*

- **A.** Process events in the order they arrive, without looking at their timestamps
- **B.** Return 200 for each event at once, and process them later if possible
- **C.** Reject events that arrive out of order, so that Stripe sends them again later
- **D.** Use event IDs and the subscription's latest state, so order doesn't matter

**11.** A tenant router maps shared-tier companies to one Hyperdrive binding and each enterprise company to its own. On Friday a new enterprise company is added in the database, but the Worker with its new binding will not deploy until Monday. The enterprise contract says its data must never be stored in the shared database. What should the router do with this company's calls until Monday? *Choose one.*

- **A.** Route them to the shared binding, and move the data across on Monday
- **B.** Refuse them with a clear error that the company's database is not ready
- **C.** Hold the writes in a Durable Object, and replay them after Monday's deploy
- **D.** Send reads to the shared binding, and refuse writes until Monday

**12.** The `bulk_import` tool accepts any CSV up to 10 MB in its arguments. A security review flags this. Which risk is most relevant? *Choose one.*

- **A.** Large CSVs pass through the model's context, and can carry injected text
- **B.** Large arguments can exceed the Worker's request body limit, so imports fail
- **C.** CSV injection: formulas in cells run when the server parses the file
- **D.** The tool's annotations can't describe imports and bulk writes, so hosts won't confirm them

**13.** An orders widget calls a tool hidden from the model (visible only to the app) to fetch more rows. A teammate says the hidden tool needs no auth checks. What is the right answer? *Choose one.*

- **A.** True, because the model can't see the tool, so it can't be misused
- **B.** True, if the widget sends a signed header that only the app's bundle knows
- **C.** False, but it needs only a role check, since the widget already runs inside the company
- **D.** False: anyone who can call the server can call it, so check as for any tool

**14.** A server works in Claude, but in ChatGPT the connector won't add: the error says this account can't add custom connectors. The server is at `/mcp` on a `workers.dev` address. What should the developer check first? *Choose one.*

- **A.** Whether ChatGPT's current docs need a setting turned on first, such as Plugins mode
- **B.** Whether the URL ends in /mcp/ with a trailing slash, as some clients expect
- **C.** Whether the workers.dev address needs a custom domain before ChatGPT accepts it
- **D.** Whether the Worker's `compatibilityDate` is recent enough for ChatGPT

**15.** A tool named `process` takes `{ type: string, payload: object }` and does six different things. The model often sends the wrong `type`. What is the best redesign? *Choose one.*

- **A.** Add an example of each `type` value to the description, so the model copies the right one
- **B.** Make `type` an enum of six values, and keep everything else in the one tool
- **C.** Split it into tools named for what users ask, each with its own tight schema
- **D.** Move the six actions into a skill, which tells the model when to use each `type`

**16.** A tool reports "report started" and returns. The Workflow it should have started never ran, because the `create` call threw after the reply. What is the defect? *Choose one.*

- **A.** The tool replied before the Workflow existed, so it reported success early
- **B.** Workflows start only after the tool's reply is sent, so the reply came too early
- **C.** The tool should have run the report itself instead of starting a Workflow
- **D.** The client closed the connection, so the Workflow lost its starting signal

**17.** A developer's coding agent reads `AGENTS.md`. They add `CLAUDE.md` that imports it, plus one Claude-only rule. What does this give them? *Choose one.*

- **A.** Two copies of every rule, which can drift apart over time as each file is edited
- **B.** One shared rules file for all agents, with Claude's extra rule on top
- **C.** A conflict, because an agent reads one rules file and ignores the other
- **D.** Rules that apply to Claude Code only, because it ignores `AGENTS.md`

**18.** A team wants every developer's Claude Code to block `git push --force` on any repository, whatever a prompt says. Where should this live? *Choose one.*

- **A.** In a project settings.json deny rule, committed to each repository
- **B.** In each developer's user settings, as a deny rule they add themselves
- **C.** In a pre-push Git hook committed to each repository's .githooks
- **D.** In a managed setting or hook that denies the command for everyone

**19.** A developer asks Claude Code to "add caching to the summary tool". It adds a cache keyed by the query text. Before accepting the change, what should the developer check first? *Choose one.*

- **A.** Whether the cache key includes the company, so no company gets another's answer
- **B.** Whether the key normalises case and spacing, so similar queries share an entry
- **C.** Whether the cache entries expire after a set time, so stale summaries are dropped
- **D.** Whether the cache lives in KV rather than memory, so it is shared across copies

**20.** A developer runs Claude Code headless in a nightly script to update dependencies. Which setup is safest? *Choose one.*

- **A.** Narrow permissions for the update commands, and a person reviews the output
- **B.** The developer's full settings and login, so the script behaves as it does at the desk
- **C.** Bypass approvals on the developer's laptop, because the script runs overnight
- **D.** Permission to push to `main`, so updates reach production without waiting

**21.** Two tables, `orders` and `invoices`, have row-level security. A new table, `credit_notes`, is added by a migration without a policy. The data matrix test still passes. What does this show? *Choose one.*

- **A.** Nothing, because new tables inherit the policies of the tables they reference
- **B.** The matrix misses tables; it must cover every business table, new ones too
- **C.** Row-level security is on for the database, and new tables are covered by default
- **D.** The migration ran as the owner role, which applies policies on its behalf

**22.** A server's `stockroom://company/settings` resource returns different contents depending on the caller's company. A partner runs a shared cache between its clients and the server, and that cache follows the MCP cache hints on results. Users at company A sometimes see company B's settings. The developer can change only the server. Which change fixes the leak? *Choose one.*

- **A.** Return the read result with a short `ttlMs`, so stale settings expire soon
- **B.** Return the read result with `cacheScope: "private"`, so it is per caller
- **C.** Add a nonce to each result, so that no two responses ever look exactly the same
- **D.** Say in the resource description that clients must not cache what they read

**23.** A model can't tell what is on a widget, and says "I don't know what you're looking at" after the user filters the table. What would let the model follow the screen? *Choose one.*

- **A.** Taking a screenshot of the widget on each change and sending it to the model
- **B.** Having the widget call a server tool that saves the filter state to KV
- **C.** Adding the current filters to the tool's structuredContent on its next call
- **D.** Having the widget send the model a short update of its state when it changes

**24.** One connector serves two clients: an enterprise whose staff use Claude and want a feature built on an MCP extension that Claude supports, and a small distributor whose staff use ChatGPT, which does not yet support that extension. The team has one developer and wants to keep a single codebase. What should the developer do? *Choose one.*

- **A.** Build the extension, and ask the distributor's staff to move over to Claude
- **B.** Hold the extension back until both clients support it, to keep feature parity
- **C.** Fork the server per client, each with its own tools and its own deploy pipeline
- **D.** Build the extension, with a plain tool result as the fallback for ChatGPT users

**25.** A server's `.dev.vars` file was added to git by mistake in the first commit. The learner removes it in the second commit. What is the remaining problem? *Choose one.*

- **A.** None, because the second commit removed the file from the repository
- **B.** The file is still in history, so its secrets must be rotated
- **C.** The file still deploys, because `cf` reads `.dev.vars` from git history
- **D.** The removal commit must be reverted and redone, so git tracks the deletion properly

**26.** A step's migration adds a NOT NULL column with no default to a table with rows. It works on an empty dev branch and fails on staging. What should the migration do? *Choose one.*

- **A.** Wrap the migration in a transaction, so a failure rolls back cleanly
- **B.** Run the migration on staging during a quiet hour, when no rows are written
- **C.** Add the column with a default or backfill it first, then set NOT NULL
- **D.** Add the column with NOT VALID, so existing rows skip the check for now

**27.** A staging Worker and a production Worker share one D1 auth database. A staging test deletes a real user's session. What should the team do? *Choose one.*

- **A.** Back up D1 each hour so deleted sessions can be restored
- **B.** Run staging tests against read-only tools only, and skip the write tests
- **C.** Add a confirmation before each write in staging
- **D.** Give staging its own D1 database and its own secrets

**28.** A support script inserts orders using the migration owner role, which skips forced row-level security only if `BYPASSRLS` is set. It has that attribute. What is the risk? *Choose one.*

- **A.** None, because support scripts are only run by trusted staff
- **B.** The script's writes skip the table's NOT NULL constraint on `org_id`
- **C.** The script can write rows for any company, with no database check
- **D.** The script can't read the orders it wrote, so it fails silently

**29.** A learner on Claude's Free plan connected the step 1 server as a custom connector last week. Today they try to add the step 2 server, a separate Worker at its own `/mcp` URL, and Claude will not add the second connector, although the first one still works. The learner does not want to pay for a plan yet. What should they do? *Choose one.*

- **A.** Remove or replace the step 1 connector, since Free allows one custom connector
- **B.** Rename the step 2 tools, since two connectors cannot share any of the same names
- **C.** Move the step 2 Worker to Workers Paid, since the free plan cannot host two Workers
- **D.** Point the step 2 connector at an `/sse` path, which the Free plan of Claude expects

**30.** A team's rules file has grown to 900 lines, and the coding agent ignores rules near the end. What should they do? *Choose one.*

- **A.** Keep it short, and move long reference material into files read on demand
- **B.** Repeat the most important rules at both the top and the bottom of the file
- **C.** Split it into nine files, and ask the agent to read all nine of them each session
- **D.** Move the rules into a skill, so the agent loads them when it wants to

**31.** A connector serves claude.ai, Claude Desktop and ChatGPT. A teammate proposes a ChatGPT-only `window.openai` call in a widget to read the user's locale. What does the bootcamp recommend? *Choose one.*

- **A.** Use it, wrapped in a check that window.openai exists before calling it
- **B.** Add a locale input to the tool, and let the model fill it in from the chat
- **C.** Use it in ChatGPT only, and in Claude default the widget to English
- **D.** Use the standard MCP Apps API, with a fallback for any client-only call you keep

**32.** A trace shows a tool call spent 40 ms in the Worker and 3.2 seconds in a Workers AI embedding call. The user complains the search is slow. What is the dominant cost to address? *Choose one.*

- **A.** The Worker's CPU time, by moving the tool to a faster region
- **B.** The database query, by adding an HNSW index to the passages
- **C.** The embedding call, for example by caching question embeddings
- **D.** The model's reading time, by shortening the tool's description

**33.** A server's `refund_order` tool has `readOnlyHint: true` because the developer copied annotations from `get_order`. What is the risk? *Choose one.*

- **A.** None, because annotations are only labels and no client reads them
- **B.** The host may treat a refund as safe and skip the confirmation it would ask for
- **C.** The server's SDK will skip input validation for any tool that is marked as read-only
- **D.** The model will refuse to call it, because it can't write while read-only

**34.** A team rewrote its tool descriptions to fix wrong tool choices. Claude and ChatGPT choose tools differently, and the team has one afternoon and no budget for user studies. The client wants a defensible answer: in each client, did tool choice get better or worse? *Choose one.*

- **A.** Run one fixed prompt set with expected tools in each client, before and after
- **B.** Write new prompts aimed at the fixed cases, and run them once after the change
- **C.** Ask five regular users whether tool choice feels better since the change shipped
- **D.** Compare the server's tool-call counts per day before and after the change shipped

**35.** A server returns `structuredContent` with an `outputSchema`, but a new field is sometimes `null`, and the client's validation fails. What should the developer do? *Choose one.*

- **A.** Remove the output schema and its validation, so the client stops rejecting the result
- **B.** Update the schema to say the field may be null, and keep both in step
- **C.** Return the result as text, so no schema applies to it
- **D.** Fill the field with an empty string, so it is never null

**36.** A trace shows `create_order` succeeded in Neon, but the user saw "failed". The tool's span shows an exception after the insert, in the code that formats the reply. Where is the failure? *Choose one.*

- **A.** In the database, because the insert must have been rolled back
- **B.** In the model, which misread a plain success message from the tool as a failure
- **C.** In the tool's code after the write, which reported an order it had saved as failed
- **D.** In the client, which lost the reply on its way back

**37.** A server must refuse a token issued for `https://api.example.com/mcp` when it runs at `https://sales.example.com/mcp`. Which check does this? *Choose one.*

- **A.** Checking the token's audience against this server's own resource URL
- **B.** Checking that the token's signature was made with a recent key
- **C.** Checking that the token's subject is a user in the company
- **D.** Checking that the token was issued less than one hour ago and not used before

**38.** A developer must choose between a resource and a tool for "today's exchange rates", which the model should fetch when a user asks about a foreign-currency order. Which is right? *Choose one.*

- **A.** A resource, because rates are data that changes every day
- **B.** A tool, because the model decides when it needs the rates
- **C.** A prompt, because the user mentions a foreign currency
- **D.** A skill, because rates need a procedure to use correctly

**39.** A team chooses between building a connector and keeping a script inside a skill for "weekly overdue list for one person, in one folder". The script is tested and the data needs no login. Which is right? *Choose one.*

- **A.** A connector, so the list can also be used from ChatGPT later
- **B.** A connector, because skills can't run scripts or read files
- **C.** A skill with the script, as none of a connector's reasons apply
- **D.** A subagent, which runs the script in its own separate context once each week

**40.** A model's answers from search cite the right document but the wrong line. The tool returns passages without line numbers, and the model guesses. What should change? *Choose one.*

- **A.** Ask the model in the description to be careful with line numbers
- **B.** Return the whole document, so the model can find the right line in it by itself
- **C.** Ask the model to quote the passage text, and drop the line numbers
- **D.** Return each passage with its document and line, for the model to cite

**41.** A step's CI pipeline deploys to production when tests pass, but the eval set runs only on a laptop before releases. A reworded description ships and breaks tool choice. What should change? *Choose one.*

- **A.** Run the eval set in CI as a gate before every deploy
- **B.** Require a second reviewer to approve any change to a tool description
- **C.** Run the evals after the deploy, and roll back if they fail
- **D.** Ask the team to run the evals by hand before every release

**42.** A team's CI runs tests, the type check and the architecture check in one job. A test fails, and the other two checks never run, hiding a crossed boundary. What should change? *Choose one.*

- **A.** Nothing, because one failure is enough to block the merge anyway
- **B.** Put the architecture check first, so it always runs before the tests
- **C.** Run each check as its own job, so that every problem is reported
- **D.** Mark the test step continue-on-error, so the later checks still run

**43.** A developer's integration test signs in as a test user and calls tools over MCP. It passes, but the test user is an admin. Which case is missing? *Choose one.*

- **A.** A test as a second admin in the same company, to check edits don't clash
- **B.** A test that calls each tool twice, to check the results are stable
- **C.** A test with larger inputs, to check the schemas' length limits
- **D.** A test signed in as a member, checking that admin-only tools are refused

**44.** A server reads from Neon through Hyperdrive. After a quiet weekend, the first calls on Monday fail with timeouts, then succeed. What fits? *Choose one.*

- **A.** Retry once after a short wait, then report a clear error if it fails
- **B.** Mark the database as down and stop calling it until an engineer checks it
- **C.** Raise Hyperdrive's connection timeout to a minute for every call
- **D.** Connect to Neon directly instead of through Hyperdrive, so no pooled connection is stale

**45.** A team needs a value that changes once a day, is read on every call, and can be a minute stale: each company's feature flags. Where should it live? *Choose one.*

- **A.** In Workers KV, under a key that starts with the company's ID
- **B.** In a Durable Object per company, read on each call
- **C.** In Neon, queried on each call inside a transaction
- **D.** In the Worker's memory, refreshed from Neon once each day

**46.** A developer wants Claude Code to always run `npm run typecheck` after editing a TypeScript file, every time, without relying on it remembering. Which mechanism fits? *Choose one.*

- **A.** A skill for TypeScript edits whose steps end with running the type check
- **B.** A subagent that reviews each change and runs the type check when done
- **C.** A hook that runs the type check automatically after each file edit
- **D.** A CI job that runs the type check on every push to the branch

**47.** A server's tests pass locally but fail in CI with "binding KV not found". The CI job runs plain Node tests. What should it do? *Choose one.*

- **A.** Leave the tests out of CI and run them by hand before each deploy
- **B.** Mock each binding by hand in a setup file used by CI
- **C.** Run the tests in the Workers runtime with Cloudflare's Vitest plugin
- **D.** Deploy to staging in CI, then run the tests against the live staging Worker

**48.** A developer starts Claude Code in a new folder and gives a vague task. The agent installs three packages and rewrites the build script before the developer has seen a plan. Which setting would have prevented this? *Choose one.*

- **A.** A higher effort level, so the agent reasons for longer before it edits files
- **B.** Plan mode for the first look, then approve edits once the plan is agreed
- **C.** A CLAUDE.md line asking the agent to propose a plan before it edits
- **D.** Run it in a sandbox container, so its edits can't touch the host machine

**49.** To save context, a developer's main Claude Code session hands a secrets review to a subagent that has Read, Grep and Bash. The prompt says "Review these changed files for leaked secrets" and lists the five files the main session had read. The subagent reports no issues, but a key was committed in a test fixture. Its transcript shows it read every listed file, finished well within its limits, and never opened the fixture. What is the cause, and the fix? *Choose one.*

- **A.** It got a file list, not the change; give it the full diff or the branch itself to review
- **B.** It ran on a smaller model; set it to the same model the main session uses for coding
- **C.** The secrets rule sits low in CLAUDE.md; move that rule to the top of the file
- **D.** Its tool set was too narrow; give it every tool the main session has access to

**50.** A developer's MCP server runs on Workers. A tool caches the last 100 search results in a module-level array to speed up repeated searches. Users from two companies report seeing each other's results. What is the best fix? *Choose one.*

- **A.** Clear the array at the start of each request, so old results are always removed first
- **B.** Drop the in-memory cache; if one is needed, use a store with company-scoped keys
- **C.** Move the array into a class instance created once at module level for the tool
- **D.** Set a 30-second time-to-live on each entry, so stale results expire quickly

**51.** A server sends events with full customer emails so clients can send follow-ups. A security review objects. What should events carry? *Choose one.*

- **A.** Emails hashed with SHA-256, so clients can match customers
- **B.** Encrypted emails, and a key each client fetches at setup
- **C.** Masked emails such as j***@acme.com, for display
- **D.** IDs and small facts, with details from a checked tool

**52.** A tool returns JSON that a later step parses. Sometimes the model rewrites the JSON in its own words before passing it on, and parsing fails. What is the better design? *Choose one.*

- **A.** Set temperature to 0, so the model repeats the JSON without changes
- **B.** Add a line in the description to pass the JSON on exactly unchanged
- **C.** Validate the model's JSON with Zod, and ask it to retry on a failure
- **D.** Let code pass the structured result on, not the model's retelling

**53.** A repeated team job, "prepare the release notes from merged pull requests", needs judgement about what to include. Developers want any coding agent to do it the same way. What should they write? *Choose one.*

- **A.** A skill with the steps and what to report, plus a script for the exact parts
- **B.** A script that collects merged PRs and formats the notes with a template
- **C.** A section in the project's CLAUDE.md that describes how the notes look
- **D.** A subagent definition with a system prompt that describes the notes

**54.** Row-level security is forced on `orders`. A cross-tenant test acts as company A, calls `get_order` with company B's order ID, and checks for a "not found" error with no order data. A planted bug removes the company filter from the tool's query, and the test still passes. Why? *Choose one.*

- **A.** The query cache served the old plan, so the filter change did nothing
- **B.** Row-level security caught it, so the test can't see the tool's own bug
- **C.** The test checks for an error, but not which error or what data came back
- **D.** The ORM adds the company filter itself, so the planted bug changed nothing

**55.** At 02:00 on 5 December in Karachi (21:00 on 4 December in UTC), a learner creates a new step by copying the previous one, whose Worker config has a `compatibilityDate` from three weeks ago. The bootcamp wants each new step on current runtime behaviour, and the deploy must not be rejected. What should the new step's `compatibilityDate` be? *Choose one.*

- **A.** The previous step's date, so the copied code keeps the behaviour it was tested on
- **B.** Today's date in UTC, which here is one day behind the date on the learner's laptop
- **C.** Today's date as the laptop shows it, since that is the day the learner made the step
- **D.** No date at all, so that every deploy picks up the newest runtime behaviour available

**56.** Imported product descriptions are shown in a widget with `dangerouslySetInnerHTML`, so formatting is kept. What should the team do? *Choose one.*

- **A.** Keep it, because product descriptions are written by the company's own staff
- **B.** Keep it, but block descriptions that contain the word "script"
- **C.** Remove the widget, and show the descriptions only as plain text answers
- **D.** Render it as text, or sanitize it to a few allowed tags

**57.** A connector's eval script calls the Claude API with the MCP connector attached. Some runs end with the model's reply cut off mid-sentence. What should the script check? *Choose one.*

- **A.** The connector's timeout, which cuts replies on slow calls
- **B.** The MCP tool result size, which may crowd out the reply's room and cut it
- **C.** The output token count, so long replies are marked as truncated
- **D.** The stop reason, so a reply cut off at the limit is flagged

**58.** Two developers' laptops resolve a dependency to different versions, and one gets a broken release. What keeps their builds the same? *Choose one.*

- **A.** Pinning versions and committing the lockfile, then installing from it
- **B.** Running npm update on both laptops, so each gets the same latest versions
- **C.** Pinning exact versions in package.json, without committing the lockfile
- **D.** Using the same Node and npm versions on both laptops via .nvmrc

**59.** An orders widget appears in Claude, but in a client without MCP Apps support, the model says "I've shown you the table" and nothing appears. What should the tool's text content say? *Choose one.*

- **A.** A count of the orders found, telling the user to open the widget
- **B.** A note that a widget shows the orders, for clients that show it
- **C.** A summary of the orders, useful with or without the widget
- **D.** All rows as a JSON string, so the model can read every order

**60.** A server's logs show a spike in `not found` errors from `get_order` for one company, all with IDs that belong to other companies. What does this most likely show? *Choose one.*

- **A.** Row-level security is broken, because it returned an error
- **B.** The tenant router sends this company to the wrong database
- **C.** The cache is stale and keeps returning old "not found" results for those IDs
- **D.** Someone is guessing IDs, and the identical errors are doing their job

**61.** A server checks a token's signature and expiry. During a review, someone notes it never checks the issuer. What could go wrong? *Choose one.*

- **A.** Tokens could outlive a sign-out, since revocation goes by issuer
- **B.** The server would ignore the token's scopes on every tool call
- **C.** A token from another issuer with a key the server trusts could be accepted
- **D.** A user's role could be raised, since roles are read from the issuer

**62.** A team's agent work went wrong in the last three steps: it deleted a helper and broke two files. Earlier work in the session was good. Which move fits best? *Choose one.*

- **A.** Clear, to start a fresh session in the same folder with the rules file read again
- **B.** Compact, to replace the history with a summary and carry on from there
- **C.** Rewind to the point before the bad steps, undoing the file changes after it
- **D.** Resume yesterday's session, which was saved before any of this work began

**63.** Users report that search answers sometimes cite a passage that was deleted last week. The question set passes. What should be added to the evaluation? *Choose one.*

- **A.** More questions about the deleted passage's topic, so the search is tested harder
- **B.** A check that a replaced document leaves no old passages behind
- **C.** A recall@5 target raised to 0.9 on the existing retrieval question set
- **D.** A test that the embedding model's version is pinned in the server's config

**64.** A tool calls a supplier API that answers 429 "too many requests" with a `Retry-After` header. The tool retries at once, five times. What should it do? *Choose one.*

- **A.** Retry with exponential backoff and jitter, capped at five attempts per call
- **B.** Wait as the `Retry-After` header says, or return an error saying when to try again
- **C.** Hand the call to a Queue, whose consumer retries it with backoff later
- **D.** Queue the call in a Durable Object and retry it on a 1-second alarm

**65.** A server uses `createMcpHandler` and is stateless. A client asks the server what extensions it supports before calling tools. How does it learn this under the 2026-07-28 specification? *Choose one.*

- **A.** From the `initialize` response, which lists the server's capabilities
- **B.** From the `tools/list` result, which lists each tool's extensions
- **C.** From `server/discover`, or the capabilities on each request
- **D.** From the `MCP-Protocol-Version` header on the first response

**66.** A widget shows a table of orders and lets a user change a quantity. The widget sends `update_quantity` with the order ID. What must the server check? *Choose one.*

- **A.** That the order appeared in the table the widget was last sent by the tool
- **B.** That the user's token is valid, so only signed-in users can change orders
- **C.** That the order belongs to the caller's company, and that the role allows the edit
- **D.** That the new quantity passes the Zod schema and its limits on range and type

**67.** A server's search tool embeds each question with Workers AI. The same few questions are asked thousands of times a day. What is the most direct cost saving? *Choose one.*

- **A.** Move the search into the widget, so the server does less work
- **B.** Switch to a smaller embedding model for searches
- **C.** Batch questions into one Workers AI call every ten seconds
- **D.** Cache the embeddings of repeated questions, keyed by text

**68.** An eval runs the same 30 prompts against a new model version. Tool choice drops on prompts about refunds. What is the best next step before switching? *Choose one.*

- **A.** Switch, and watch refund tool calls in production logs
- **B.** Study the failing prompts, fix the descriptions, and re-run
- **C.** Switch if the total pass rate still meets the 90% bar
- **D.** Force the refund tool with `tool_choice` on refund prompts

**69.** A plugin's hook runs `curl` to an unknown address whenever a session starts. A developer installed the plugin last week. What should they do now? *Choose one.*

- **A.** Remove the hook from the plugin's config, and keep the rest of the plugin
- **B.** Disable the plugin, check what it sent, and rotate anything it could have reached
- **C.** Add a deny rule for curl in settings, so the hook can't send anything out again
- **D.** Update the plugin to its latest version, and review the hook it now ships

**70.** A Queue consumer writes 500-row batches to Neon. One row in each batch violates a constraint, and every batch is retried until it reaches the dead-letter queue. What is the better design? *Choose one.*

- **A.** Validate rows, write the good ones, record each bad row's reason
- **B.** Mark the constraint DEFERRABLE, so it is checked at commit
- **C.** Cut the batch to 50 rows, so each failure retries far fewer rows
- **D.** Write rows with ON CONFLICT DO NOTHING, so the batch stops failing
