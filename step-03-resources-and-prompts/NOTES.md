# Step 03: Resources and Prompts: The Other Two MCP Primitives — Notes

**Live MCP Server URL:**
`https://learn-mcp-step-03.rohan-stockroom-mcp.workers.dev/mcp`

---

## 1. Overview & Architecture

In Step 03, we extended Stockroom's sales assistant from a tools-only server into a complete MCP implementation offering all **three official MCP primitives**:
- **Hosting & Runtime:** Cloudflare Workers running TypeScript (strict mode, ES modules).
- **Transport:** Streamable HTTP at `/mcp` conforming to the MCP 2026-07-28 specification.
- **Storage & Shared State:** Cloudflare Workers KV (`env.NOTES`, namespace ID: `368df692733f4090829822a8d10609ae`). Notes persist globally across edge nodes.
- **Stateless Architecture:** Uses `createMcpHandler` from `agents/mcp/server` with `@modelcontextprotocol/sdk`. Request context is passed via `AsyncLocalStorage<Env>`, guaranteeing that no state or session data is retained in Worker memory.
- **Authentication Status:** Like Step 02, this server currently operates **without authentication** (scheduled for Step 04 with Better Auth + D1). The public `/mcp` endpoint is openly accessible to any connecting client.

---

## 2. Tools vs. Resources vs. Prompts

MCP defines three server-side primitives. Each serves a fundamentally different purpose and is controlled by a different actor:

| Primitive | Controlled By | What It Is | Stockroom Example |
| :--- | :--- | :--- | :--- |
| **Tool** | **The Model (AI)** | An executable function with parameters and possible side effects. The LLM decides *when* and *how* to call it based on the user's prompt. | `create_note(title, content)`: The model autonomously saves a sales note when the user mentions a client call. |
| **Resource** | **Host App / User** | Read-only reference data at a fixed URI. It is *read* rather than called, providing static context without model decision-making. | `note://{id}`: A rep clicks to attach an account note to the conversation so Claude sees it immediately. |
| **Prompt** | **The User** | A reusable, parameterized message template surfaced as a menu item or slash command to kick off a standard task. | `/summarize_notes tag="Karachi Foods"`: A rep triggers a canned prompt to generate a weekly executive summary. |

---

## 3. Resources Implementation (`note://{id}`)

### A. Resource Template & URI Scheme
Stockroom account notes are published using the RFC 6570 URI template:
```text
note://{id}
```
- **Discovery (`resources/templates/list`):** Informs clients that dynamic notes can be addressed via `note://{id}`.
- **Browsing (`resources/list`):** Queries Cloudflare Workers KV and returns all saved notes as browsable resources with `uri`, `name` (title), `description`, and `mimeType: "text/plain"`.
- **Reading (`resources/read`):** Fetches the note from KV by ID and returns its structured title, timestamps, and body. If a non-existent URI is requested, it throws a proper MCP error (`ErrorCode.InvalidParams: -32602`).

### B. How to Attach a Note as a Resource
In supporting MCP hosts (such as Claude Desktop or the MCP Inspector):
1. Open the context attachment menu or click the paperclip icon.
2. Select **Add MCP Resource** $\rightarrow$ choose **Stockroom MCP**.
3. Browse the list of available notes or enter a URI such as `note://b1d0c406-801a-4f98-8766-186b79a47c11`.
4. The host reads the note content and attaches it directly into the context window before the prompt is sent.

---

## 4. Prompts Implementation (`summarize_notes`)

### A. Template Design & Arguments
- **Prompt Name:** `summarize_notes`
- **Arguments:** `tag` (optional string): A customer name, tag, or topic keyword (e.g. `"Karachi Foods"` or `"urgent"`). **Important:** This argument guides the model's attention only — it instructs the model to focus on notes referencing that tag. It does **not** perform any database-level or KV-level filtering; all notes are still fetched and the model decides which are relevant.
- **Prompt Logic:** When invoked, the prompt constructs structured user instructions for the model:
  - If a `tag` is provided, it instructs the model to focus specifically on notes associated with or referencing that tag.
  - If omitted, it instructs the model to review all available account notes.
  - The model is guided to organize the summary into four commercial sections:
    1. *Key Customer Commitments* (promises made to the buyer).
    2. *Customer Requests & Open Needs* (quotes, price lists, sample delivery).
    3. *Action Items & Next Steps* (assigned rep and deadlines).
    4. *Commercial Risks & Deal Blockers* (pricing pushback, competitors, delays).

