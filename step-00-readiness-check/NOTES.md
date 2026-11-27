# Step 00: Readiness Check — Notes

## Environment & Tool Versions

| Tool | Version | Status |
| :--- | :--- | :--- |
| **Operating System** | Windows (PowerShell / Command Prompt) | ✅ Verified |
| **Node.js** | `v24.18.0` | ✅ Verified (Node 24+ LTS) |
| **npm** | `12.1.0` | ✅ Verified |
| **Git** | `2.51.0.windows.1` | ✅ Verified |
| **Wrangler** | `4.168.0` (via `npx wrangler`) | ✅ Verified |
| **Repository Fork** | `https://github.com/muhammadrohanmirza/learn-mcp.git` | ✅ Verified |

## Bundled Skills

The three official Anthropic skills in `.claude/skills/` are available:
- **`build-mcp-server`**: Helps choose a deployment model, structure the server, and design tools, resources, and auth.
- **`build-mcp-app`**: Adds interactive UI widgets (React/HTML) that render inside the chat frame via the MCP Apps standard.
- **`build-mcpb`**: Packages a local MCP server into an installable desktop bundle.

## Readiness Checks

| Check | Passed? | What I read |
| :--- | :---: | :--- |
| **1. Git and GitHub** | Yes | Verified fork setup, branch status, diff reading in GitHub Desktop, committing, tagging (`step-NN-done`), and pushing with human review. |
| **2. The terminal** | Yes | Verified directory navigation, running CLI tools (`node`, `npm`, `git`, `npx wrangler`), and environment variable lifecycle across sessions. |
| **3. Reading TypeScript** | Yes | Studied function signatures, return types, async/await flow, and schema validation with Zod (`int().positive()`). |
| **4. HTTP, JSON and APIs** | Yes | Reviewed HTTP request/response structure, headers (`Authorization: Bearer`), JSON bodies, and status codes (200, 401, 404). |
| **5. SQL basics** | Yes | Reviewed relational table structure, primary vs. foreign keys, `JOIN`, `WHERE` filtering, and `GROUP BY` aggregations. |
| **6. Keeping secrets safe** | Yes | Understood `.dev.vars` for local secrets, `wrangler secret put` for production secrets, and immediate key rotation upon accidental leaks. |
| **7. Working with AI in a Project** | Yes | Confirmed human-in-the-loop workflow: AI proposes plans and edits; human reviews diffs, approves commands, and manages all commits/pushes. |
