# Step 01: Hello World — Notes

**Live MCP Server URL:**
`https://learn-mcp-step-01.rohan-stockroom-mcp.workers.dev/mcp`

---

## 1. Overview & Architecture

In Step 01, we built and deployed a minimal remote MCP server for our client **Stockroom**:
- **Hosting & Runtime:** Cloudflare Workers running TypeScript (strict mode, ES modules).
- **Transport:** Streamable HTTP at `/mcp` following the 2026-07-28 MCP specification.
- **Server Implementation:** Cloudflare's stateless `createMcpHandler` (from `agents/mcp/server`) with MCP SDK v2.
  - The handler is declared once at module scope.
  - An internal factory creates a fresh `McpServer` instance per request, registers the tools, and processes that single request.
  - No request state, parameters, or session identifiers are stored in Worker memory, ensuring horizontal scalability across Cloudflare edge locations.

---

## 2. Tools Implemented

1. **`greet`**:
   - **Description:** Returns a friendly greeting to the specified name.
   - **Input Schema:** `{ name: z.string().min(1) }`
   - **Response Format:** Text content block: `Hello, <name>! Welcome to Stockroom MCP.`
2. **`get_time`**:
   - **Description:** Returns the current date and time formatted for an optional IANA timezone.
   - **Input Schema:** `{ timezone: z.string().optional() }` (defaults to `UTC`).
   - **Error Handling:** Returns structured `isError: true` on invalid timezones rather than throwing unhandled exceptions.

---

## 3. Local Verification & Tests

### A. Vitest Concurrency Test (`test/index.spec.ts`)
- **Execution:** `npm test`
- **Result:** PASSED (Exit code: 0)
- **Check:** Dispatched 20 concurrent requests with distinct names (`User-1` to `User-20`) to verify that each request receives its own isolated response and that the server retains no cross-request state.

### B. Typecheck (`npm run typecheck`)
- **Execution:** `wrangler types && tsc`
- **Result:** PASSED (Exit code: 0, 0 TypeScript errors).

### C. MCP Inspector Tests
Tested locally with the official `@modelcontextprotocol/inspector --cli`:
- `tools/list`: Correctly discovered `greet` and `get_time` tools with full JSON schemas.
- `tools/call greet`: Successfully invoked with argument `name="Panaversity"`.
- `tools/call get_time`: Successfully invoked with argument `timezone="Asia/Karachi"`.

---

## 4. Cloudflare Deployment

- **Worker Name:** `learn-mcp-step-01`
- **Configuration:** `wrangler.jsonc` with `compatibility_date: "2026-08-22"` (Node.js compatibility enabled by default).
- **Health Check (`GET /`):**
  ```json
  {"status":"ok","server":"learn-mcp-step-01","endpoint":"/mcp","description":"Stockroom minimal remote MCP server"}
  ```
- **Live Endpoint (`POST /mcp`):**
  `https://learn-mcp-step-01.rohan-stockroom-mcp.workers.dev/mcp`

---

## 5. Client Integration & Evidence

### A. Claude Integration
- Connected the remote MCP server as a custom connector in Claude.
- Successfully called `greet` (`name=Rohan`), returning `"Hello, Rohan! Welcome to Stockroom MCP."`.
- Successfully called `get_time` (`timezone=Asia/Karachi`), returning the current Karachi time.
- **Evidence:** Captured and saved as `step-01-hello-world/claude.png`.

### B. ChatGPT Integration & Plan Limitation
- According to official OpenAI documentation, connecting custom remote MCP servers is currently restricted to Business, Enterprise, and Education tiers.
- Tested on an OpenAI Free tier account where custom MCP server connections are unavailable in developer mode.
- In accordance with bootcamp integrity guidelines, no synthetic or fabricated screenshot was created; this limitation is formally documented here.
