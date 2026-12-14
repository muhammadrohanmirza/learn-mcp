# Step 01: Hello World: A Minimal Remote MCP Server on Cloudflare

Build and deploy the smallest useful remote MCP server: two small tools, written in TypeScript, running on Cloudflare Workers, and connected to Claude and ChatGPT.

> 🏬 **Stockroom's ask:** Meet your client. Throughout this bootcamp you work for **Stockroom**, a fictional startup that sells AI-native back-office software to small distributors and retailers, as its Forward Deployed Engineer (see [Your client: Stockroom](../README.md#your-client-stockroom)). Its first ask is small: Stockroom wants proof that its customers can reach a server of yours from Claude and ChatGPT before it pays for anything bigger. A live `/mcp` URL with two working tools is that proof.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [12.1 From a chat to a coding agent](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/from-chat-to-coding-agent/). How to drive Claude Code to build the server.
- [14.7 JSON and REST APIs](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/json-and-rest-apis/). MCP is JSON over HTTP, so you'll read a lot of requests and responses.
- [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/). Client, server, tool call and reply in one diagram.
- [Field guide F1, Cloudflare from zero](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f1-cloudflare-from-zero-and-running-the-servers-on-your-computer). What a Worker is and how to run one locally.
- [Field guide F2, The MCP Inspector](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f2-the-mcp-inspector). Test the server before connecting a client.

**Official docs.** Keep these open while you build:

