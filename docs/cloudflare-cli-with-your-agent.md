# Let Claude Run the Cloudflare CLI

In this bootcamp you don't type Cloudflare commands. Claude does. You ask for what you want in a step's thread, read the command Claude proposes, approve it, and ask Claude to explain what happened. That is how an FDE works with a coding agent, and it is how you learn the commands: by asking about each one, not by memorizing it.

The Cloudflare CLI is `cf` 1.0, Cloudflare's recommended command-line tool since 8 December 2026 ([announcement](https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/)). Each step installs it as a development package, so Claude runs it as `npx cf ...` from the step folder, or through the step's npm scripts (`npm run dev`, `npm run deploy`). A few jobs still use Wrangler, Cloudflare's older tool, such as exporting a D1 database. The same rule applies to those. Wrangler signs in separately from `cf`, so the first time one of those jobs comes up, Claude runs `npx wrangler login` and you approve it in your browser.

## What `cf` is: more than a wrapper around Cloudflare's API

`cf` does three jobs, and its install size shows it. A fresh install comes to about 280 MB, measured on 10 December 2026 with `cf` 1.0.0 (Vite and Cloudflare's Vite plugin included):

| Job | What it does | Its share of the install |
| --- | --- | --- |
| **API client** | Signs in, deploys, sets secrets, runs remote D1 commands, reads logs | Small, inside the 21 MB `cf` package |
| **Build tool** | Vite and Cloudflare's Vite plugin bundle your code the way Cloudflare will run it | A few MB |
| **Local runtime** | `workerd`, the same open-source engine Cloudflare runs in production, plus Miniflare, which simulates KV, D1, Durable Objects, Queues and Workflows around it | 152 MB for `workerd` alone, over half the install |

The local runtime is why `npx cf dev` runs your MCP server on your own computer. That gives you fast feedback without a deploy, lets Claude try things against local data without touching anything live, costs nothing from your Cloudflare allowance, and makes the tests (Cloudflare's Vitest plugin runs them in the same engine) mean something in production. It is also why every step tests the local `/mcp` endpoint with the MCP Inspector before it deploys.

### What still needs the internet

Once `npm install` has run, building, type generation, tests, `npx cf dev` and the local D1 database (`npx cf d1 raw --local`) work without a connection. These don't:

- **Anything at Cloudflare:** signing in, deploying, secrets, logs and remote databases. `cf d1` commands are remote unless they say `--local`.
- **Cloud services your code calls, even in local dev:** Neon is a cloud database, and Workers AI and model APIs such as the Claude API run in their providers' clouds.
- **Claude and ChatGPT as clients.** They connect from their own clouds, so they can't reach `localhost`; they need a deployed URL.
- **Your coding agent.** Claude Code, Codex and OpenCode need the internet to reach their model.

### Build with a CLI, deliver with MCP

MCP is designed for agents, so why does your coding agent use a CLI? Because it depends on where the agent runs.

- **A coding agent with a terminal** (Claude Code, Codex, OpenCode) is often better off with a CLI. Models have seen a huge amount of shell use, a CLI costs no context until the agent asks for a command (an MCP server's tool descriptions are sent before any work starts), and only a CLI can build and run the project on your computer.
- **An agent without a terminal** (Claude or ChatGPT in the browser or app, and your client's users) can act only through tools, so it needs an MCP server: typed tools, OAuth sign-in, per-tool permissions and limits per company.

So your agent uses `cf` to build and ship, and Stockroom's users, in Claude and ChatGPT, use the MCP server you build. Cloudflare offers both for the same reason: `cf` for coding agents, and an MCP server for agents without a terminal, which covers more than 2,500 API endpoints with two tools, search and execute, in about 1,000 tokens, by [Cloudflare's own count](https://blog.cloudflare.com/code-mode-mcp/). The book makes the same point in [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/).

### `cf` or the Cloudflare MCP server?

Cloudflare also has an MCP server that connects an agent to your Cloudflare account. It is only the first of `cf`'s three jobs: an API wrapper that reaches your account in the cloud. It can't build your project or run it on your computer. So use `cf` for building and shipping; the MCP server is an optional extra window into the account, for questions such as "what's in my KV namespaces". If you add it, two cautions: the command rules below match shell commands, so they don't cover its tools and you would need separate rules for them, and its sign-in usually reaches your whole account, so keep it off in this program unless you need it.

## Installing it

You don't install `cf` on your computer yourself. Cloudflare lets a project list it as a development package, and projects created with `cf init` already do ([get started](https://developers.cloudflare.com/cf/get-started/)). So each step has `cf` in its `package.json`, and `npm install` brings it, together with Vite and Cloudflare's Vite plugin, which `cf` builds with in a project made by `cf init`. A plain Worker converted from Wrangler with `cf migrate` keeps Wrangler's bundler, and Wrangler itself, until you move it to the Vite plugin ([how migration works](https://developers.cloudflare.com/cf/wrangler/#how-migration-works)). Expect about 280 MB in each step's `node_modules`, more than half of it the local Workers runtime (`workerd`), so install while you have a good connection. That way every learner, and every step, uses the version the lockfile pins. `cf` needs the current Node.js LTS (this bootcamp uses Node 24); Cloudflare doesn't support Bun for it. Check it with:

```text
Run npx cf --version in this step's folder and tell me which version is installed and where it came from (this step's package.json, or somewhere else). If it isn't installed, tell me why before you install anything.
```

Cloudflare also offers a global install (`npm install --global cf`). Don't use it here: a global copy can differ from the step's pinned version.

## The rule

- **Claude runs every `cf` and `wrangler` command.** You approve each one that isn't routine, after reading it.
- **You type a command yourself only when Claude must not see what goes into it.** In this bootcamp that is one case: a secret value. Creating a Hyperdrive config counts too, because its request holds a database password (see [Hyperdrive](#hyperdrive-the-command-you-run)). When a step needs a deployed secret, Claude writes the command for you, such as `npx cf workers secrets update BETTER_AUTH_SECRET`, and you run it in your own terminal and paste the value at its hidden prompt. A key never goes into a prompt, a chat or a file Claude reads.
- **Some steps are yours by hand.** Making your Cloudflare account, approving `cf`'s sign-in in your browser, and deleting a database in the Cloudflare dashboard. Claude can't click in a browser, and a deleted database can't be restored.

## Cloudflare jobs and the `cf` command for each

Use `cf` for every Cloudflare job it can do, and the dashboard only to look around. When Claude proposes a command, check it against this table. Commands that take an ID (such as `<queue-id>`) need the resource's ID, not its name; Claude can find it with the matching `list` command. Each command was checked in `cf` 1.0.0 on 10 December 2026.

| Job | Command | Who runs it |
| --- | --- | --- |
| Create a KV namespace | `npx cf kv namespaces create` | Claude, after you approve |
| Create a D1 database | `npx cf d1 create` | Claude, after you approve |
| Create a queue | `npx cf queues create` | Claude, after you approve |
| Create an R2 bucket | `npx cf r2 buckets create` | Claude, after you approve |
| Create an AI Gateway | `npx cf ai-gateway gateways create` | Claude, after you approve |
| Create a Hyperdrive config for Neon, with query caching off | `npx cf hyperdrive create --body ...` | **You**, because it holds a password (below) |
| Serve the Worker on a custom domain | `domains` in `cloudflare.config.ts`, applied by `npx cf deploy` | Claude, after you approve the deploy |
| See Durable Object namespaces | `npx cf durable-objects namespaces list` | Claude |
| See a queue's backlog, or its dead-letter queue's | `npx cf queues metrics get <queue-id>` | Claude |
| Watch Workflow runs | `npx cf workflows instances list`, then `npx cf workflows instances get <instance-id>` | Claude |
| Read logs and traces | `npx cf o11y telemetry query`, or `npx cf observability tail --worker <name>` for live logs | Claude |
| Turn on a billing notification | `npx cf alerting policies create` (alert type `billing_usage_alert`) | Claude, after you approve |
| Export a D1 database | `npx wrangler d1 export` (`cf` can't yet) | Claude, after you approve |

For any other job, Claude should look the command up rather than guess: `npx cf cli search "<what you want to do>"` lists matching commands, and `npx cf docs search "<question>"` searches Cloudflare's docs. Keep those searches free of names, domains and IDs, as `cf` itself asks.

### Hyperdrive: the command you run

A Hyperdrive config is created with the database role's password inside the request, and this stack needs query caching off, which `cf` sets only through the raw request (`--body`). So:

1. Claude writes the request to a git-ignored file, `hyperdrive.json`, with the Neon host, database, role and `"caching": { "disabled": true }`, and the password left as `PASTE-PASSWORD-HERE`.
2. You replace the placeholder with the password in your editor, then run `npx cf hyperdrive create --body "$(cat hyperdrive.json)"` in your own terminal, in the step folder. In Windows PowerShell, use `--body (Get-Content hyperdrive.json -Raw)`.
3. You give Claude only the ID the command prints, for `cloudflare.config.ts`, and delete `hyperdrive.json`.

A prompt for it:

```text
This step needs a Hyperdrive config. Write hyperdrive.json for it (Neon host, database, the connector role, caching disabled, the password as PASTE-PASSWORD-HERE), check that the file is git-ignored, and tell me the exact command to run in my own terminal. Don't run it and don't read the file after I edit it. I'll give you the ID.
```

We checked this request with `--dry-run` on 10 December 2026 (it accepted `"caching": { "disabled": true }`), not against a live account yet.

## Set it up in your agent

You can work in Claude (the default for this bootcamp), and also in Codex or OpenCode if you follow [The Quratulain Zero-Cost AI Workflow](quratulain-zero-cost-ai-workflow.md). The idea is the same in all three: routine commands run, risky ones ask you first, and setting a secret by hand is refused.

| | Claude (project threads, the Code tab, the `claude` CLI) | Codex | OpenCode |
| --- | --- | --- | --- |
| How it asks | Claude asks before any command that isn't read-only, unless a rule allows it. Use *Plan* mode to see the plan first | Keep *Ask for approval*. A deploy needs the network, which Codex's workspace sandbox doesn't give, so Codex asks first | Use the *plan* agent first, then *build*. A command that no rule matches asks |
| Where the rules live | `.claude/settings.json` in your fork, or `.claude/settings.local.json` for rules only you use | `.codex/rules/default.rules` in your fork (read only once you trust the project), or `~/.codex/rules/default.rules`. Restart Codex after a change | `opencode.jsonc` at your fork's root |
| Let `cf dev` run | `"allow": ["Bash(npm run dev*)", "Bash(npx cf dev*)"]` | `prefix_rule(pattern = ["npx", "cf", "dev"], decision = "allow")` | `{ "action": "shell", "resource": "npx cf dev*", "effect": "allow" }` |
| Ask before a deploy | `"ask": ["Bash(npm run deploy*)", "Bash(npx cf deploy*)"]` | `prefix_rule(pattern = ["npx", "cf", "deploy"], decision = "prompt")`, plus one for the script names, such as `prefix_rule(pattern = ["npm", "run", ["deploy", "deploy:staging"]], decision = "prompt")` | `{ "action": "shell", "resource": "npx cf deploy*", "effect": "ask" }` |
| Ask before a remote database change | `"ask": ["Bash(npx cf d1 migrations apply*)"]` | `prefix_rule(pattern = ["npx", "cf", "d1", "migrations", "apply"], decision = "prompt")` | `{ "action": "shell", "resource": "npx cf d1 migrations apply*", "effect": "ask" }` |
| Never set a secret | `"deny": ["Bash(npx cf workers secrets update*)", "Bash(npx wrangler secret put*)"]` | `decision = "forbidden"` for `["npx", "cf", "workers", "secrets", "update"]` and `["npx", "wrangler", "secret", "put"]` | `"effect": "deny"` for `npx cf workers secrets update*` and `npx wrangler secret put*` |
| When two rules match | Deny first, then ask, then allow ([permissions](https://code.claude.com/docs/en/permissions)) | The strictest wins: forbidden, then prompt, then allow ([rules](https://learn.chatgpt.com/docs/agent-configuration/rules)) | The last rule that matches wins ([permissions](https://opencode.ai/docs/permissions/)) |

In OpenCode, never start a session with `--auto`: it approves every command that no rule denies, so an ask rule no longer stops anything (book [field guide F5](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f5-opencode-version-2)). Name both tools in every rule: a rule for `npx cf deploy` doesn't stop `npx wrangler deploy`. A rule covers the commands an agent usually writes; it isn't a lock, so you still read each command before you approve it. Codex's rules were checked with Codex CLI 0.175.0 on 10 December 2026: `codex execpolicy check` gave `prompt` for `npx cf deploy` and `npm run deploy:staging`, `forbidden` for `npx cf workers secrets update` and `npx wrangler secret put`, and `allow` for `npx cf dev`. Check your own rules the same way, with the prompt below, because an agent's rule format can change between versions.

You don't write these files by hand either. Ask:

```text
Set up command rules for this fork in [Claude / Codex / OpenCode], following docs/cloudflare-cli-with-your-agent.md: let npm run dev, npm test and npx cf dev run; ask before any deploy, rollback, delete or remote D1 migration, with cf or wrangler; deny setting secrets with cf or wrangler, and git push. Show me the file before you save it, then prove the rules work without changing anything at Cloudflare: run npx cf build, then try npx cf deploy --prebuilt --dry-run, which should ask me first, and npx cf workers secrets update TEST_ONLY, which should be refused. In Codex, check both with codex execpolicy check instead of running them.
```

## Prompts that teach you `cf`

Use these in any step, in any of the three agents. Send the first one at the start of every thread that will use `cf`.

Before each command:

```text
Before you run any cf or wrangler command in this thread, tell me in two or three sentences what it does, whether it acts on my computer or on Cloudflare, and which Worker, database or mode it targets. Then wait for my approval.
```

After a command:

```text
Explain the output of the command you just ran, line by line, in plain words. Which lines show it worked, and what would I see if it had failed?
```

Before a deploy:

```text
Do a dry run of this step's deploy (npx cf build, then npx cf deploy --prebuilt --dry-run). Don't deploy. Tell me the Worker's name, its bindings, its compatibility date and how big the upload is, and check that the name is this step's learn-mcp-step-NN.
```

Checking the account:

```text
Run npx cf auth whoami and tell me which Cloudflare account and email address cf will use. If it isn't signed in, run npx cf auth login and tell me what to approve in my browser.
```

Local or remote (from step 4, when D1 arrives):

```text
Before you run any cf d1 command, tell me whether it reaches the local database on my computer or the remote one at Cloudflare. cf d1 commands are remote unless they say --local, which is the opposite of Wrangler.
```

Asking for a secret command:

```text
This step needs a deployed secret. Don't run anything. Write the exact command I should run in my own terminal, from which folder, and what its prompt will ask me. I'll paste the value there myself.
```

Comparing with older guides:

```text
For the cf command you just ran, show me the Wrangler command that did the same job, and explain what changed between the two. Run neither.
```

At the end of a step:

```text
Ask me three short questions about the cf commands we used in this step. Then tell me which of my answers were wrong, and why.
```

Write what you learned in the step's `NOTES.md`, in your own words: which commands Claude ran, what each did, and one you'd now recognise in someone else's terminal.

---

[← Back to the README](../README.md)
