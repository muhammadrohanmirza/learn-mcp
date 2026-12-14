# Step 04: Adding Authorization with Better Auth and D1

Protect the server so that only signed-in users can use it, and so that every tool call knows *who* is calling. We use OAuth with Better Auth, and store users and sessions in Cloudflare D1. We chose Better Auth partly because it supports single sign-on (SSO) through its open-source `@better-auth/sso` plugin, so a client's staff can later sign in with the company account they already have. Every user also belongs to a company (a *tenant*) with a role, because the servers you build for clients serve whole teams, and from here on every step keeps each company's data apart.

> 🏬 **Stockroom's ask:** Stockroom sells to companies, not individuals. Each customer company's staff must sign in and see only their own notes, admins need more rights than members, and Stockroom's bigger prospects already ask whether their staff can sign in with their company accounts (SSO).

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [18.1 Who is calling?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-calling/). Why a shared key is not enough.
- [18.2 How does signing in become a token?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/sign-in-in-one-picture/). The parties in OAuth and the flow that starts with the first 401.
- [18.3 Where does the app send you to sign in?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/finding-the-door/). How clients discover where to sign in (protected-resource discovery).
- [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/). Scopes per tool, 403 responses and step-up.
- [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/). A product serves many companies, and each company's people and data stay apart.
- [Field guide F3, Better Auth from zero](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f3-better-auth-from-zero). Read F2 for D1 as well. Its "Going further: sign in with your company (SSO)" section explains how SSO and the connector's sign-in work together.
- *Optional:* [20.13 How does a company decide which employees connect?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/employees-through-their-company/). Enterprise-Managed Authorization: the company's identity provider decides which employees may use a connector, so nobody clicks a consent screen.

**Official docs.** Keep these open while you build:

