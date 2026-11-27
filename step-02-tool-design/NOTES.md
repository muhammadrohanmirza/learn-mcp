# Step 02: Designing Good Tools — Notes

**Live MCP Server URL:**
`https://learn-mcp-step-02.rohan-stockroom-mcp.workers.dev/mcp`

---

## 1. Overview & Architecture

In Step 02, we evolved the minimal remote MCP server into a production-grade account notes assistant for our client **Stockroom**:
- **Business Context:** Stockroom's sales reps need to record and retrieve account notes for prospective customers (e.g. *"called Ali at Karachi Foods, wants a price list on Friday"*). Well-designed tool names, descriptions, and guardrails ensure the LLM picks the right tool every time.
- **Hosting & Runtime:** Cloudflare Workers running TypeScript (strict mode, ES modules).
- **Transport:** Streamable HTTP at `/mcp` conforming to the MCP 2026-07-28 specification.
- **Storage & Shared State:** Cloudflare Workers KV (`env.NOTES`, namespace ID: `368df692733f4090829822a8d10609ae`). Notes are persisted globally across edge locations, avoiding in-memory state loss.
- **Stateless Execution:** Utilizes `createMcpHandler` from `agents/mcp/server` with `@modelcontextprotocol/sdk`. Request-scoped KV binding is passed via `AsyncLocalStorage<Env>`, guaranteeing zero cross-request memory retention.
- **Authentication Status:** This server currently operates **without authentication** (scheduled for Step 04 with Better Auth + D1). The public `/mcp` endpoint is openly accessible to any client that connects to its URL.

---

## 2. Tools Implemented

All four tools are defined in [`src/index.ts`](src/index.ts) with strict schemas, prompts as descriptions, annotations, dual outputs, and recoverable errors:

1. **`list_notes`**:
   - **Operation:** Read / Search
   - **Annotation:** `{ readOnlyHint: true }`
   - **Input Schema:** `prefix?: string`, `limit?: z.number().int().min(1).max(100).default(50)`, `cursor?: string`
   - **Output:** Human-readable text summary in `content` + typed JSON in `structuredContent` (`notes[]`, `count`, `list_complete`, `cursor`). Leverages KV key metadata for instant listing without $N$ roundtrips.

2. **`get_note`**:
   - **Operation:** Read by ID
   - **Annotation:** `{ readOnlyHint: true }`
   - **Input Schema:** `id: z.string().min(1)`
   - **Output:** Formatted note in `content` + `structuredContent.note`.
   - **Error Handling:** If ID is not found, returns `isError: true` with an actionable recovery message (`"Note with ID '...' was not found. Use list_notes to find valid note IDs."`) rather than throwing an exception.

3. **`create_note`**:
   - **Operation:** Mutation / Create
   - **Annotation:** None (standard mutation)
   - **Input Schema:** `title: z.string().min(1).max(200)`, `content: z.string().min(1).max(5000)`
   - **Output:** Confirmation text + `structuredContent.note` with server-generated UUID (`crypto.randomUUID()`) and ISO 8601 timestamps.

4. **`delete_note`**:
   - **Operation:** Irreversible Delete
   - **Annotation:** `{ destructiveHint: true }` (signals host to require user confirmation)
   - **Input Schema:** `id: z.string().min(1)`
   - **Output:** Deletion confirmation + `structuredContent.deleted: true`. Returns `isError: true` if the note does not exist.

---

## 3. Good vs. Bad Tool Design Comparison

To fulfill prompt 6 of the Step 02 curriculum:
- An intentionally flawed tool (`manage_notes`) was implemented in [`src/bad-tool-example.ts`](src/bad-tool-example.ts), demonstrating common anti-patterns: overloaded actions, vague descriptions, loose string schemas, omitted annotations, unparsed string returns, and unhandled exceptions.
- A detailed 6-pillar analysis is documented in [`TOOL_DESIGN_COMPARISON.md`](TOOL_DESIGN_COMPARISON.md), explaining how the production toolset prevents model hallucination, context-window overflow, and accidental data destruction.

---

## 4. Local Verification & Automated Tests

