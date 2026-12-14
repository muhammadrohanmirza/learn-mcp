# The Quratulain Zero-Cost AI Workflow

*How to do this bootcamp's work with AI for $0 of new spending. Based on the workflow of **Quratulain Bilal**, the first learner to complete this bootcamp.*

Quratulain was the first learner to finish this bootcamp, and she paid for nothing new to do it. She used a free AI coding agent with free models, the free plans of every service the bootcamp uses, checks that don't depend on the model, and careful work by hand wherever a paid plan would automate a step. We call her route **the Quratulain Zero-Cost AI Workflow**.

> [!NOTE]
> **How this fits this bootcamp.** The bootcamp is written for Claude Code in a Claude project, and that is still the standard route (see [What it costs](../README.md#what-it-costs)). This workflow is for learners who can't pay for a Claude plan yet, and it is the route Quratulain proved here. The step prompts are plain English, so you can give them to a free agent as they are, and every rule in [How we work](../README.md#how-we-work-local-first-human-in-the-loop) still applies. For the wider choice of free and low-cost AI tools, read [Affordable Agentic AI Development](affordable-agentic-ai.md).

> [!TIP]
> **Start here.** Five things, then read the rest when you need it:
>
> 1. Read [What zero cost means here](#what-zero-cost-means-here): what is free in this bootcamp, and what isn't.
> 2. Get your free AI ready: [In this bootcamp](#in-this-bootcamp) says how.
> 3. Copy the [`NOTES.md` template](#how-to-use-notesmd) into your step's folder, and write your plan before you ask the AI for anything.
> 4. After every change, run a check that doesn't depend on the AI, and paste the exact failure back.
> 5. Write down anything you did by hand or skipped, then commit the work yourself in GitHub Desktop.

## Contents

- [What zero cost means here](#what-zero-cost-means-here)
- [Words you need](#words-you-need)
- [The idea in one line](#the-idea-in-one-line)
- [The six habits](#the-six-habits)
- [The free tools](#the-free-tools)
- [Which free models to use](#which-free-models-to-use)
- [Set up your free AI agent safely](#set-up-your-free-ai-agent-safely)
- [The loop for every step](#the-loop-for-every-step)
- [What free costs you](#what-free-costs-you)
- [Quratulain's results](#quratulains-results)
- [How to use `NOTES.md`](#how-to-use-notesmd)
- [Checklist for each step](#checklist-for-each-step)
- [In this bootcamp](#in-this-bootcamp)

## What zero cost means here

- **What you spend:** $0 of new spending.
- **What you build with:** OpenCode's free models or Codex on ChatGPT's free plan to write the code; the free plans of Cloudflare, Neon and GitHub to run and store it; the free plans of claude.ai and ChatGPT to test it.
- **How the work is checked:** the typecheck, the tests, the MCP Inspector and the tests that prove one company can't see another's data.
- **What you can't do for free:** the automatic tool-choice test in step 17, which runs through the paid Claude API (you type the same test requests by hand instead), and real payments (Stripe stays in test mode).

## Words you need

- **AI agent:** an AI that works on the files in your folder, not just in a chat: it reads, edits and runs commands. OpenCode, Codex and Claude Code are agents.
- **Free model and usage limit:** an AI model you can use at no cost, up to a limit per hour or day. When you hit the limit, it slows down or stops until it resets.
- **`NOTES.md`:** the notes file in each step's folder: your plan, problems and results, and the AI's memory of the step ([how to use it](#how-to-use-notesmd)).
- **Check:** anything that proves the work is right without asking the AI: a test, the typecheck, the MCP Inspector, or the response your server really returned.
- **Typecheck and tests:** the typecheck finds code that uses a library the wrong way; tests run the code and confirm it does what it should.
- **MCP Inspector:** a free tool that calls your MCP server directly and shows exactly what it returns.
- **Diff:** the list of lines a change added or removed. GitHub Desktop shows it before you commit.
- **Commit and push:** saving a checked change in Git, then sending it to your fork on GitHub. You do these yourself, never the AI.
- **API credits:** prepaid money that a program spends each time it calls an AI model directly.

## The idea in one line

**Let the free AI do the work, but never take its word that the work is right: check it yourself, and when a check fails, show the AI exactly what failed.**

Free AI models make more mistakes than paid ones, and they often say "done, it works" when it doesn't. So the AI's own report is never your proof. Your proof is a check that doesn't depend on the AI:

- **The typecheck and the tests,** and the MCP Inspector, which shows what your server really returns. (The typecheck catches code that uses a tool or library the wrong way; only the tests and the Inspector show the code actually works.)

When a check fails, don't tell the AI "it's broken, fix it". Paste the exact error, or the exact wrong figure and the right one, and ask it to fix that. Working this way, Quratulain's free tools cost her more hours but not lower quality, because every step still had to pass its checks before she submitted it. Keep the same checks and you can do the same.

## The six habits

Each habit is one thing you do, with an example.

1. **Write your plan down before the AI starts.** Before you ask for any work, write in `NOTES.md` ([how](#how-to-use-notesmd)) what you want, how you will know it's right, and what the AI must not touch. Start each new chat by asking the AI to read that file, so it always knows the plan, even if you switch to another free model.
   *Example: "Read NOTES.md. Then tell me your plan for this step. Don't change anything yet."*
2. **Ask for one small piece at a time.** Not the whole step at once: one tool, one table, one section of a report. Check that piece before you ask for the next one. Small pieces are easier to check, and free models make fewer mistakes on them.
3. **When something is wrong, show the AI exactly what is wrong.** Don't say "it doesn't work, fix it". Copy the exact error message, or point to the exact wrong figure and the right one. Tell the AI not to change your check to make it pass.
   *Example: "Your report says the total is 4,200, but the rows in the source file add up to 3,850. Recalculate it from the file and show me the rows you used."*
4. **Never take the AI's word for it. Check it yourself.** The AI will often say "done, it works" when it isn't. Run the check yourself: the test, the app, or the source file. Believe what the check shows, not what the AI says.
5. **If the free plan can't do something automatically, do it by hand and say so.** Some things need a paid plan to run on their own, such as a scheduled job or an automatic test. Do them by hand instead, and write down what you did and what happened, including anything that failed the first time.
6. **Write down everything you skipped.** If the free route can't do something at all, note it in `NOTES.md`: what you skipped, what you did instead, and what that can't prove. Then the grader sees an honest gap, not a hidden one.

## The free tools

This is everything Quratulain used in this bootcamp, with what a paid route would use instead. The free allowances are as she found them in December 2026; check the live numbers before you rely on them.

| What it's for | What a paid route would use | What she used | Cost |
| --- | --- | --- | --- |
| An AI agent that writes code in your folder | Claude Code (paid plan) | [OpenCode](https://opencode.ai/docs/), a free, open-source coding agent on your machine | $0 |
| The AI model the agent uses | One paid top model | OpenCode's free models: MiMo (`mimo-v2.6-flash-free`), Nemotron and Big Pickle, plus others when one hit its usage limit ([which model for what](#which-free-models-to-use)) | $0 |
| Chat apps, to test the work and get second opinions | Claude Pro or Max | The free plans of claude.ai and ChatGPT (accounts she already had, not bought for the bootcamp) | $0 |
| Hosting: the computers that run your server on the internet | Cloudflare Workers paid plan | Workers free plan (100,000 requests a day) | $0 |
| Background jobs and per-user memory (Cloudflare Queues, Durable Objects and Workflows) | Cloudflare paid plan | Included in the Workers free plan | $0 |
| Small, fast storage (Workers KV) | Paid storage | KV free plan (1 GB) | $0 |
| The sign-in database (Cloudflare D1) | Paid database | D1 free plan (5 GB) | $0 |
| The main business database (Neon) | Neon paid plan | Neon Free plan (0.5 GB per project, limited compute hours) | $0 |
| Search by meaning (Workers AI) | Paid AI usage | Workers AI free allowance (10,000 "neurons" a day, Cloudflare's unit of AI use) | $0 |
| Checking an MCP server | Paid testing services | The [MCP Inspector](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector), open source, on your machine | $0 |
| Storing the code, with checks that run automatically on every upload (GitHub and GitHub Actions) | GitHub paid | GitHub Free, with Actions on her public fork | $0 |
| Web address for the server | Her own domain name, such as `example.com` ($10 to $12 a year) | The free address Cloudflare gives every app it hosts, such as `learn-mcp-step-05.yourname.workers.dev`. Claude and ChatGPT connect to it just as well | $0 |
| Testing that the AI picks the right tool ("evals") | A script that sends 30 test requests to the AI through the paid Claude API and checks which tool it used | Typing the same 30 requests by hand into claude.ai and ChatGPT, and writing down whether each one picked the right tool | $0 |
| Payments | Stripe with real money | Stripe test mode only, with fake cards (`sk_test_` keys) | $0 |
| Spotting errors in the live server (monitoring) | Sentry or Datadog | Cloudflare's own logs, included in the free plan | $0 |

Check early that your free chat plans let you add a custom connector, not on the day you need it.

### Check before you rely on it

Her numbers are history: they are what she found in December 2026. Free models in particular come and go (OpenCode says some of its free models are free only for a limited time). Before you start, check each service you need at its official page, and know your fallback.

| Service | What she had (December 2026) | Where to check today | If it's gone or too small |
| --- | --- | --- | --- |
| Free coding models | MiMo, Nemotron, Big Pickle in OpenCode | [OpenCode models](https://opencode.ai/docs/models/) and [OpenCode Zen](https://opencode.ai/docs/zen/) | Another free model, Codex on ChatGPT's free plan, or a low-cost option from [Affordable Agentic AI Development](affordable-agentic-ai.md) |
| Codex on ChatGPT's free plan | Included, with usage limits | [Using Codex with your ChatGPT plan](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) | OpenCode with a free model |
| Custom connectors on free chat plans | Worked in claude.ai and ChatGPT | [Claude custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) and [ChatGPT custom MCP servers](https://developers.openai.com/api/docs/guides/custom-mcp-server) | Test in the client you can use and in the MCP Inspector, and say so in `NOTES.md` |
| Cloudflare Workers and its services | 100,000 requests a day | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) | Delete graded steps' resources; test locally |
| Workers AI | 10,000 neurons a day | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) | The test embedder for repeated runs |
| Neon | 0.5 GB per project | [Neon pricing](https://neon.com/pricing) | Smaller seed data; delete graded branches |
| GitHub Actions | Free on a public fork | [GitHub Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions) | Run the same checks locally before each commit |
| Stripe | Test mode | [Stripe testing](https://docs.stripe.com/testing) | Always test mode while you learn |

Write the date you checked, and anything that changed, in your Step 00 `NOTES.md`.

### Where she deliberately did not pay

| The temptation | Why she didn't need it | The free substitute |
| --- | --- | --- |
| A Claude Code subscription | OpenCode does the same work in her folder: edit files and run commands | OpenCode with free models |
| Paid Claude API credits for the tool-choice test | Typing the test requests by hand is real evidence when the results are written down honestly | The 30 test requests typed by hand into claude.ai and ChatGPT, with the results of the first try and the final try |
| A live integration that needs an always-on machine | A file export does the same job for a demo | A CSV import through a queue |
| Her own domain name | Claude and ChatGPT connect just as well to the free address Cloudflare gives every app | An address such as `learn-mcp-step-05.yourname.workers.dev/mcp` |
| Stripe with real money | Test mode runs the whole payment flow with fake cards | `sk_test_` keys and test cards |
| Sentry or Datadog | Cloudflare's own logs are free | Cloudflare's logs and traces |
| A bigger database plan | The free plan handled every step's data | Small sample data, and old database copies deleted once graded |

## Which free models to use

OpenCode lists its free models under `/models`, and the list changes. These are the ones Quratulain used and what she found:

| Model | Where it worked well | Where it struggled |
| --- | --- | --- |
| **MiMo** (`mimo-v2.6-flash-free`) | Routine edits, repetitive starter code, outlines of tests, drafting `NOTES.md` | Big changes across many files: needed more rounds of pasting errors back |
| **Nemotron** | Thinking work: reviewing designs, such as how each company's data is kept apart, and security notes | Sometimes suggested older versions of tools |
| **Big Pickle** | Quick, small changes in one file | Weaker on TypeScript's stricter rules, so the typecheck failed more often |
| Other free models | A backup when another model hit its usage limit or made a bad change | Inconsistent, so always checked with the typecheck and tests |

How to use them:

- **Match the model to the job.** A fast model for routine edits, a model that thinks things through for design and security, and the step's checks for both.
- **Switch, don't wait.** When a model starts returning errors or slows down mid-step, switch to another free model in the same session instead of waiting or paying. `NOTES.md` gives the new model the context in one read.
- **Expect out-of-date advice.** Free models often suggest older ways of doing things that no longer work (in this bootcamp, an old `McpAgent` class and features the MCP standard has removed). Keep the official docs open. In code, the typecheck catches most of these, because it checks your code against the versions you actually installed.
- **Trust nothing because it looks right.** Every change goes through the step's checks, and every change to sign-in, security or one company's data also gets your own read.

## Set up your free AI agent safely

This applies whichever free agent you use.

1. **Let it read the rules.** OpenCode and Codex read `AGENTS.md` at the repo root, which is where this bootcamp's rules live. Open each session by asking the agent to read `AGENTS.md`, the step's `README.md` and your `NOTES.md`.
2. **Give it least access.** Set the agent's permissions so it asks before it runs commands or edits files, and never let it commit or push. You commit, tag and push in GitHub Desktop.
3. **Mind where your work goes.** A free hosted model may log or train on what you send it. Read its data policy, and never give it keys, passwords, connection strings, `.dev.vars` or a client's private data.
4. **Keep `NOTES.md` current.** Free models hit usage limits, and you will switch models mid-step. If `NOTES.md` holds the design, the decisions and the last error, any model can pick up the work in one read.

## The loop for every step

### 1. Specify

Read the step's `README.md` and the lessons it links. Ask the AI for a plan, not the work: what it will make, what it will touch and how you will check it. Write the agreed plan into `NOTES.md`.

A plan prompt Quratulain used in this bootcamp:

```text
Read the step-06 README and NOTES.md. Before writing code, explain how row-level security should work here: who sets app.tenant_id, why the connector role must not have BYPASSRLS, and why Hyperdrive query caching must be off. Give me the migration and helper design as a plan, no code yet.
```

### 2. Build

One change at a time, with a check after each. When a check fails, paste the exact evidence back. Read every change that touches security, money, people's data or another company's data before you accept it, and ask the AI to explain a file before it edits one of these.

An error prompt Quratulain used in this bootcamp:

```text
npm test fails with: AssertionError: expected 'member' to be 'admin' in test/server.spec.ts:88, after enabling the organization plugin. The signed-in user's role claim comes back empty. Here is the exact output: [...]. Do not change the test. Fix the auth registration so the organization role claim is populated.
```

### 3. Check

Run every check the step asks for, and check the result outside the model: the tests, the source data, the app itself. In this bootcamp, the MCP Inspector did the hard work more than once: a free model said a tool "worked" while the client silently rejected it, and the same call in the Inspector showed the real error. That raw response, not the model's summary, became the next instruction.

### 4. Improve, check and commit

These are steps 4 and 5 of the [Panaversity AI Method](panaversity-ai-method.md), and they work on free tools too:

1. A failed check means the step isn't done, whatever any grade says.
2. Ask the AI to grade the work out of 10 with evidence and improve it in rounds toward 9.5 (the [end-of-step prompt](panaversity-ai-method.md#a-prompt-for-the-end-of-each-step)). Expect more rounds on a free model.
3. At milestones, get a second AI's review, using Codex on ChatGPT's free plan, opened on the same folder and told to review only, or a different free model.
4. Do the milestone work your bootcamp requires, and end `NOTES.md` with your three [reflection](take-charge-of-your-own-learning.md#after-each-step-reflect) lines.
5. Read the diff in GitHub Desktop, then commit, tag and push it yourself.

## What free costs you

**What the free plans could not do.** These are the hard limits Quratulain hit in this bootcamp:

1. **No automatic tool-choice test.** The script that sends the 30 test requests through the Claude API needs paid credits, so it never ran. She typed the 30 requests by hand instead. A test by hand doesn't run itself after every change, so she typed them all again whenever she changed how a tool was described.
2. **The Workers AI daily allowance.** Search by meaning (step 8) uses Workers AI, which is free only up to a daily limit, so she couldn't rebuild her search data many times in one day. For the automatic tests on GitHub she used a stand-in that costs nothing, and saved the free allowance for real runs.
3. **Neon's Free plan.** Its storage limit kept her sample data small, and because each step uses its own copy of the database (a "branch"), she deleted old copies once they were graded.
4. **The Workers free plan's daily limits.** Work on her own computer was unaffected, but she never tested thousands of live calls at once. Instead she proved her usage limit holds with a small test on her computer: 20 calls at the same moment could not get past a limit of 10.
5. **No always-on machine.** A live connection to a broker needs a process running all day, so her capstone imports a CSV export instead and names the live connection as future work.
6. **Usage limits and out-of-date advice in free models.** Hitting a limit forced her to switch models mid-step, and old advice had to be caught by the typecheck and the docs.
7. **What she could not test at all:** real-money payments, a real broker order and the paid automatic tool-choice test. Each is named in the relevant `NOTES.md`, so the grader can see what wasn't tested and why.

**What it cost in time.** Most of these would disappear with a paid agent and a top model, which is why the $0 claim is honest only when it names its price in hours:

1. **Switching models mid-step**, and re-explaining the context each time.
2. **Out-of-date suggestions**, caught only because the typecheck or the docs disagreed.
3. **Bugs that took several rounds.** One empty role claim in step 04 took three rounds of pasted errors; she estimates a strong paid model would have solved it in one.
4. **More type errors.** Free models wrote looser code, so the typecheck failed more often.
5. **Reading every change line by line** in GitHub Desktop, because free-model output was never trusted on sight.
6. **No one-click testing.** She typed 30 test requests by hand into two chat apps, and worked out why ChatGPT picked the wrong tool for two of them.
7. **Rebuilding context in each new session** from `NOTES.md` and the README, so `NOTES.md` had to be kept perfect.
8. **More hours per step.** Her rough estimate, from her own work rather than a benchmark: 30 to 40% more iterations on the hard steps.

**What free did not cost her: correctness.** Every step still passed its typecheck, tests, cross-tenant checks and manual client tests before she tagged it. The bar was the same; only the time to reach it was longer. That is her experience, not a promise: a beginner who skips the checks will get weaker work from a free model than from a paid one.

**When to pay.** If a deadline is tight, one month of a paid coding agent would likely save a week. For a bootcamp with flexible deadlines, free was the right call for her. Panaversity does not provide AI subscriptions: you choose, buy and manage your own.

## Quratulain's results

What she achieved in this bootcamp with this workflow, in December 2026:

- **The first learner to complete the bootcamp**, with $0 of new spending on AI subscriptions, hosting, databases, domains or API credits (she already had free claude.ai and ChatGPT accounts).
- **About 84 automated tests** passing by steps 17 to 20, plus the tests that prove one company can't see another's data and the security tests.
- **Tool-choice tests by hand (step 17):** she typed 30 realistic requests into each chat app and checked which tool the AI used. claude.ai picked the right tool 30 times out of 30 on the first try. ChatGPT got 28 out of 30 on the first try, and 30 out of 30 when she tried the two misses again. She wrote down both numbers.
- **Search by meaning (step 8):** 12 of 12 test questions answered from the right document.
- **Usage limits (step 20):** 20 calls at the same moment could not get past a limit of 10.
- **Every step deployed** on Cloudflare's free plan.

## How to use `NOTES.md`

`NOTES.md` is a plain text file in each step's folder. It is your notebook for that step and the AI's memory of it. Free AI models forget everything when a chat ends or hits its usage limit, and you will often switch models, so anything that matters must be written in this file, not left in the chat.

**Where it lives.** One `NOTES.md` in each step's folder, for example `step-03-.../NOTES.md`. If it isn't there, create it. The bootcamp grades it, so its own required items (such as a link or your reflection) also go in it, where the step's submission checklist says.

**When you write in it.**

| When | What you write | Who writes it |
| --- | --- | --- |
| Before you ask the AI for anything | What you are building, how you'll know it's done, and what the AI may and may not do (the first three parts of the template below) | You. The AI can suggest, but you decide |
| After you agree a plan with the AI | The plan: the pieces, in order | The AI drafts it; you read and correct it |
| Each time something fails | What failed, the exact error or wrong figure, and what fixed it | The AI drafts it; you check it |
| When you skip something or do it by hand | What, why, and what you did instead | You |
| At the end of the step | Your three reflection lines | You, in your own words |

**How the AI uses it.** Start every new chat, and every switch to another model, with:

```text
Read NOTES.md in this step's folder before anything else. Tell me in three lines where we are and what the next piece is. Don't change any files yet.
```

When a piece is done, end with:

```text
Add to NOTES.md what we just did, anything that failed and how we fixed it, and the next piece. Show me the change before you save it.
```

**A template to copy.** Paste this at the top of the step's `NOTES.md` and fill in the first three parts yourself before the AI does any work:

```markdown
## Step NN plan

### What I'm building
One sentence, in the client's words.

### How I'll know it's done
- The checks that must pass (tests, figures that must match the source, things the app must do)
- What I'll keep as proof (test results, screenshots, the source rows)
- Grade target: 9.5 out of 10, but any failed check means not done

### What the AI may do
- Without asking: read files, edit files in this step's folder, run the checks
- Ask me first: install anything, change a database, publish anything, anything that costs money
- Never: commit or push, show or copy passwords and keys, touch another step's folder
- Stop and tell me if: a check fails twice in a row, or a change touches sign-in, money or another company's data

### The plan
The pieces, in order, and any decisions and why.

### Problems and fixes
Which model I used, what failed (the exact error or wrong figure), and what fixed it.

### Done by hand or skipped
What, why, and what I did instead.
```

## Checklist for each step

- [ ] I read the step's README and its lessons before asking for work.
- [ ] The plan is in `NOTES.md`, and the AI reads it back each session.
- [ ] I made one change at a time, with a check after each.
- [ ] I pasted exact evidence back and never let the AI change a check to pass.
- [ ] I checked the result outside the model, not just in its summary.
- [ ] I read every change that touches security, money or people's data.
- [ ] The step's checks and submission checklist pass.
- [ ] I graded and improved the work in rounds, with a second AI's review at milestones.
- [ ] Anything I did by hand or skipped is labelled in `NOTES.md`, with its free substitute and its limit.
- [ ] No keys, passwords or private data went to a model or into git.
- [ ] `NOTES.md` ends with my reflection, and I committed, tagged and pushed in GitHub Desktop.

## In this bootcamp

This is the bootcamp Quratulain completed with this workflow. Below is how she did each step for $0, with corrections where the bootcamp's rules are stricter than her notes.

**Your free agent.** [OpenCode](https://opencode.ai/docs/) with its [free models](https://opencode.ai/docs/models/), with [permissions](https://opencode.ai/docs/permissions/) set to ask before commands and edits. Codex on ChatGPT's free plan also works. Everything the bootcamp uses fits the free plans ([Costs and cleanup](costs-and-cleanup.md)). Check before step 1 that your free Claude and ChatGPT plans let you add a custom connector: see [Claude's help](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) and [OpenAI's page](https://developers.openai.com/api/docs/guides/custom-mcp-server).

**Your checkers.** `npm run typecheck` and `npm test` after every change, the MCP Inspector against `http://localhost:8787/mcp` (`tools/list`, `tools/call`, `resources/read` and the raw responses), the cross-tenant suite from step 7, and screenshots from real Claude and ChatGPT sessions.

**Every step from 2.** Copy the previous step as [Copying a step](../AGENTS.md#copying-a-step) says: its own Worker, KV namespace, D1 database, Neon branch and Hyperdrive config, never the previous step's. If you hit a free-plan limit, delete a graded step's resources ([Costs and cleanup](costs-and-cleanup.md)) rather than sharing them.

### Step by step

- **00 Readiness check.** Self-tests on Git, the terminal, TypeScript, HTTP and JSON, SQL and secrets, written by hand into `NOTES.md`. No AI needed.
- **01 Hello world.** One prompt for a minimal remote MCP server with one tool at `/mcp`, using `createMcpHandler`; MiMo got the typecheck to pass first time. Test with the Inspector's `tools/list` and `tools/call`, then a screenshot in Claude. There is no `initialize` handshake: the [2026-07-28 spec](https://modelcontextprotocol.io/specification/2026-07-28/changelog) removed it, along with protocol sessions, though free models often still suggest both.
- **02 Tool design.** Five tools with tight Zod schemas and `readOnlyHint` and `destructiveHint` annotations, generated one at a time. She read every schema and rewrote the descriptions herself: this is where judgment beats model size. Test: does each client pick the right tool?
- **03 Resources and prompts.** Two resources and one prompt, registered one at a time with a typecheck and test after each. Test with the Inspector's `resources/read` and `prompts/get`, and in both clients.
- **04 Auth.** The hardest step for free models. Split it into four increments, each finished before the next: (1) the auth handler and sign-in page, (2) the D1 migration, (3) the organization plugin and membership, (4) the token for MCP. The organization role claim took three rounds of pasted errors and a read of Better Auth's source. Test the full OAuth flow, then a two-account demo: account A's notes are invisible to account B.
- **05 Relational databases.** The entity diagram (customers, categories, products, orders, order items, with composite `(org_id, id)` keys) in `NOTES.md` before any SQL, then migrations from a flat table to third normal form. The AI wrote them; she checked every foreign key and `org_id` by hand.
- **06 Neon production.** The tenant helper wrapping `set_config('app.tenant_id', $1, true)`, `FORCE ROW LEVEL SECURITY` on every table and a connector role without `BYPASSRLS`. Prove the tests work: plant a missing `WHERE`, a missing `WITH CHECK` and a query outside the tenant helper, confirm the tests catch all three, then remove them and write the proof in `NOTES.md`.
- **07 Multi-tenancy.** The tenant module resolves the company, user and role on every request; KV keys and Durable Object names start with the company. Test: company A's tools against company B's data must return the same "not found".
- **08 Semantic search.** `bge-m3` embeddings through the Workers AI binding, a search tool with a threshold and citations of document and line. Her question set scored 12 of 12 with the real embedder; run it in CI with the deterministic test embedder so the daily allowance is spent only on real runs.
- **09 MCP Apps widgets.** Four React widgets, one prompt per widget ("host theme via CSS variables, no external requests"), bundled into self-contained files with Vite and `vite-plugin-singlefile`. Test in both clients, and confirm the content security policy blocks every external call.
- **10 Skills over MCP.** One shared skill plus a per-company playbook served only to that company, with frontmatter checked at build time. Test `skills/list`, `skills/get` and `skill://` reads in the Inspector, and the fallback for clients without the extension.
- **11 Durable Objects.** One object per `org:<orgId>:user:<userId>`, an alarm that deletes stale drafts after 24 hours, and a rate limiter. Test: two users never see each other's state, and call N+1 is refused with a retry time.
- **12 Queues.** The import tool validates, sends batches of 50, and the consumer writes idempotently (a unique index skips re-delivered rows), with a dead-letter queue after three retries. Her test: a 1,000-row CSV imported, 40 bad rows reported with reasons, and re-delivery made no duplicates.
- **13 Workflows.** A purchase-order workflow with `step.waitForEvent` (a three-day expiry), a retry-safe receive step and the tenant envelope on every run. Test: approve, deliver, and stock goes up exactly once. Waiting runs use no CPU on the free plan.
- **14 Tasks.** Expose the step 13 Workflow as a real MCP task that the client checks with `tasks/get`. Her status tool is the fallback for clients without Tasks, not the Tasks implementation.
- **15 Events.** Check the [client support matrix](https://modelcontextprotocol.io/extensions/client-matrix) first: in November 2026 it listed no Events support in Claude. Test delivery with the Inspector, and the `list_recent_events` fallback in both clients.
- **16 Security hardening.** The threat model first (her `SECURITY.md` has risks R1 to R9), then token audience checks, least-privilege tools, confirmations sealed with an HMAC, and an injection test. Every risk has a test: tampered, expired and wrong-audience tokens get 401, and an injected string comes back fenced as untrusted data. Keep the sealed confirmation in every later step, because a free model refactoring may "simplify" it to a plain `confirm: true`.
- **17 Testing and evals.** The test plan in `NOTES.md` first (unit, integration, isolation, evals, traces); about 84 tests in the Workers runtime; `evals/` with 30 realistic prompts and the expected tool or widget; structured logs with request ID, company, tool and outcome but no arguments or row data; traces from Workers observability. With no Claude API credits, run all 30 prompts by hand in claude.ai and ChatGPT, record first-pass and final results, still write the `npm run evals` script, and give the reason in `NOTES.md`. The step's checklist accepts this.
- **18 Deploy.** Staging and production each get their own D1, KV and queues, all on the free plan; GitHub Actions runs tests, then staging, then a manual approval for production; `RELEASE.md` documents the rollback. Test both clients against the production URL.
- **19 Generative UI dashboard.** A dashboard tool that composes approved widget blocks, with a 25-prompt eval for which blocks the model picks. Test "How did we do this month?" in both clients.
- **20 Billing.** A per-company plan meter in a Durable Object, signed checkout links, and a Stripe webhook with signature checks and idempotency (the same event twice changes the plan once). Her race test: 20 concurrent calls could not pass a plan limit of 10. Test mode only.
- **21 Capstone.** Quratulain built TradeLens, an AI trading journal, choosing a queue-based CSV import, a weekly-review skill and a calendar widget as her extras, and replacing a live broker connection with the CSV import. Name every paid feature you leave out and its free substitute.

**Milestones.** Steps 4, 8, 10, 15, 18 and 21: a second AI's review and the [project defence](../SUBMITTING.md).

---

*Written by Quratulain Bilal and edited by Panaversity. Back to the [bootcamp README](../README.md).*