- [MCP specification (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28). The protocol itself: hosts, clients, servers and messages.
- [MCP: Key changes in 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog). Why the protocol is now stateless, and which older features (sessions, the `initialize` handshake, sampling) to ignore when a tutorial still shows them.
- [MCP: Streamable HTTP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http). How a remote server talks to clients at `/mcp`.
- [MCP: Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). Tool names, descriptions and input schemas.
- [MCP Inspector](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector). Testing your server before connecting a client.
- [Cloudflare CLI: deploy your first Worker](https://developers.cloudflare.com/cf/get-started/first-worker/). Creating, running and deploying a Worker with `cf` and `cloudflare.config.ts`.
- [Cloudflare CLI: use cf with coding agents](https://developers.cloudflare.com/cf/agents/). Signing in yourself, and how Claude finds the right `cf` command.
- [Cloudflare Workers: TypeScript](https://developers.cloudflare.com/workers/languages/typescript/). Worker types and `tsconfig.json` (with `cf`, the types come from `cf workers types`).
- [Cloudflare: Model Context Protocol](https://developers.cloudflare.com/agents/model-context-protocol/). Cloudflare's guide to remote MCP servers.
- [Cloudflare: MCP handler API (`createMcpHandler`)](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/). The stateless handler this bootcamp uses to serve `/mcp`. (The older `McpAgent` class is deprecated, so don't follow tutorials that use it.)
- [OpenAI: add a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server). Connecting your server in ChatGPT Plugins (formerly developer mode) and calling its tools with `@`.
- [Cloudflare: workers.dev routes](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). Where your public `/mcp` URL comes from.

## Why this step matters

Everything else in this bootcamp builds on a server that is reachable over the internet. Before adding auth, databases or UI, we want the full loop working end to end: write a tool, deploy it, connect a client, and watch the model call it.

## Why this technology in an MCP server: Cloudflare Workers and Streamable HTTP

- **What it is.** Cloudflare Workers run your TypeScript on Cloudflare's global network. Streamable HTTP is the MCP transport that lets a client talk to a server over an ordinary HTTPS URL, here `/mcp`.
- **Why an MCP server uses it.** claude.ai, Claude Desktop connectors and ChatGPT all connect to **remote** MCP servers by URL. A remote server is installed once and used by every client and every user, with nothing to install on their computers. Workers give you that URL with no server to manage, start instantly, scale down to zero when idle, and have a free plan, which suits a server that may get ten calls a day or ten thousand.
- **What it solves.** A local (stdio) server only runs on one person's computer and can't be reached from claude.ai on the web or from ChatGPT. A remote server can, so it can serve paying clients.
- **Alternatives.** Node.js on a container or VM (Fly.io, Render, Google Cloud Run), or serverless functions on Vercel or AWS Lambda. For tools that must touch a user's own files or apps, a local server packaged as an MCPB bundle. The book and this bootcamp standardize on Cloudflare.

**In the Agent Factory Stack.** Workers and the stateless `createMcpHandler` are the compute layer of the stack: serverless-first, free to start, scaling on their own, with no servers for you to manage. See [The architectural advantage](../docs/agent-factory-stack.md#the-architectural-advantage-serverless-first) in the stack guide.

## What you will learn

- Explain what an MCP server is, and how a *remote* server (Streamable HTTP) differs from a *local* one (stdio)
- Scaffold a TypeScript MCP server for Cloudflare Workers
- Define your first tools, each with a name, description and typed input schema
- Run the server locally and inspect it with the MCP Inspector
- Deploy it to Cloudflare and get a public `/mcp` URL
- Add the server once as a custom connector on your Claude account (it then works in claude.ai, Claude Desktop and the mobile apps), then in ChatGPT as a custom MCP server, and call the tool from a chat

## What you will build

A server with a `greet` tool and a second `get_time` tool (so you see the model choose between tools), deployed to `*.workers.dev` as a Worker named `learn-mcp-step-01`.

## Key concepts

- **Hosts, clients and servers**: Claude or ChatGPT is the host. It runs an MCP client that connects to our server.
- **Transports**: Remote servers speak Streamable HTTP. Local servers usually use stdio.
- **Tools**: Functions the model can call, each described by a name, a description and a JSON Schema for its inputs.
- **Capabilities on every request**: Since the 2026-07-28 spec there is no handshake when a client connects. Each request carries the protocol version and the client's capabilities in its `_meta`, and a client can ask the server what it supports with `server/discover`. New features, such as MCP Apps, Skills, Tasks and Events, arrive as optional *extensions* that both sides must declare.
- **A stateless server**: We serve `/mcp` with Cloudflare's `createMcpHandler` and MCP SDK v2. Two things have different lifetimes here. The handler is created once, when the Worker starts. For every request, the handler calls your factory function, which builds a fresh MCP server, registers the tools and answers that one request. The MCP spec (2026-07-28) removed protocol sessions and the `Mcp-Session-Id` header altogether, so no session is kept and any copy of the Worker can answer any request, just like an ordinary web service behind a load balancer. Anything that must last between calls goes in a store (KV, D1, Neon or a Durable Object), never in memory. Some of Cloudflare's examples build the handler inside `fetch`; that works too, but we build it once because it holds no request data.

## Outline

1. Project setup: Node, the Cloudflare CLI (`cf`) and the Cloudflare account
2. Scaffolding the Worker and the MCP server
3. Writing the `greet` and `get_time` tools
4. Testing locally with the MCP Inspector
5. Deploying with `cf deploy`
6. Connecting from claude.ai and Claude Desktop
7. Connecting from ChatGPT (custom MCP server)
8. Troubleshooting common connection errors

## Prerequisites

- [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/), passed or tested out
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

> 🛠️ **Claude runs the Cloudflare CLI, not you.** From this step on, Claude runs every `cf` command (`npx cf dev`, `npx cf deploy`) and you approve it. To learn each command, ask about it: [Let Claude Run the Cloudflare CLI](../docs/cloudflare-cli-with-your-agent.md) has the prompts, and its first one is worth pasting at the start of every thread.

**1. Start a new thread for this step in your bootcamp's Claude project, and make sure Claude plans before it writes code (the prompt asks it to). All code for this step goes in `step-01-hello-world/`.**

```text
Use the build-mcp-server skill. I want a minimal remote MCP server in TypeScript, deployed to Cloudflare Workers over Streamable HTTP, with no auth yet. Serve /mcp with Cloudflare's stateless createMcpHandler (from agents/mcp/server) and MCP SDK v2, which is the @modelcontextprotocol/server package at the version agents lists as its peer dependency (never @modelcontextprotocol/sdk, which is v1), following the handler API docs linked in this step, not the deprecated McpAgent class. Create the handler once at module level, and give it a factory that builds a new McpServer and registers the tools on every request. Nothing about a request may be kept in module scope. Ask me any questions you need, then propose a plan and a file layout before writing code.
```

**2. Approve the plan, then let Claude scaffold the project.**

```text
Scaffold the project in step-01-hello-world/ with Cloudflare's CLI, cf 1.0 (npx cf init, choosing npm; if it asks a question you can't answer, stop and ask me): package.json, tsconfig, cloudflare.config.ts, vite.config.ts and the server entry point. Name the Worker learn-mcp-step-01 in cloudflare.config.ts and expose the MCP endpoint at /mcp. Pin TypeScript 7 and use it only to type-check (noEmit), because cf builds the code with Cloudflare's Vite plugin. In tsconfig, use moduleResolution "bundler" and isolatedModules, include .cloudflare/types, and list node in types (install @types/node). Set compatibilityDate in cloudflare.config.ts to today's date in UTC, with no nodejs_compat flag, because Node.js compatibility is on by default for dates from 2026-08-04. Add a typecheck script that runs cf workers types && tsc, and check that .cloudflare/ is git-ignored. Leave the existing README.md in that folder unchanged, because it belongs to the bootcamp. Explain each file in one or two sentences.
```

**3. Add the first tools.**

```text
Add two tools: `greet`, which takes a required `name` string and returns a friendly greeting, and `get_time`, which takes an optional IANA `timezone` and returns the current time. Write clear descriptions and input schemas.
```

**4. Run it locally and inspect it.**

```text
Start the server locally and tell me how to open the MCP Inspector against it. Then list the tools and call each one so we can see the responses.
```

**5. Prove the server keeps no state between requests.**

```text
Add a test with Vitest and Cloudflare's Vitest plugin (@cloudflare/vitest-plugin) that sends 20 concurrent tools/call requests with different names to greet and checks that each response has its own name. Then explain what would break if the McpServer were created once at module level instead of inside the factory.
```

**6. Deploy to Cloudflare.**

```text
Walk me through signing in with npx cf auth login (I'll approve it in the browser myself) and deploying this Worker with cf deploy. After deploying, tell me the exact MCP URL to use in clients.
```

**7. Connect from Claude and ChatGPT. This part happens in their settings, not in Claude Code.**

In Claude you add the server once, under **Customize → Connectors**, and it then works in claude.ai, Claude Desktop and the mobile apps. Every step has a new URL, so you add one connector per step: the Free plan allows only one custom connector, so remove the previous step's first; on a paid plan, turn on only the step you are testing in each chat so the model doesn't call an older server's tools ([Anthropic: custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)).

```text
Give me step-by-step instructions to add this server as a custom connector on my Claude account (once, under Customize → Connectors) and in ChatGPT (as a custom MCP server), and a test prompt for each that should make the model call `greet`. Check the steps against Anthropic's and OpenAI's current docs, because both menus change.
```

**8. Review, then commit in GitHub Desktop.**

```text
Review the code for anything unclear or unnecessary. Then write a short NOTES.md in step-01-hello-world/ explaining how to run, test and deploy this server (don't touch README.md, which belongs to the bootcamp). Don't commit: I'll read the diff and commit it myself in GitHub Desktop.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A developer builds a remote MCP server on Cloudflare Workers with `createMcpHandler`. The handler is created once at module level, as it should be. To save time, they also create one `McpServer` at module level and register the tools there, instead of building a fresh server inside the handler's factory for each request. Under load tests with many concurrent users, some responses contain another user's greeting. What is the cause? *Choose one.*

- **A.** The Worker's free plan limits concurrent requests, so the runtime batches several users' calls into one reply
- **B.** Objects at module level live as long as the isolate, so concurrent requests share the server and its request state
- **C.** Streamable HTTP reuses one connection for all clients and matches replies by request ID, which can collide
- **D.** The tools were registered without an output schema, so the client cannot tell which response belongs to which call

**2.** A team wants its sales assistant to work in claude.ai on the web, in Claude Desktop and in ChatGPT, for every employee of a client company, with nothing installed on their laptops. Which design fits? *Choose one.*

- **A.** A local MCPB bundle pushed to every laptop by IT through device management, so nobody installs it by hand
- **B.** A remote server on the legacy HTTP+SSE transport, so older Claude Desktop builds connect without changes
- **C.** A remote server that ChatGPT reaches by URL, with an MCPB bundle for Claude Desktop and claude.ai users
- **D.** A remote server reached over Streamable HTTP at an HTTPS `/mcp` URL, added once as a connector in each AI app

**3.** A developer has just deployed a new MCP server, and Claude can't use its tools. They don't yet know whether the fault is in the server or in the connector setup. What should they do first? *Choose one.*

- **A.** Call the deployed `/mcp` URL with the MCP Inspector, list the tools and call one, to test the server on its own
- **B.** Remove the connector from Claude and add it again, because a fresh connection usually clears a failed setup
- **C.** Rewrite the tool descriptions so that Claude is more likely to call them when the user asks for something
- **D.** Redeploy the Worker with a newer compatibility date, so the runtime picks up the latest MCP support

**4.** A tutorial shows an MCP client that sends `initialize`, stores an `Mcp-Session-Id` header and reuses it on every call. A developer is building a server to the 2026-07-28 specification. What should the server do about sessions? *Choose one.*

- **A.** Store each session ID in Workers KV, so that any copy of the Worker can look up the client's capabilities
- **B.** Keep a map of session IDs in module scope, and clear entries that have not been used for an hour
- **C.** Keep no session: each request carries its protocol version and client capabilities, and any copy can answer it
- **D.** Pin each session to one Durable Object, so every request from that client reaches the same instance

**5.** A server has two tools, `greet` and `get_time`. When users ask "what time is it in Lahore?", the model often calls `greet`. Both tools work when called directly. Which change most directly fixes the choice? *Choose one.*

- **A.** Rewrite each tool's description to say plainly what it does and when to use it, and name `get_time`'s timezone input
- **B.** Add a server instruction listing example questions for each tool, and leave both tool descriptions unchanged
- **C.** Set `readOnlyHint` on `get_time` only, so that the model prefers it for any question that just reads information
- **D.** Add a `category` field to each tool's output schema, so that the model learns which tool answers time questions

**6.** A learner asks Claude Code to scaffold a Worker. The first deploy fails with an error saying the `compatibilityDate` is in the future. The learner works in Karachi, and it is 2 a.m. local time. What went wrong? *Choose one.*

- **A.** `cf` rejects every date that is less than seven days old, so the date must be set to last week
- **B.** Compatibility dates must match the date in the account's region, which Cloudflare sets when the account is created
- **C.** The date was set from the local calendar, which is ahead of UTC, so set `compatibilityDate` to today's date in UTC
- **D.** The date must be the release date of the installed `cf` version, which the project's lockfile pins

**7.** A developer gives Claude Code a large first task in an unfamiliar repository: "build the MCP server and deploy it". Which way of working best limits the damage a wrong assumption could do? *Choose one.*

- **A.** Run it in auto mode inside a sandboxed container, then review the full diff and the deploy log once it finishes
- **B.** Ask for a plan first, read it against the step's requirements, and approve edits before they are made
- **C.** Let it edit and test freely, but require approval for the final `cf deploy` command only
- **D.** Split it into small prompts run one after another, and accept each result as soon as its tests pass

**8.** A learner opens the Code tab in Claude Desktop to build step 1. They want Claude to edit the files in their local fork and run `cf dev` on their own machine. What should they choose before sending the first message? *Choose one.*

- **A.** A Cloud environment, then pick their fork as the repository the session works on
- **B.** An SSH environment that points at the Cloudflare account which will host the Worker
- **C.** Nothing, because every Code tab session works on whichever folder was opened last
- **D.** The Local environment, then the fork's folder through the project folder control

**9.** A student must prove that their stateless server never mixes users' data. Which test gives the strongest evidence? *Choose one.*

- **A.** Calling `greet` once in Claude and once in ChatGPT, and checking that each reply looks correct
- **B.** Sending 20 concurrent `tools/call` requests with different names, and checking each reply has its own name
- **C.** Running the tests against `cf dev` with one test user, and checking every tool returns the right shape
- **D.** Turning on Workers logs, and confirming that each request in the traces carries a different request ID

**10.** A client asks why its MCP server should run on Cloudflare Workers rather than on one always-on virtual machine. The server will get a few calls a day at first and may grow fast. Which reason best fits this client? *Choose one.*

- **A.** Workers come with OAuth for MCP built in, so the client gets sign-in without writing any auth code
- **B.** Workers keep each user's recent data in memory between calls, so the database gets fewer reads as it grows
- **C.** Workers start fast, scale with demand and cost almost nothing when idle, with no machine for the client to run
- **D.** Workers give each request a reserved CPU core and memory, so response times stay flat however many calls arrive

**11.** A teammate says, "Claude is the MCP server, and our Worker is the client that calls it." Which description of the roles is right? *Choose one.*

- **A.** The Worker is the host, because it holds the tools and decides which of them the model may call
- **B.** Claude is the server, because it receives the user's message and serves the model's answer back
- **C.** Claude Desktop is the client and claude.ai is the host, so each Claude surface plays a different role
- **D.** Claude is the host running an MCP client, and the Worker is the server that offers the tools

**12.** A learner added their server as a custom connector in claude.ai on their laptop. They also want to call the tool from the Claude app on their phone. What do they need to do? *Choose one.*

- **A.** Add the same `/mcp` URL again inside the mobile app, as each Claude app keeps its own separate list of connectors
- **B.** Deploy a second copy of the Worker for phones, as a mobile app can't reach the `workers.dev` URL the browser uses
- **C.** Nothing: a custom connector added once to the Claude account also works in Desktop or the mobile apps
- **D.** Package the server as an MCPB bundle and install it on the phone, as the mobile apps can only run local servers

**13.** A client wants a tool that reads files in a folder on each employee's laptop. Their sales assistant already runs as a remote server on Cloudflare Workers. What fits the laptop-files job? *Choose one.*

- **A.** A local server over stdio, perhaps packaged as an MCPB bundle, running on each laptop
- **B.** A new tool on the Worker that takes a file path, so the model can pass in the path the employee types
- **C.** A Durable Object for each employee that mirrors the folder, giving strongly consistent state per person
- **D.** The same Worker over Streamable HTTP with a longer timeout, so it has time to read the larger files

**14.** The server runs locally with `npm run dev`, and the learner wants to see the tool list and call `greet` before deploying. What should they do? *Choose one.*

- **A.** Point the MCP Inspector at the local `/mcp` URL that `cf dev` prints, then call `greet` there
- **B.** Deploy first and add the server in Claude, as the Inspector can only connect to servers on a public HTTPS URL
- **C.** Open the local `/mcp` URL in a browser tab, as a plain GET request to it returns the tools the server registered
- **D.** Ask Claude Code whether the tools look right, as it can read the code and predict how a client would call them

**15.** Under the 2026-07-28 specification, a client wants to know whether a server supports MCP Apps before it shows a widget. How does it find out? *Choose one.*

- **A.** It sends `initialize` once when it connects, then keeps the server's capability list for the rest of the session
- **B.** It reads the `Mcp-Session-Id` header from the first response, which lists the features the server has turned on
- **C.** It calls each tool once with a test argument, then treats any tool that returns a widget as an MCP Apps tool
- **D.** It can ask the server with `server/discover`, and every request it sends carries the client's own capabilities in `_meta`

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. B.** One isolate serves many requests, so anything at module level is shared between them. The factory must build a fresh server per request. (A) and (C) invent transport behaviour that doesn't exist, and (D) confuses output validation with request routing. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**2. D.** claude.ai, Claude Desktop connectors and ChatGPT reach remote servers by an HTTPS URL, so one deployment serves every user. (A) still installs a local server on every laptop, only automatically, (B) uses the deprecated HTTP+SSE transport, and (C) splits the build and leaves claude.ai on the web, which can't run a bundle, unserved. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**3. A.** The Inspector tests the server without any AI app, which tells you which half is broken. (B) and (D) are guesses that change things before you know the cause, and (C) assumes a tool-choice problem that hasn't been shown. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [Field guide F2, The MCP Inspector](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f2-the-mcp-inspector)

**4. C.** The 2026-07-28 spec removed protocol sessions and the `initialize` handshake; each request is self-describing. (A) and (D) rebuild a mechanism the spec dropped, and (B) also keeps state in memory, which breaks on a stateless platform. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**5. A.** The model picks tools from their names, descriptions and input schemas, so the fix belongs there. (B) adds guidance elsewhere while the vague descriptions still mislead, (C) uses an annotation that describes side effects rather than purpose, and (D) changes the output, which the model sees only after it has chosen. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**6. C.** Cloudflare reads the date in UTC, and a local date ahead of UTC is rejected. (A), (B) and (D) describe rules that don't exist. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**7. B.** A plan shows a wrong assumption before any code exists, and approvals match the agent's freedom to the blast radius. (A) contains the agent but finds the mistake only after it is built and deployed, (C) guards only the deploy, after the wrong assumption is built in, and (D) trusts tests the agent wrote from the same assumption, without ever seeing a plan. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**8. D.** A Local session runs on the learner's machine with direct access to the folder they pick. (A) runs in Anthropic's cloud on a copy from GitHub, not the local folder, (B) is for a remote machine you can log in to, not a hosting account, and (C) is false: the environment and folder are chosen for each session. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.2 The workspace: folder, session and where it runs](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/the-workspace/)

**9. B.** Concurrency is where shared state shows up, so a test that runs many calls at once and checks each one is real evidence. (A) is one call at a time, (C) uses a single user so shared state can't show up, and (D) proves the requests are separate, not that their data stays separate. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [13.11 Tests first: the TDG loop](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/)

**10. C.** Serverless Workers suit traffic that starts small and may grow, with nothing to manage. (A) overstates it: sign-in is code the server adds (Better Auth in step 4), and it doesn't answer this client's traffic question, (B) is wrong, because Workers keep nothing between calls, and (D) is false, because requests share machines under per-request CPU limits rather than reserved cores. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/)

**11. D.** The AI app is the host, its MCP client opens the connection, and your Worker is the server that answers with tools. (A) gives the Worker the host's job, but the Worker only answers requests and the model chooses which tools to call; (B) mixes up serving a chat with serving MCP: Claude asks your server for tools, it doesn't offer tools to it; and (C) splits one role across two products, when each Claude app is a host that runs its own MCP client. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**12. C.** A custom connector belongs to the Claude account, not to one app, so it follows the learner to Desktop and mobile. (A) repeats work the account already did, since connectors are stored with the account; (B) invents a network limit: the phone reaches the same public HTTPS URL as the browser; and (D) confuses remote and local servers; MCPB bundles are for desktop apps, and this server is remote. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**13. A.** Only a process running on the laptop can read the laptop's files, which is the job local servers over stdio are for. (B) runs in Cloudflare's network, where a path on someone's laptop means nothing; (C) also runs in Cloudflare, and copying a laptop folder into it would need a local program anyway; and (D) treats a reach problem as a time problem; the remote server still can't see the laptop's disk. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**14. A.** The Inspector speaks MCP to any URL it can reach, including a local one, so it is the quickest check before a deploy. (B) skips the local check and publishes untested code, and the Inspector works with local URLs too, (C) expects a web page from an MCP endpoint, which answers MCP requests, not a browser's GET, and (D) replaces a real call with a prediction, which proves nothing about what the server returns. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [Field guide F2, The MCP Inspector](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f2-the-mcp-inspector)

**15. D.** The 2026-07-28 spec has no handshake: capabilities travel on each request, and `server/discover` answers what the server supports, including extensions such as MCP Apps. (A) uses the handshake the 2026-07-28 spec removed, along with protocol sessions, (B) relies on the session header the same spec removed, and it never listed features, and (C) runs tools for real just to learn about them, which can change data and still guesses. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [Field guide F8, The protocol in detail](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f8-the-protocol-in-detail)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-01-hello-world/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing the model calling `greet` in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-01-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [MCP: Getting started](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro)
- [Cloudflare: Model Context Protocol](https://developers.cloudflare.com/agents/model-context-protocol/)

---

← [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/) · [Roadmap](../README.md#roadmap) · [Step 02: Designing Good Tools](../step-02-tool-design/) →