### A. Vitest Concurrency & Functional Suite (`test/index.spec.ts`)
- **Execution:** `npx vitest run` (via `@cloudflare/vitest-pool-workers` against local Miniflare KV)
- **Result:** PASSED (6 passed, 0 failed, Exit code: 0)
- **Coverage:**
  1. `GET /`: Health check endpoint returns server name and tool list.
  2. `tools/list`: Validates all 4 tools, descriptions, and annotations (`readOnlyHint` and `destructiveHint`).
  3. Full CRUD lifecycle: `create_note` $\rightarrow$ `list_notes` $\rightarrow$ `get_note` $\rightarrow$ `delete_note` $\rightarrow$ `get_note` returning recoverable error.
  4. Non-existent note deletion returning `isError: true` and actionable error payload.
  5. Input validation error handling verifying invalid inputs fail early with descriptive error.
  6. 20 concurrent requests executing simultaneous creations and reads across distinct IDs with zero cross-request state leakage.

### B. TypeScript Compilation (`npm run typecheck`)
- **Execution:** `wrangler types && tsc`
- **Result:** PASSED (Exit code: 0, 0 TypeScript errors).

---

## 5. Cloudflare Deployment

- **Worker Name:** `learn-mcp-step-02`
- **Compatibility Date:** `2026-08-22`
- **KV Binding:** `NOTES` (ID: `368df692733f4090829822a8d10609ae`)
- **Public Base URL:** `https://learn-mcp-step-02.rohan-stockroom-mcp.workers.dev`
- **Live MCP Endpoint:** `https://learn-mcp-step-02.rohan-stockroom-mcp.workers.dev/mcp`
- **Remote MCP Inspector Verification:** All 4 tools (`list_notes`, `get_note`, `create_note`, `delete_note`) were inspected and called against the live production endpoint.

---

## 6. Client Integration & Evidence Status

### A. Claude Free Integration (Verified)
The live remote endpoint was added as a custom MCP connector ("Stockroom MCP") in Claude and tested across five consecutive operations:
1. `list_notes` — **PASS:** Successfully queried the remote KV namespace.
2. `create_note` — **PASS:** Successfully created an account note titled "Claude Free Integration Test". Server generated note ID: `b1d0c406-801a-4f98-8766-186b79a47c11`.
3. `get_note` — **PASS:** Retrieved complete content and metadata using ID `b1d0c406-801a-4f98-8766-186b79a47c11`.
4. `list_notes` again — **PASS:** Confirmed the newly created note appears in the global listing.
5. `get_note` with invalid ID (`00000000-0000-4000-8000-000000000000`) — **PASS:** Returned an actionable, recoverable error (`"Note with ID '...' was not found. Use list_notes to find valid note IDs."`) without crashing or hallucinating.

*Note on Data Persistence:* The test note (`b1d0c406-801a-4f98-8766-186b79a47c11`, titled "Claude Free Integration Test") remains actively stored in Cloudflare Workers KV as proof of global persistence.

### B. Screenshot Evidence Status
Visual evidence for the five Claude Free MCP integration tests is captured and preserved across five individual screenshot files in `step-02-tool-design/`:
1. **[`claude-1.png`](claude-1.png):** Visual evidence of operation 1 (`list_notes` initial query).
2. **[`claude-2.png`](claude-2.png):** Visual evidence of operation 2 (`create_note` creating note ID `b1d0c406-801a-4f98-8766-186b79a47c11`).
3. **[`claude-3.png`](claude-3.png):** Visual evidence of operation 3 (`get_note` retrieving the created note).
4. **[`claude-4.png`](claude-4.png):** Visual evidence of operation 4 (`list_notes` verifying persistence in Workers KV).
5. **[`claude-5.png`](claude-5.png):** Visual evidence of operation 5 (`get_note` returning recoverable error on invalid ID).

- **`chatgpt.png` (Plan Limitation):** OpenAI custom MCP server connectors remain restricted to paid tiers (Business, Enterprise, Education) and are unavailable on Free accounts. In accordance with bootcamp integrity rules, no synthetic screenshot has been created.