- [MCP: Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). The OAuth rules every remote MCP server follows.
- [MCP: Authorization server discovery](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery). The metadata clients look for after a 401.
- [MCP: Client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration). How Claude and ChatGPT register with your auth server. Client ID Metadata Documents are now the preferred way; Dynamic Client Registration is deprecated in this spec version but still allowed for older clients.
- [MCP: Authorization extensions](https://modelcontextprotocol.io/extensions/auth/overview). What the official extensions add on top of the core spec: client credentials for machines, and Enterprise-Managed Authorization for companies.
- [MCP: Enterprise-Managed Authorization](https://modelcontextprotocol.io/extensions/auth/enterprise-managed-authorization). How a company's identity provider (such as Okta) authorizes your server once for all its staff.
- [Better Auth: MCP plugin](https://better-auth.com/docs/plugins/mcp). Better Auth's support for MCP servers, now in its own packages: `@better-auth/mcp` (the `mcp()` plugin, which is itself the OAuth server), `@better-auth/cimd` (Client ID Metadata Documents) and the `jwt()` plugin from `better-auth/plugins`. Older guides import an MCP plugin from `better-auth/plugins`, which no longer exists.
- [Better Auth: OAuth provider plugin](https://better-auth.com/docs/plugins/oauth-provider). Background only: `mcp()` is built on this plugin, so read it to understand the options, but don't add `oauthProvider()` as a second plugin.
- [Better Auth: SSO plugin](https://better-auth.com/docs/plugins/sso). Signing people in with their company's identity provider over OIDC or SAML.
- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization). Companies, members and roles, so every user belongs to a tenant.
- [Cloudflare CLI: Wrangler to cf reference](https://developers.cloudflare.com/cf/wrangler/reference/). The `cf d1` and `cf workers secrets` commands for the auth database, its migrations and the secrets.
- [Cloudflare Workers: secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Storing auth secrets outside your code.

## Why this step matters

Real servers act on behalf of real users. Claude and ChatGPT both support OAuth when connecting to a remote MCP server. Getting auth right early means every later step (business data, UI, tasks) can safely be per-user.

## Why this technology in an MCP server: OAuth with Better Auth and Cloudflare D1

- **What it is.** OAuth is the sign-in standard that MCP's authorization spec is built on. Better Auth is a TypeScript library that can act as the OAuth server for your MCP server. D1 is Cloudflare's SQLite database, where Better Auth keeps users, sessions and registered clients. Its open-source `@better-auth/sso` plugin adds single sign-on with a company's own identity provider (such as Okta or Microsoft Entra ID) over OIDC or SAML.
- **Why an MCP server uses it.** When a user adds your server as a connector, Claude and ChatGPT run the OAuth sign-in for them and then send a token with every request. That token tells your tools **who** is calling, which is what lets the server keep each user's data apart and decide what each user may do.
- **What it solves.** A shared API key can't tell one person from another, can't be limited per user, and is hard to revoke (book lesson 18.1). OAuth gives each user their own revocable access, which clients and their security teams expect.
- **Why SSO matters for client work.** Enterprise clients usually require their staff to sign in with the company account their IT team manages, so access starts and ends with employment. Better Auth gives you that with an open-source plugin, inside your own Worker and database, instead of a paid identity service. SSO proves who the person is; your server still decides what they may do.
- **Alternatives.** Hosted identity providers such as Auth0, Clerk, WorkOS or Stytch, or Cloudflare's own OAuth provider library for Workers. We use Better Auth because it supports SSO through an open-source plugin, runs inside your Worker, stores its data in your own database and is what the book teaches.

**In the Agent Factory Stack.** Better Auth is the stack's identity foundation, and the guide explains why it is the one authorization server, rather than running Cloudflare's OAuth provider beside it. See [Two decisions this stack makes for you](../docs/agent-factory-stack.md#two-decisions-this-stack-makes-for-you) in the stack guide.

## What you will learn

- Understand how MCP authorization works: the server as an OAuth resource server, discovery metadata, and tokens on every request
- Set up Better Auth on Cloudflare Workers, with Cloudflare D1 as its database
- Run the OAuth flow when a user adds the connector in Claude or ChatGPT
- Read the authenticated user inside a tool handler
- Apply per-user authorization rules to tools
- Put every user in a company (a tenant) with a role, using Better Auth's organization plugin, so later steps can keep each company's data apart
- Know what the MCP authorization extensions add on top of the core spec, including Enterprise-Managed Authorization, where an admin authorizes the server once for the whole company
- Optionally, let a client company sign in with its own identity provider through Better Auth's SSO plugin

## What you will build

The notes server from steps 2 and 3, now behind sign-in. Every user belongs to a company with a role (`member` or `admin`), and a first sign-in creates a personal company. Notes stay in Workers KV, with every key prefixed by the company and the owner's user ID (`org:<orgId>:user:<userId>:note:<noteId>`), so each user sees only their own notes. A new admin-only `list_company_members` tool shows a role check at work.

## Key concepts

- **OAuth 2.1 for MCP**: How hosts discover your auth server and obtain tokens.
- **Better Auth**: A TypeScript auth framework that provides the sign-in, session and OAuth provider pieces.
- **Cloudflare D1**: SQLite at the edge, used here only for auth data (users, sessions, clients).
- **Identity in tool calls**: Turning a validated token into a user ID, company ID and role your tools can trust.
- **Tenant**: A customer company. One server serves many tenants, and no tenant ever sees another's people or data.
- **Role**: What a member may do inside their company, such as `member` or `admin`, checked by the server on every call.
- **Single sign-on (SSO)**: Signing in with the account a person's company already manages, over OIDC or SAML. It proves who they are, and your server still decides what they may do.
- **Enterprise-Managed Authorization**: An official, stable MCP extension, built with Okta and others, for a world where agents run without someone clicking a consent button. The company's identity provider gives the AI app a pass (an ID-JAG) that your auth server trades for an ordinary token, so an admin decides once which employees may use the server. MCP's maintainers are also drafting authorization extensions that tie a token to the client that requested it and let cloud agents sign in with their own identity, the first steps toward agent identity ([MCP blog](https://blog.modelcontextprotocol.io/posts/mcp-turns-two/)); none of this changes what you build here.
- **Client registration**: How an AI app identifies itself to your auth server. The 2026-07-28 spec prefers Client ID Metadata Documents (the client's ID is a URL to its own description) over Dynamic Client Registration.

## Outline

1. How Claude and ChatGPT authenticate to remote MCP servers
2. Creating the D1 database and binding it to the Worker
3. Configuring Better Auth
4. Exposing the OAuth metadata MCP clients expect
5. Protecting the `/mcp` endpoint
6. Companies, roles and the user's identity in tools
7. Connecting and signing in from Claude and ChatGPT
8. Security checklist

## Prerequisites

- [Step 3](../step-03-resources-and-prompts/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 3 code into `step-04-auth/`.**

```text
Copy my step-03 code into step-04-auth/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-04 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and plan the auth.**

```text
Read the build-mcp-server skill's auth reference. Then plan how to add OAuth to this server using Better Auth, with Cloudflare D1 as Better Auth's database, so that Claude and ChatGPT can sign users in when they add the connector. Show me the plan and any choices I need to make.
```

**3. Create the D1 database.**

```text
Tell me the cf commands to create a D1 database for auth (cf d1 create), then add the binding to cloudflare.config.ts. Apply migrations with --local first, because cf d1 migrations apply writes to the remote database by default. Don't generate Better Auth's schema yet: it depends on the plugins we choose in the next prompt.
```

**4. Configure Better Auth.**

```text
Set up Better Auth in the Worker with the D1 database, and enable what an MCP server needs to act as an OAuth-protected resource, including the discovery metadata clients look for. Add the organization plugin so every user belongs to a company with a role (member or admin), and create a personal company on a user's first sign-in. Explain each config option you set. Use Better Auth's MCP packages: mcp() from @better-auth/mcp (it is the OAuth server, so don't add oauthProvider() as well), cimd() from @better-auth/cimd for Client ID Metadata Documents, and the jwt() plugin. Keep Dynamic Client Registration only as the fallback the spec still allows, and tell me which one Claude and ChatGPT use when they connect. Once the plugins are set, generate the schema migrations for D1 with Better Auth's CLI, which is now the auth package (npx auth generate; the old @better-auth/cli package is deprecated), and apply them.
```

> **If the Worker stops at startup with `ZodLazy is not a constructor`:** the bundle has ended up with two copies of Zod (one imported as `zod`, one as `zod/v4`). Ask Claude to alias `zod/v4` to `zod` in `vite.config.ts` (`resolve.alias`), and to explain why two copies of Zod broke the Worker.

**5. Protect the MCP endpoint.**

```text
Require a valid token on /mcp, return the correct unauthorized response with discovery info when it's missing, and make the signed-in user's ID, the company they chose when they connected (read from the verified token, never from a tool argument) and their current role (looked up in the membership table on every request) available inside tool handlers.
```

**6. Make the notes per-user.**

```text
Change the notes tools so each user only sees and changes their own notes, by prefixing every Workers KV key with the company and user ID (org:<orgId>:user:<userId>:note:<noteId>) and listing only that prefix. Add an admin-only list_company_members tool that returns a clear 403-style error for members. Add quick tests that one user can't read another user's note and that a member can't call the admin tool.
```

**7. Deploy and sign in from each client.**

```text
List the cf workers secrets update commands for the needed secrets, which I run in my own terminal and paste each value into, then deploy with cf deploy once I say they're set, and give me a checklist for connecting and signing in from claude.ai, Claude Desktop and ChatGPT.
```

> 💡 **Tip: test ChatGPT's sign-in on the deployed server.** ChatGPT identifies itself with a Client ID Metadata Document at `https://chatgpt.com/oauth/client.json`, which your auth server fetches. From `npm run dev` that fetch can get a bot-check page (HTTP 403) instead of the document, while the deployed Worker gets it fine. So you can try Claude locally, but test ChatGPT against your deployed `/mcp` URL.

**8. Run a security review.**

```text
Review the auth setup for security issues: token validation, redirect URIs, secret handling and CORS. If we wrote our own fetcher for Client ID Metadata Documents, check that it refuses redirects (301, 302, 303, 307 and 308) but lets 304 Not Modified through, because Better Auth's CIMD plugin revalidates a cached document with If-None-Match, and add a test for each case. List anything to fix and fix it.
```

**9. Optional: add single sign-on for a client company.** You'll need a test identity provider, such as a free Okta developer account or Microsoft Entra ID.

```text
Read Better Auth's SSO plugin docs and the "sign in with your company (SSO)" section of the book's field guide F3. Add the @better-auth/sso plugin so a company can register its own OIDC (or SAML) identity provider and its staff sign in with their company accounts when they connect the server from Claude or ChatGPT. Keep our own rules for what each signed-in user may do, and explain how SSO and the connector's OAuth sign-in fit together. Then read the Enterprise-Managed Authorization docs linked in this step and write in NOTES.md how it differs from SSO, and what our auth server would need to accept an ID-JAG: check it against the identity provider's published keys, issuer, audience and expiry, map its subject (and email, for existing accounts) to a user and company, then issue our own token. Check whether Better Auth supports it yet, and build it only if it does.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A Claude client calls an MCP server for the first time without a token. Which server response starts the sign-in flow correctly? *Choose one.*

- **A.** A 200 response with an error message in the tool result asking the user to paste an access key
- **B.** A 401 response whose `WWW-Authenticate` header points to the server's protected-resource metadata
- **C.** A 403 response with a link to the login page in the body, which the client opens in a new tab
- **D.** A redirect to the authorization server's login page, which the client follows to sign the user in

**2.** A server receives a valid, unexpired token whose audience is a different MCP server run by the same company. What should it do? *Choose one.*

- **A.** Accept it, because the same authorization server signed it and the user is real
- **B.** Accept it only for read-only tools, because reading data can't cause harm
- **C.** Refuse it, because a token must have been issued for this server's own resource
- **D.** Forward it to the other server and return that server's answer to the client

**3.** Inside a tool handler, a developer needs the company ID to scope a query. The model already passes `orgId` as a tool argument, and it is usually right. Where should the company come from? *Choose one.*

- **A.** From the tool argument, after the server checks that it looks like a valid organization ID
- **B.** From the tool argument if present, otherwise from the user's most recent company in D1
- **C.** From a header the client sets on each request, because the client knows which company is selected
- **D.** From the verified token, resolved by the server, never from anything the model sends

**4.** An admin-only tool `list_company_members` is hidden from members' tool lists. A member's script calls it directly by name and gets the member list. What was missing? *Choose one.*

- **A.** A role check in the handler on every call, because hiding a tool from a list doesn't stop a call
- **B.** Requiring an admin-scoped OAuth token to list tools, so that members never learn the tool's name exists
- **C.** Validating the tool's input with a strict Zod schema, so that unexpected calls are rejected early
- **D.** Checking the user's role once at sign-in and storing it in the token for the client to enforce

**5.** In the Code tab, a learner adding Better Auth wants to see every file change as a diff and accept or reject it before it lands, and to be asked before any command runs. Which permission mode fits? *Choose one.*

- **A.** Accept edits, which shows each diff first and waits for the learner to approve it
- **B.** Manual, which asks before editing files or running commands and shows each diff
- **C.** Auto, which asks the learner about each action after a classifier has checked it
- **D.** Plan, which applies the edits one at a time as soon as the learner approves each

**6.** Notes are stored in KV under `note:<noteId>`. After sign-in is added, a user guesses another user's note ID and reads it. What is the best fix? *Choose one.*

- **A.** Generate longer, random note IDs so they become practically impossible for another user to guess
- **B.** Encrypt each note with a key derived from the note ID, so only the author can read it
- **C.** Prefix keys with the company and owner, such as `org:<orgId>:user:<userId>:note:<id>`, from the token
- **D.** Log every read of a note, so that the owner can see who looked at it and report misuse

**7.** An AI app connects to a remote MCP server for the first time. Under the 2026-07-28 specification, which way of identifying the client to the authorization server is preferred? *Choose one.*

- **A.** A client ID that is a URL to a document describing the client (a Client ID Metadata Document)
- **B.** Dynamic Client Registration on every connection, creating a new client record each time
- **C.** A shared client secret pasted into the app by each user from the server's settings page
- **D.** A client ID taken from the app's TLS certificate, checked by the authorization server on each connection

**8.** While debugging sign-in, Claude Code asks to read `.dev.vars`, which holds `BETTER_AUTH_SECRET`. The developer wants it to keep debugging but never read that file in any session. What should they set? *Choose one.*

- **A.** A note in `CLAUDE.md` saying the agent must never open `.dev.vars` while it debugs
- **B.** Add `.dev.vars` to `.gitignore`, so the agent's tools skip the file
- **C.** A sandbox for Bash commands, so that no shell command can open the file
- **D.** A deny rule for reading `.dev.vars` in the project's Claude Code settings file

**9.** A team debates storing users and sessions in D1 and the business data in the same D1 database. What is the reason the bootcamp keeps D1 for auth data only? *Choose one.*

- **A.** D1 has no foreign keys or transactions, so orders and their line items can't be kept consistent there
- **B.** Better Auth refuses to start if it finds any tables it didn't create itself in the same database
- **C.** Sign-in data and business records have different owners and needs, so they live in separate stores
- **D.** D1 replicas are read-only, so Better Auth can write sessions but tools could never write any orders

**10.** An enterprise client wants an IT admin to decide once which employees may use the connector, without every employee clicking a consent screen. Which MCP feature is built for this? *Choose one.*

- **A.** Enterprise-Managed Authorization, where the company's identity provider grants access for its employees
- **B.** OAuth with a long-lived refresh token issued once per employee, so each one only ever consents a single time
- **C.** Dynamic Client Registration, which registers the company's IT department as the only client
- **D.** An allowlist of employee emails in the server's KV config, checked by the server after each user consents

**11.** Where should `BETTER_AUTH_SECRET` live for the deployed Worker and for local development? *Choose one.*

- **A.** In a text binding in `cloudflare.config.ts`, as that file is deployed with the Worker and stays private to the project
- **B.** A Worker secret when deployed, and a git-ignored `.dev.vars` locally, with placeholders committed
- **C.** In a table in the D1 auth database, so the secret sits with the sessions and users it is used to sign
- **D.** In the code as a constant with a comment, so every copy of the Worker is sure to use the same value

**12.** A learner wants to see which AI apps have connected to their server and which sessions are active. Where should they look? *Choose one.*

- **A.** In the Worker's memory, by adding a tool that prints the list of clients the current copy has seen
- **B.** In the tokens the clients send, by decoding one and reading the list of sessions it carries
- **C.** In the Neon business database, as every sign-in writes a row to the `orders` table for that user
- **D.** In the D1 auth database's users, sessions and OAuth tables, queried through `cf`

**13.** A client company wants its staff to sign in with their Microsoft Entra accounts through Better Auth's SSO plugin. What does single sign-on give the server, and what does it leave to the server? *Choose one.*

- **A.** It replaces the server's role checks, as the identity provider's groups now decide which tools each person may call
- **B.** It removes the need for OAuth tokens to the MCP server, as the identity provider's session is accepted directly
- **C.** It proves who they are through the company's identity provider, while the server still sets their company and role
- **D.** It lets the server accept anyone whose email ends in the company's domain, without linking them to an organization

**14.** Every user must belong to a company with a role such as `member` or `admin`. Which part of the stack provides this? *Choose one.*

- **A.** Better Auth's SSO plugin, which links each person to the company that runs their identity provider
- **B.** Better Auth's organization plugin: companies, their members, roles and invitations
- **C.** A `company` field the user types at sign-up, which the tools then read from the user's profile
- **D.** A separate Workers KV namespace per company that holds the list of its users and their roles

**15.** After the OAuth flow, a server stores "this user is signed in" in a module-level variable and skips the token check on later calls. What goes wrong? *Choose one.*

- **A.** Module memory is shared by every request that copy serves, so a later caller with no token skips the check
- **B.** Nothing goes wrong, as every copy of the Worker shares the same module memory for as long as it is deployed
- **C.** Only speed suffers, as copies without the variable must run the OAuth flow again before they can answer
- **D.** The variable expires after one minute, as Workers clear module memory on a fixed schedule between requests

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. B.** MCP servers act as OAuth resource servers: the 401 tells the client where to discover the authorization server. (A) asks for a shared key, (C) uses the code for "not allowed", and (D) treats the API like a web page. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [18.3 Where does the app send you to sign in?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/finding-the-door/)

**2. C.** The audience check stops a token meant for one service being replayed at another. (A) and (B) trust a token issued for someone else, and (D) passes a user's token on, which the bootcamp forbids. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/)

**3. D.** The model's arguments are untrusted input, so identity comes only from the verified token. (A) and (B) let the model choose another company, and (C) trusts a value the caller controls. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/)

**4. A.** Authorization happens on the server, on every call. (B) hides the name better but still lets anyone who knows it call the tool, (C) checks the input's shape, not who is calling, and (D) leaves enforcement to the client and freezes the role at sign-in. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/)

**5. B.** Manual (formerly "Ask permissions") asks before every edit and command, with a diff to accept or reject. (A) applies file edits without asking, (C) lets a classifier allow safe actions without asking, and (D) proposes a plan without editing source files. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**6. C.** Building the key from the verified identity makes another user's note unreachable. (A) relies on secrecy, (B) uses a key anyone with the ID can derive, and (D) only records the leak. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/)

**7. A.** The spec now prefers Client ID Metadata Documents over Dynamic Client Registration. (B) is the older approach, (C) spreads a secret to every user, and (D) describes certificate-based client authentication, which MCP clients don't use to identify themselves. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/)

**8. D.** A deny rule is enforced by the tool whatever a prompt says. (A) is guidance the agent may not follow, (B) controls what git tracks, not what the agent reads, and (C) limits shell commands while the agent's file-reading tool can still open it. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**9. C.** Keeping sign-in data apart from business data limits what one mistake or migration can touch, and business data moves to Neon with row-level security. (A) is false because D1 supports foreign keys and transactions, (B) is false, and (D) is false because writes go to the primary database, not a replica. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [19.1 Why move the data out of the code?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/why-a-database-now/)

**10. A.** Enterprise-Managed Authorization lets the company's identity provider decide which employees connect. (B) still shows every employee a consent screen, (C) is about registering apps, not users, and (D) keeps the decision on the server and still makes each employee consent. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [20.13 How does a company decide which employees connect?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/employees-through-their-company/)

**11. B.** Secrets go in Worker secrets and `.dev.vars`, never in committed files; `.dev.vars.example` shows the names with placeholders. (A) puts a secret in a committed config file that every fork can read, (C) stores the key next to the data it protects, so one leak exposes both, and (D) commits the secret to Git, where it stays in the history. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [Field guide F3, Better Auth from zero](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f3-better-auth-from-zero)

**12. D.** Better Auth keeps users, sessions and registered clients in D1, so the sign-in server's records are the place to read. (A) shows only one copy's memory, which other copies don't share; (B) expects a token to hold a list of sessions; it describes one caller; and (C) mixes sign-in data with business data, which this bootcamp keeps apart. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [18.8 How do you read the sign-in server's records?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/tables-rows-and-relationships/)

**13. C.** SSO answers "who is this?"; what they may do, and in which company, is still decided and checked by your server. (A) hands authorization to another system the server doesn't control, (B) skips the token your server checks on every request, and (D) trusts an email domain instead of a linked organization, which lets the wrong people in. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.2 How does signing in become a token?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/sign-in-in-one-picture/)

**14. B.** The organization plugin models companies, membership and roles, which later steps use as the tenant. (A) handles how people sign in, not which company they belong to, (C) lets anyone claim any company, and (D) keeps membership in an eventually consistent store with no link to sign-in. *Domain 8, Tools and MCP (8.2 MCP Server Development and Integration). Read:* [Field guide F3, Better Auth from zero](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f3-better-auth-from-zero)

**15. A.** Identity must come from the verified token on each request, because a copy's module memory is shared by every request it serves and is never tied to one caller. (B) is false: each copy has its own memory; (C) misses the security hole; a variable says nothing about who sent this request; and (D) invents a timer, and an expiry wouldn't make shared memory safe anyway. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-04-auth/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Project defence recorded (up to five minutes: it works, one tool end to end, one tenant-isolation decision, one change you made; see [SUBMITTING.md](../SUBMITTING.md#10-defend-your-project)) and its link added to this step's NOTES.md
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing signing in and using your own notes in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-04-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [MCP: Authorization extensions](https://modelcontextprotocol.io/extensions/auth/overview)
- [MCP: Enterprise-Managed Authorization](https://modelcontextprotocol.io/extensions/auth/enterprise-managed-authorization)
- [Better Auth](https://better-auth.com/docs)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)

---

← [Step 03: Resources and Prompts: The Other Two MCP Primitives](../step-03-resources-and-prompts/) · [Roadmap](../README.md#roadmap) · [Step 05: Relational Databases and Normal Forms with Neon](../step-05-relational-databases/) →
