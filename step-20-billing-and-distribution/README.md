# Step 20: Billing and Distribution: Charging for Your Server and Listing It

Turn the server into something you can sell. You add plans and payment with Stripe, check every tool call against the company's plan and usage limits on the server, and prepare the server for listing in Claude's Connectors Directory and in ChatGPT's plugin directory: the review checklist, privacy policy, screenshots and test account a reviewer needs.

> 🏬 **Stockroom's ask:** Stockroom needs revenue: a plan for each customer company, usage limits that protect its costs, and listings in Claude's and ChatGPT's directories so new customers can find it.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/). Value on the server, a plan check on every call, and payment outside the AI.
- [20.15 How do the pieces fit together?, "Where does the check of who has paid go?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/#where-does-the-check-of-who-has-paid-go). The paid-plan check stays on the server, and no screen holds a checkout.
- [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/). What a client will actually pay for.
- [20.16 How do today's products do this?, "Product reference"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-todays-tools-realize-it/#product-reference). Where MCP Apps run today and each client's rules, including Claude's directory badge and the screenshots a submission needs.
- [MCP Apps field guide F2, The interactive-connector checklist](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f2-the-interactive-connector-checklist). The checks to pass before you publish.

**Official docs.** Keep these open while you build:

- [Stripe Checkout](https://docs.stripe.com/payments/checkout) and [Stripe subscriptions](https://docs.stripe.com/billing/subscriptions/overview). Taking payment for plans, on Stripe's own pages.
- [MCP: Elicitation, URL mode](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation#url-mode-elicitation-requests). Sending the user to a page such as Stripe Checkout, so payment details never pass through the chat.
- [Stripe webhooks](https://docs.stripe.com/webhooks). Updating a company's plan when a payment succeeds or a subscription ends.
- [Claude: directory or custom connector](https://claude.com/docs/connectors/building/directory-vs-custom). When to list publicly and when to share a custom connector.
- [OpenAI: plugin guidelines, Commerce and monetization](https://developers.openai.com/plugins/plugin-guidelines#commerce-and-monetization). Why a ChatGPT listing can't sell or promote a subscription.
- [Claude: submitting to the Connectors Directory](https://claude.com/docs/connectors/building/submission) and [review criteria](https://claude.com/docs/connectors/building/review-criteria). What Anthropic checks.
- [OpenAI: upload and submit your plugin](https://developers.openai.com/plugins/deploy/submission). How ChatGPT's plugin directory (which replaced its app directory) accepts a plugin built on your MCP server.

## Why this step matters

Skills only turn into income when someone pays. Most clients will pay you to build and run a server for them, and some products are sold to many users at once. Either way, you need plans, limits that protect your costs, and a way for users to find and connect the server. Directory listing also signals to clients that the server passed a review.

Plans per company are the right way to price the rails. The bigger opportunity is the finished work those rails make possible, priced per accepted result ([outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book)): [Part II](https://github.com/panaversity/learn-self-improving-workers) prices Stockroom's AP worker per supplier invoice closed, and the step 21 capstone asks what you would charge per result.

## Why this technology in an MCP server: billing and directory listing

- **What it is.** Stripe for plans, checkout and subscriptions; a plan and usage check on the server for every tool call, using the Durable Object counters you already have; and the materials Claude's and ChatGPT's directories require.
- **Why an MCP server uses it.** The model and the chat window can't be trusted to enforce payment, so the server decides on every call whether this company's plan allows it. Payment itself happens on Stripe's pages, outside the chat, as the book recommends. Directories are how most users will discover and add a connector.
- **What it solves.** Unpaid use that costs you money, users who can't find or trust your server, and rejected submissions because a privacy policy, test account or screenshots were missing.
- **Alternatives.** Other payment providers such as Paddle or Lemon Squeezy, invoicing a client directly for a private server, or sharing a custom connector URL instead of a public listing.

**In the Agent Factory Stack.** A connector-native app needs no model subscription of its own, which shapes what you charge for. See [From a traditional app to a connector-native app](../docs/agent-factory-stack.md#from-a-traditional-app-to-a-connector-native-app) in the stack guide.

## What you will learn

- Design plans (for example free, pro and team) with usage limits that match your costs
- Take payment with Stripe Checkout and keep the company's plan in sync with Stripe webhooks
- Check the company's plan and usage on every tool call, with a clear message and upgrade link when a limit is reached
- Keep checkout out of the chat and out of widgets
- Ask the user to approve a cost before the server spends it, with elicitation: a form that states the cost, or a URL-mode link to Stripe Checkout so card details never pass through the chat
- Prepare a directory submission: review checklist, privacy policy, terms, test account and screenshots
- Choose between a public listing and a custom connector for a single client

## What you will build

Three plans stored in Neon, a Stripe Checkout link and webhook handler that update the company's plan, per-plan monthly limits counted per company in a Durable Object named from the company ID and checked on every tool call, a `get_my_plan` tool and widget that show usage and an upgrade link that opens Stripe outside the chat, and a `DISTRIBUTION.md` with the completed directory checklist and the submission materials for Claude and ChatGPT.

## Key concepts

- **Plan check on every call**: The server, not the model or the widget, decides if a call is allowed.
- **Usage metering**: Counting calls or work per company per period, here in a Durable Object named from the company ID, so one company's usage never counts against another's.
- **Checkout outside the chat**: Payment happens on Stripe's own page, reached by a link.
- **Webhooks**: Stripe tells your server when a payment succeeds or a subscription changes.
- **Cost confirmation**: Before an action that costs money, the server asks the user through elicitation, as Supabase's server does before it creates a paid project. Payment itself happens at a URL (URL mode), never in a form.
- **Directory review**: The checks a client's directory runs before listing your server.

## Outline

1. What to charge for, and plan design
2. Stripe Checkout and subscriptions
3. Webhooks and keeping the plan in sync
4. Plan and usage checks on every tool call
5. Showing usage and upgrades without a checkout in the chat
6. Billing attack tests: the wrong company, the wrong person, repeated and late events, races and cancellations
7. Preparing for Claude's and ChatGPT's directories
8. Testing in Claude and ChatGPT

## Prerequisites

- [Step 19](../step-19-generative-ui-dashboard/)
- The tools and accounts listed in the [main README](../README.md#prerequisites), plus a free [Stripe](https://stripe.com/) account in test mode

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 19 code into `step-20-billing-and-distribution/`.**

```text
Copy my step-19 code into step-20-billing-and-distribution/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-20 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and design the plans.**

```text
Read book lesson 17.9 and the "Where does the check of who has paid go?" section of lesson 20.15 (both linked in this step). Propose three plans for this sales server with monthly limits that cover my Cloudflare and Neon costs, and plan how the server checks the plan on every tool call, where usage is counted, and how payment happens outside the chat.
```

**3. Add Stripe.**

```text
Using Stripe in test mode, create the products and prices, add a Checkout link per plan, and add a webhook endpoint to the Worker that verifies Stripe's signature and updates the company's plan in Neon. Create each Checkout session on the server for the signed-in company, only for its owner or admin, and record the session ID against that company in Neon; when the webhook arrives, find the company from that stored record, never from metadata or anything the client sent. The webhook comes with no signed-in user, so forced row-level security hides that record: find the company through one narrow lookup that returns only the company for that session ID, then set the tenant with the step 6 helper before you change the plan. Process each Stripe event once (store its event ID) and ignore an event older than the plan change you already applied. List the cf workers secrets update commands for the Stripe keys; I run them in my own terminal and paste each key at its prompt.
```

**4. Check the plan on every call.**

```text
Count each company's monthly usage in a Durable Object named from the company ID (org:<orgId>) and check it, with the company's plan, at the start of every tool call. When a limit is reached, return a clear, recoverable message with an upgrade link that opens outside the chat. Add a get_my_plan tool and a small widget showing plan and usage, with no checkout inside it. When the user asks to upgrade from the chat, return input_required with a URL-mode elicitation that opens the Stripe Checkout page (never a form asking for card details), and treat the plan as changed only when Stripe's webhook says so. Before an action that uses a large share of the plan, such as a year-long report, confirm with a form-mode elicitation that states how much of the monthly limit it will use. Reuse the sealed requestState helper from step 16, and keep the plain upgrade link as the fallback for clients without elicitation.
```

**5. Prove the billing can't be tricked.**

```text
Add billing tests that must pass before this step is done: a member who isn't an owner or admin tries to upgrade the company and is refused; a webhook for a Checkout session recorded against company A can't change company B's plan, even when its metadata names B; the same event delivered twice changes the plan once; an older event arriving after a newer one doesn't undo it; twenty tool calls at once can't go past the usage limit (the Durable Object counts them one at a time); and a cancellation while a report or import is queued stops the work at its next run-time check instead of finishing on a plan the company no longer has. Run them and show me the results.
```

**6. Prepare the directory submissions.**

```text
Read Claude's directory submission and review-criteria docs and the build-mcp-app skill's directory checklist, and OpenAI's plugin submission guide. Create DISTRIBUTION.md with a completed checklist, a privacy policy and terms draft, a test account plan for reviewers, and the screenshots each directory needs. A listed ChatGPT plugin may not show plans, promote upgrades or link to checkout (OpenAI's guidelines, section 5.1), so plan a setting for a ChatGPT listing that keeps the limits but drops the upgrade link. Tell me what's still missing before I could submit.
```

**7. Deploy and test.**

```text
Deploy, then walk me through a test-mode purchase, hitting a limit and upgrading, and checking get_my_plan, in Claude and ChatGPT.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)
- Stripe test mode

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A paid plan allows 1,000 report runs a month. Where must the check that a company is within its limit happen? *Choose one.*

- **A.** In the widget, by hiding the run button once the limit is hit
- **B.** In the Stripe plan, through metered billing for each report run
- **C.** In the tool description, which tells the model the limit
- **D.** On the server, on every call, against the company's usage count

**2.** A user asks to upgrade to the Pro plan from inside Claude. How should payment happen? *Choose one.*

- **A.** A widget embeds Stripe's card element inside the chat frame
- **B.** A URL-mode elicitation opens Stripe Checkout outside the chat
- **C.** An OAuth sign-in to Stripe, then the server charges the account
- **D.** The server charges the saved card after a form-mode yes or no

**3.** Stripe sends the same `checkout.session.completed` webhook twice, and a company is upgraded twice, extending its trial. What should the handler do? *Choose one.*

- **A.** Verify the signature, and record each event ID so repeats do nothing
- **B.** Reject the second event with an error, so that Stripe stops sending it
- **C.** Lock the company row with SELECT FOR UPDATE while applying the upgrade
- **D.** Return 200 at once, and run the upgrade later in a queue consumer

**4.** Two calls from the same company arrive at once when the company has one report run left. Both are allowed. Where should usage be counted? *Choose one.*

- **A.** In Workers KV under the company's key, read before each call
- **B.** In Neon, with a query that counts runs this month on each call
- **C.** In a Durable Object named from the company ID alone
- **D.** In the user's token, which carries the remaining count

**5.** A costly action will start a paid job. The client supports elicitation. What should happen before the server spends money? *Choose one.*

- **A.** Start the job, and let the user cancel within a minute for a refund
- **B.** A form elicitation that states the cost, with a two-call fallback
- **C.** A message in the tool result telling the user what it cost after it ran
- **D.** A note in the tool description telling the model to warn the user

**6.** A learner keeps a personal `check-checklist` skill in `~/.claude/skills/` on their Mac. It works in local Code tab sessions but not in a cloud session on their fork. What is the most likely reason? *Choose one.*

- **A.** Cloud sessions load skills enabled for the Claude account, not `~/.claude/skills/`
- **B.** Code tab skills work only once they are packaged and published inside a plugin
- **C.** Cloud sessions run no skills at all, so the checklist has to be pasted as a prompt
- **D.** The skill's folder has to be renamed so it sorts ahead of every built-in command

**7.** Stockroom wants its server in Claude's directory. Which preparation does a reviewer expect? *Choose one.*

- **A.** A link to the GitHub repository, so the reviewer can read the source
- **B.** A load test report showing the server handles 1,000 calls a minute
- **C.** The checklist, privacy policy, terms, a test account and screenshots
- **D.** A SOC 2 Type II audit report and a signed data processing agreement

**8.** A client company wants a server only for its own staff, with no public listing. What fits? *Choose one.*

- **A.** A directory listing with sign-in limited to the company's email domain
- **B.** A directory listing marked private, shown only to signed-in staff
- **C.** A remote server whose URL is kept secret instead of using sign-in
- **D.** A custom connector its staff add by URL, behind the company's sign-in

**9.** To test billing, a developer adds a Stripe MCP server to Claude Code. Which configuration fits this bootcamp? *Choose one.*

- **A.** A test-mode key at user scope, so it works the same in every project
- **B.** A restricted live key with read-only permissions, at project scope
- **C.** A test-mode key at project scope, saved in the committed `.mcp.json` file
- **D.** A test-mode key at project scope, with every write set to ask before it runs

**10.** A founder prices the server's Pro plan. Which input matters most for setting usage limits? *Choose one.*

- **A.** What each call costs to run, so limits keep usage within the price
- **B.** How many tools the server has, so each tool gets an equal share
- **C.** How many calls the average user makes, so most users never hit a limit
- **D.** Which tools users call most, so the popular tools get higher limits

**11.** A company reaches its monthly report limit. What should the tool return? *Choose one.*

- **A.** An error with the code 402, so the client shows its standard payment-required screen
- **B.** The report anyway, counting the extra run against next month's limit so the user isn't blocked
- **C.** A clear message with the limit, when it resets and an upgrade link that opens outside of the chat
- **D.** A message asking the model to retry later, so the report runs once the month resets

**12.** The Stripe webhook handler parses the JSON body, then verifies the signature, and verification always fails. What is the fix? *Choose one.*

- **A.** Turn off the signature checks in test mode, and turn them back on before the server goes live
- **B.** Verify the signature on the raw request body with the webhook secret, then parse the event
- **C.** Verify the signature against the parsed object after converting it back to a JSON string
- **D.** Check the request's IP address against Stripe's list instead of using the signature

**13.** A company cancels in Stripe's customer portal, but the server still treats it as Pro. What is missing? *Choose one.*

- **A.** A nightly job that downgrades any company that hasn't paid an invoice in the last 30 days
- **B.** Nothing: a cancellation takes effect only the next time the company's users sign in again
- **C.** A `cancel_plan` tool the company's admin calls to tell the server it has cancelled
- **D.** Handling the subscription update or cancel webhooks, so the stored plan follows Stripe

**14.** A learner wants to test checkout on their build machine. Which keys should they use? *Choose one.*

- **A.** Live keys and a small real payment, refunded later, to match production
- **B.** Live keys, but kept only in `.dev.vars`, which is git-ignored and never leaves the laptop
- **C.** Stripe test-mode keys and test cards in a bootcamp-only account, with live keys off it
- **D.** No keys: mock Stripe in the tests, and try real checkout for the first time in production

**15.** A paid job needs a card on file. A developer proposes a form-mode elicitation asking for the card number. What should they do instead? *Choose one.*

- **A.** Use the form, but mark the card number field as sensitive so the client hides what is typed
- **B.** URL-mode elicitation that opens Stripe Checkout, so card details never touch the chat
- **C.** Ask for the card number in a widget instead, as widgets run in a sandbox the model can't read
- **D.** Ask the model to collect the card number in the conversation and pass it to the tool

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. D.** The server checks each call against a current count. (A) hides a button that a direct tool call goes around, (B) bills extra use instead of stopping it, and (C) asks the model to enforce the limit. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**2. B.** Payment happens on Stripe's page, reached by a URL-mode link, so card details and the payment approval stay outside the chat. (A) still takes card details inside the chat's frame, (C) confuses signing in with paying and charges with no approval on Stripe, and (D) approves a payment in form mode, which is meant for simple confirmations. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**3. A.** Webhooks are verified and handled idempotently. (B) can lose a real retry, (C) only serializes the two upgrades so both still apply, and (D) moves the work but still applies each copy. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

**4. C.** An exact count under concurrency needs strong consistency per company. (A) can be stale, (B) can race without locking, and (D) can't change during a token's life. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [18.11 Can one company's answer reach another by accident?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/one-order-slip-per-request/)

**5. B.** Confirm costs before spending, with sealed state and a fallback for other clients. (A) spends first and asks after, (C) is too late, and (D) relies on the model. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [Field guide F8, The protocol in detail](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f8-the-protocol-in-detail)

**6. A.** A cloud session runs on Anthropic's machines, so it can't read the Mac's `~/.claude/skills/` folder; it loads the account's skills, and skills committed in the repo's `.claude/skills/` travel with the fork. (B) and (D) are not requirements, and (C) is false. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.1 From a prompt you repeat to a skill](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/from-a-prompt-to-a-skill/)

**7. C.** Directory review needs the materials a reviewer checks. (A), (B) and (D) are not on the directory's review list. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [MCP Apps field guide F2, The interactive-connector checklist](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f2-the-interactive-connector-checklist)

**8. D.** A custom connector serves one client without a public listing. (A) is still a public listing, (B) assumes the public directory has private entries, and (C) relies on a hidden URL instead of the company's sign-in. *Domain 8, Tools and MCP (8.3 Capability Mechanism Selection). Read:* [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/)

**9. D.** Test mode, project scope and approval for writes keep a mistake harmless. (A) shares the key with every project, (B) still exposes live customers, and (C) commits a key to the repo for anyone who can read it. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.9 Installing is a trust decision](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/installing-is-a-trust-decision/)

**10. A.** Limits protect costs, so start from the cost per call. (B), (C) and (D) set limits from tool counts or usage patterns without tying price to cost. *Domain 5, Model Selection and Optimization (5.3 Cost Diagnosis and Optimization). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**11. C.** The user and the model need to know what happened and what they can do, and payment happens outside the chat. (A) gives the model nothing to act on, (B) ignores the plan, and (D) sends the model into retries that can't succeed. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**12. B.** The signature covers the exact bytes Stripe sent, so it is checked on the raw body. (A) builds a habit of skipping the check, (C) produces different bytes, so it still fails, and (D) trusts a weaker signal. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**13. D.** Stripe tells the server about changes through webhooks, and the server's plan record follows them. (A) works around the events Stripe already sends, (B) ignores the change, and (C) trusts the customer to report it. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [20.15 How do the pieces fit together?, "Where does the check of who has paid go?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/#where-does-the-check-of-who-has-paid-go)

**14. C.** Test mode exercises the whole flow with no money at stake, and keeps production credentials off a machine where code is being written. (A) moves real money and puts live keys at risk, (B) still keeps live keys on the build machine, and (D) never tests the real integration before users do. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**15. B.** Card details go only to the payment provider; URL mode sends the user there. (A) still sends card data through the chat and the server, (C) puts card entry in the chat, and (D) puts card numbers in the model's context. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [Field guide F8, More input during a call](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#more-input-during-a-call)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-20-billing-and-distribution/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only, and no Stripe keys)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Stripe runs in test mode only, and the webhook verifies signatures
- [ ] Billing tests pass: a non-admin upgrade is refused, a session for one company can't change another's plan, duplicate and out-of-order events are handled, concurrent calls can't pass the limit, and a cancellation stops queued work
- [ ] An upgrade from the chat goes through a URL-mode elicitation to Stripe Checkout (or the link fallback), and a costly action asks for confirmation first
- [ ] DISTRIBUTION.md has the directory checklist and submission materials (you don't have to actually submit)
- [ ] Tenant isolation: plans and usage limits are per company, and one company's usage never counts against another's
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing a usage limit being reached and of get_my_plan after a test-mode upgrade in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-20-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Stripe documentation](https://docs.stripe.com/)
- [Claude: Connectors Directory submission](https://claude.com/docs/connectors/building/submission)
- [Built-in skill: `build-mcp-app` directory checklist (see `.claude/skills/`)](../.claude/skills/build-mcp-app/references/directory-checklist.md)

---

← [Step 19: Generative UI: An Intent-Driven Sales Dashboard](../step-19-generative-ui-dashboard/) · [Roadmap](../README.md#roadmap) · [Step 21: Capstone: A Complete MCP App for a Real Client](../step-21-capstone-mcp-app/) →
