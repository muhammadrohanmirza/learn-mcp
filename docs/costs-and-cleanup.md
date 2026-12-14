# Costs and Cleanup: What This Bootcamp Uses, What Can Cost Money, and What to Delete

This guide helps you keep the bootcamp's spending predictable. It lists every service the 24 steps use, the plan you need, what could start to cost money, and what you may delete once a step is graded. Prices and free allowances change, so each row links the official page: check it before you upgrade anything.

For AI tools themselves (which Claude plan, cheaper coding agents, API costs), read [Affordable Agentic AI Development](affordable-agentic-ai.md), and for the $0 route of the first learner to complete the bootcamp, [The Quratulain Zero-Cost AI Workflow](quratulain-zero-cost-ai-workflow.md).

## The rule: no paid resource without your yes

- Stay on free plans unless a step says otherwise. Every step in this bootcamp is designed to fit the free plans of Cloudflare and Neon, as long as you clean up graded steps as you go (see the two limits below), and Stripe runs in test mode only.
- If you ever upgrade (for example to Cloudflare's Workers Paid plan), set a budget or usage alert first, and write down why in that step's `NOTES.md`.
- Never let Claude create a paid resource, change a plan or enter payment details. Those choices are yours, in each product's dashboard (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop), item 6).

## What each service costs you

Checked on November 27, 2026.

| Service | Steps | Plan you need | What could cost money | Official page |
| --- | --- | --- | --- | --- |
| Claude | All | A paid plan (Pro or higher) for Claude Code and Claude projects | Your subscription; usage limits can slow you down, not charge you more | [Claude pricing](https://claude.com/pricing) |
| ChatGPT | All (testing) | A plan and, on a work account, a workspace that allows adding a custom MCP server | Your subscription, if your plan needs one | [Add a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server) |
| Cloudflare Workers | 1 to 21 | Workers Free | Nothing on the free plan: a request over the daily limit fails instead of being billed | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Workers KV | 2 to 4, 7 on | Workers Free | Nothing on the free plan; heavy writes hit the daily limit | [KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| D1 (sign-in data) | 4 on | Workers Free | Nothing on the free plan at bootcamp size; a new database over the limit is refused. **Watch the database limit (below)** | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| Neon Postgres | 5 on | Neon Free | Nothing on the free plan; a project over its limits pauses or refuses new branches. **Watch the branch limit (below)** | [Neon plans](https://neon.com/docs/introduction/plans) |
| Hyperdrive | 6 on | Workers Free (limited daily use) | Nothing on the free plan; over the daily limit, queries fail until 00:00 UTC | [Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/) |
| Workers AI (embeddings) | 8 on | Workers Free (a daily free allowance of Neurons) | Nothing on the free plan; going past the daily allowance needs Workers Paid | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Durable Objects | 11 on | Workers Free (SQLite-backed objects only) | Nothing on the free plan at bootcamp size. Use the SQLite storage backend, the default for new classes | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Queues | 12 on | Workers Free | Nothing on the free plan at bootcamp size | [Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/) |
| Workflows | 13 on | Workers Free | Nothing on the free plan at bootcamp size. Free-plan runs keep their state for 3 days | [Workflows pricing](https://developers.cloudflare.com/workflows/reference/pricing/) |
| Claude API (evals) | 17 on, and 23 if you choose an API build | An Anthropic API account with a small prepaid balance | A few cents to a few dollars per eval run, depending on the model and the size of your eval set | [Claude pricing](https://claude.com/pricing) |
| Stripe | 20, and 21 if you choose billing | A free Stripe account, **test mode only** | Nothing in test mode. Never switch to live keys in this bootcamp | [Stripe testing](https://docs.stripe.com/testing) |

The one real cost is your Claude subscription, plus a little for the Claude API from step 17. The exam-preparation steps 22 to 24 create no Worker, branch or database: their drills run locally on throwaway branches of your own fork, and the book's sample exam and the bootcamp's mocks are free. Everything else fits free plans if you follow the steps and delete each graded step's Neon branch and D1 database as you go.

## The Neon branch limit

Each step from 5 to 20 uses its own Neon branch (`step-05` to `step-20`), so a later migration never breaks an earlier step that is still being graded. That is 16 branches, plus `main`, and **Neon's Free plan allows 10 branches per project** ([Neon plans](https://neon.com/docs/introduction/plans)). So you will need to delete old branches as you go:

1. Once a step's grade is in, you may delete its branch (and stop its Worker, below). Keep the branch of any step still waiting for a grade.
2. In practice, keep only the last few steps' branches. For example, when you create `step-12`, delete `step-05` to `step-08` if they are graded.
3. Never delete `main` or the branch your current step is using, and never delete a branch before its step is graded.
4. Delete a branch yourself in the Neon Console, on its **Branches** page, not by asking Claude: a deleted branch can't be restored.

If you'd rather not delete anything, start a second Neon project at step 13 and create the remaining branches there.

## The D1 database limit

Each step from 4 to 20 deploys its own Worker with its own D1 database for sign-in (`learn-mcp-step-04-auth` to `learn-mcp-step-20-auth`), so testing one step never signs users into another. That is 17 databases, plus staging in step 18 and your capstone's, and **the Workers Free plan allows 10 D1 databases per account** ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)). Without cleanup, `cf d1 create` refuses a new database at step 14 (sooner if you made test databases), with "You have reached the maximum number of D1 databases". Choose one way through before you get there:

1. **Export, then delete graded steps' databases (free).** Once a step's grade is in, ask Claude to export its database with `npx wrangler d1 export learn-mcp-step-NN-auth --remote --output=step-NN-auth.sql` and to check the file isn't empty (`cf` 1.0 has no D1 export command yet, and Wrangler still runs beside it for this), keep the file outside your repo (it holds users' emails), and delete the database and the step's Worker in the Cloudflare dashboard. That step's `/mcp` URL stops working, so write in its `NOTES.md` that the Worker was retired after grading and where the export is. Its tag and code stay in your fork.
2. **Use a second Cloudflare account from step 13 (free).** Sign up for a second free account (that part is yours, in the browser), then ask Claude to create a second sign-in profile with `npx cf auth create second-account` and bind it to the step folder with `npx cf auth activate second-account`, approving the sign-in in your browser, and deploy the remaining steps there, the same way as a second Neon project above. Your earlier steps stay live on the first account.
3. **Upgrade to Workers Paid** if you want every step live on one account. Set a budget alert first and write down why in `NOTES.md` (see the rule at the top).

Never delete the database of a step still waiting for a grade, and delete databases yourself in the dashboard, not by asking Claude: a deleted database can't be restored without its export.

## Cleanup after grading

| Resource | When you may delete it | How |
| --- | --- | --- |
| A step's Worker (`learn-mcp-step-NN`) | After that step's grade is in. Keep at least your latest step and your capstone live, because they are your portfolio | In the Cloudflare dashboard, open the Worker and delete it from its settings |
| A step's Neon branch | After that step's grade is in | In the Neon Console, as above |
| Queues and dead-letter queues | After the steps that use them (12 on) are graded and you have deleted their Workers | In the Cloudflare dashboard, on the Queues page |
| A step's D1 database, and test KV namespaces | After the steps that use them are graded. Export a D1 database first (above) | In the Cloudflare dashboard, on the D1 and KV pages |
| Stripe test data | Any time | In the Stripe dashboard, in test mode |
| `.dev.vars` and test keys | Never commit them; rotate any key you shared by mistake | See Step 00, check 6 |

Tags in your fork stay forever, even after you delete a Worker or a branch, so your submitted code is never lost.

## Before your capstone

Your capstone is meant to be shown to clients, so keep it live after grading. Its Worker, its Neon project (or branch) and its D1 database are the only resources you need to keep long term.