### B. Why MCP Prompts Are Less Common Today (and Prompts vs. Skills)
- **Why Prompts Are Rare:** MCP Prompts require manual discovery (users must type slash commands) and are static templates that run once at thread initiation. Most chat interfaces prioritize tool-driven conversation over prompt menus.
- **Prompts vs. Skills:**
  - **MCP Prompts** are one of the three official MCP primitives (Tools, Resources, Prompts). They are user-selected, parameterized message templates surfaced by the host application as a menu item or slash command. The *user* must find and launch them manually.
  - **Skills** (covered in Step 10 of this bootcamp) are a separate concept: reusable procedures the model can autonomously discover and execute when needed, without the user manually invoking them. Skills are **not** an MCP `skill://` resource type defined in the MCP specification — that is a bootcamp-specific convention explored in Step 10. The official MCP spec defines only three primitives: Tools, Resources, and Prompts.

---

## 5. List-Changed Notifications & Stateless HTTP Limitations

### A. Notification Trigger
Whenever a note is created (`create_note`) or deleted (`delete_note`), the server calls:
```typescript
server.sendResourceListChanged();
```
This sends a `notifications/resources/list_changed` JSON-RPC message signaling clients to invalidate their resource cache and refresh their attachment dropdowns.

### B. Stateless Serverless Limitations
- In a serverless edge environment (Cloudflare Workers), each incoming request is processed statelessly.
- List-changed notifications can only be delivered to clients that currently maintain an **active open Server-Sent Events (SSE) stream** on that specific instance.
- Clients connecting via discrete, one-off HTTP POST requests without an open stream do not receive background push notifications. This is normal and expected for serverless HTTP transports.
- **Verification status:** The call to `server.sendResourceListChanged()` is present in the production code (wrapped in `try/catch`) after both `create_note` and `delete_note` operations. However, **actual SSE notification delivery to a connected client has not been independently verified by a dedicated integration test**. The automated tests confirm that the create and delete code paths execute correctly, but they do not assert that the notification event was emitted and received over a live stream.

---

## 6. Automated Verification & Test Results

The Vitest test suite in [`test/index.spec.ts`](test/index.spec.ts) was updated and executed against the Cloudflare Workers test pool:

```text
 ✓ test/index.spec.ts (12 tests) 467ms
     ✓ serves health / info metadata at GET / reporting all three primitives
     ✓ lists all 4 tools with correct annotations and schema descriptions
     ✓ completes full CRUD lifecycle in Workers KV with structuredContent
     ✓ returns recoverable errors for non-existent note deletion
     ✓ handles input validation errors with clear feedback
     ✓ proves stateless execution under 20 concurrent requests without data leakage (304ms)
     ✓ lists resource templates including note://{id}
     ✓ publishes notes as resources and supports resources/list and resources/read
     ✓ returns proper MCP error when reading nonexistent resource URI
     ✓ lists prompts including summarize_notes with optional tag argument
     ✓ executes summarize_notes prompt without tag argument
     ✓ executes summarize_notes prompt with specific tag argument

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Duration  6.00s
```

- **Typecheck:** `npm run typecheck` (`wrangler types && tsc`) exited with **0 errors**.
- **Concurrency Test:** 20 concurrent requests simultaneously creating and retrieving separate notes executed cleanly with zero state leakage.

---

## 7. Submission & Evidence Status

### Claude Free Integration (`claude-resources.png`, `claude-prompts-limitation.png`)

Two screenshots capture the Claude Free integration testing:

1. **`claude-resources.png`** — Shows Claude Free connected to the Step 03 MCP server (`learn-mcp-step-03`) and discovering:
   - All **four Notes tools** (`list_notes`, `get_note`, `create_note`, `delete_note`).
   - The existing note resource from Workers KV listed in the resources panel.
   - ⚠️ Resource *reading* via Claude (attaching a `note://` URI to conversation context) was **not tested** in this session.

2. **`claude-prompts-limitation.png`** — Shows that Claude Free's interface **could not list or invoke MCP Prompts**. The `summarize_notes` prompt was not visible to Claude and was not executed. This is a known limitation of how Claude's web interface exposes the Prompts primitive.

### MCP Inspector (Prompts verification)

The MCP Inspector was used to directly test the prompt endpoint against the live deployed server:
- `prompts/list` ✅ — returned `summarize_notes` with the optional `tag` argument.
- `prompts/get` (no tag) ✅ — returned the full structured prompt message.
- `prompts/get` (`tag=urgent`) ✅ — returned a filtered-focus variant of the prompt message.

### ChatGPT

ChatGPT integration was **not tested** for Step 03. No screenshot exists.

### Git Commit / Tag / Push

Pending — to be performed manually in GitHub Desktop after review and approval.
