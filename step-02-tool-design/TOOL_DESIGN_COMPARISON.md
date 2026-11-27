# Tool Design Comparison: Poor vs. Well-Designed MCP Tools

This document compares the anti-patterns demonstrated in [`src/bad-tool-example.ts`](src/bad-tool-example.ts) against the production-grade implementation in [`src/index.ts`](src/index.ts) for Stockroom's sales notes assistant.

---

## 1. Executive Summary

In the Model Context Protocol (MCP), **the model never sees your TypeScript code**. It interacts with your server exclusively through:
1. Tool names
2. Tool descriptions
3. Input schemas (JSON Schema derived from Zod)
4. Tool annotations (`readOnlyHint`, `destructiveHint`, etc.)
5. Tool return values (text, structured content, and error flags)

Therefore, **tool design is prompt engineering for APIs**. Poor tool design leads to hallucinated parameters, wrong tool choices, accidental data destruction, wasted context tokens, and unrecoverable runtime crashes.

---

## 2. Side-by-Side Comparison Matrix

| Dimension | Poor Design (`bad-tool-example.ts`) | Good Design (`src/index.ts`) | Why the Good Design Wins |
| :--- | :--- | :--- | :--- |
| **Granularity & Naming** | Overloaded mega-tool: `manage_notes` | Granular, single-purpose tools: `list_notes`, `get_note`, `create_note`, `delete_note` | Models pick single-purpose tools with near-100% accuracy. Overloaded tools force the model to guess which sub-action to trigger. |
| **Descriptions** | Vague: `"Manage notes in the system"` | Explicit: Explains intent, context, prerequisites, and cross-tool workflows (e.g. *"Use this tool to view available notes... before retrieving full content with get_note"*). | Descriptions are prompts that guide the LLM's planning phase. Vague descriptions cause tool neglect or misselection. |
| **Input Schemas** | Loose strings: `action?: string`, `data?: string`, `id?: string` | Strict Zod schemas: `title: z.string().min(1).max(200)`, `content: z.string().min(1).max(5000)`, `id: z.string().min(1)` | Schemas act as deterministic guardrails. They prevent empty inputs, protect context windows from runaway payloads, and fail early with exact error messages. |
| **Tool Annotations** | None (`undefined`) | `readOnlyHint: true` on reads (`list_notes`, `get_note`); `destructiveHint: true` on `delete_note` | Host clients (Claude, ChatGPT) use annotations to auto-approve safe reads while prompting the user with confirmation dialogs before irreversible deletions. |
| **Return Outputs** | Plain concatenated text: `"OK: created note with data=..."` | Dual output: Clean text summary in `content` + typed JSON in `structuredContent` | Allows the model to reason over clean text while giving host client UIs and downstream agents raw, typed JSON data. |
| **Error Handling** | Throws unhandled exceptions: `throw new Error("Action required")` | Recoverable errors with `isError: true` and actionable instructions: *"Note 'xyz' not found. Use list_notes to check valid note IDs."* | When a tool throws, the LLM often gives up or hallucinates. When a tool returns `isError: true` with a clear explanation, the LLM self-corrects and calls `list_notes`. |
| **State Persistence** | In-memory or undefined | Cloudflare Workers KV (`env.NOTES`) with key-level metadata | Cloudflare Workers run statelessly across hundreds of edge locations. In-memory data vanishes between requests; KV persists notes globally. |

---

## 3. Deep Dive: The 6 Pillars of Good Tool Design

### Pillar 1: Granularity & Naming (The "Swiss-Army Knife" Anti-Pattern)

#### The Bad Way (`manage_notes`):
```typescript
// BAD: One giant tool attempting to handle all CRUD actions
server.tool("manage_notes", "Manage notes", {
  action: z.string().optional(),
  data: z.string().optional(),
  id: z.string().optional(),
}, ...);
```
**Failure Mode:** The model does not know what values `action` accepts. When a user asks *"Can you read my note about Karachi Foods?"*, the model might pass `action: "read"`, `action: "fetch"`, `action: "get"`, or `action: "show"`. If the code expects `"retrieve"`, the call fails silently or crashes.

#### The Good Way (`src/index.ts`):
```typescript
// GOOD: Four clear, focused tools
server.tool("list_notes", ...);
server.tool("get_note", ...);
server.tool("create_note", ...);
server.tool("delete_note", ...);
```
**Why it succeeds:** Each tool has a single responsibility. When the user says *"Delete note abc"*, the model directly chooses `delete_note` without needing intermediate reasoning about action verbs.

---

### Pillar 2: Descriptions as Prompts

A tool description should tell the LLM:
1. **What** the tool does.
2. **When** to call it (and when *not* to call it).
3. **What** parameters it expects.
4. **How** it connects to other tools.

#### Example from `src/index.ts`:
```typescript
server.tool(
  "list_notes",
  "List sales account notes stored in Cloudflare Workers KV with summary metadata (ID, title, and timestamps). Use this tool to view available notes or search by title before retrieving full content with get_note or deleting with delete_note.",
  ...
);
```
Notice how this description teaches the model the **multi-step workflow**: call `list_notes` first to discover IDs, then pass that ID into `get_note` or `delete_note`.

---

### Pillar 3: Schemas as Deterministic Guardrails

LLMs can generate arbitrary input strings unless constrained. Zod schemas enforce boundaries before code execution:

```typescript
// Strict boundaries in create_note:
{
  title: z
    .string()
    .min(1, "Title must not be empty")
    .max(200, "Title must not exceed 200 characters")
    .describe("Concise descriptive title for the sales note (1 to 200 characters)"),
  content: z
    .string()
    .min(1, "Content must not be empty")
    .max(5000, "Content must not exceed 5000 characters")
    .describe("Detailed body content of the sales note (1 to 5000 characters)"),
}
```
- **`min(1)`** prevents empty placeholder records.
- **`max(200)` and `max(5000)`** prevent accidental buffer overflow or context-window flooding.
- **`.describe(...)`** provides inline hints that appear directly in the tool schema sent to the LLM.

---

### Pillar 4: Tool Annotations and Safety Hints

The MCP 2026-07-28 specification introduces tool annotations that inform client hosts about safety:

```typescript
// In get_note:
{
  readOnlyHint: true,
}

// In delete_note:
{
  destructiveHint: true,
}
```

- **In Claude Desktop / claude.ai:** Safe tools marked `readOnlyHint: true` can be executed quickly or auto-approved according to user settings, reducing interruption.
- **Destructive Operations:** Tools marked `destructiveHint: true` signal to the host client that data loss may occur, allowing the client to present a confirmation dialogue to the human user before sending the request.

---

### Pillar 5: Structured Output vs. Plain Text

A tool should return both human-readable text and typed structured JSON:

```typescript
return {
  content: [
    {
      type: "text",
      text: `Note created successfully in Workers KV.\nID: ${id}\nTitle: "${title}"`,
    },
  ],
  structuredContent: {
    note: { id, title, content, createdAt, updatedAt },
  },
};
```
- **`content`:** The LLM reads this directly into its conversational response to answer the user naturally.
- **`structuredContent`:** Host applications, generative UI widgets (Step 09), or automated scripts consume the typed JSON object without brittle regex parsing.

---

### Pillar 6: Recoverable Errors vs. Unhandled Exceptions

When an operation fails (e.g., note ID not found), throwing an unhandled exception breaks the conversation flow:

```typescript
// BAD:
throw new Error("Note not found"); // Host displays generic tool failure; LLM cannot recover
```

Instead, good tool design returns `isError: true` with instructions on how to recover:

```typescript
// GOOD (src/index.ts):
return {
  isError: true,
  content: [
    {
      type: "text",
      text: `Note with ID '${id}' was not found. Use list_notes to find valid note IDs.`,
    },
  ],
  structuredContent: {
    error: "NOT_FOUND",
    id,
    message: `Note with ID '${id}' was not found in Workers KV.`,
  },
};
```

When Claude or ChatGPT receives this response:
1. It understands that the tool call did not succeed (`isError: true`).
2. It reads the explanation and immediate next step (*"Use list_notes to find valid note IDs"*).
3. It autonomously executes `list_notes`, finds the right note ID, and retrieves the note for the user without human intervention.

---

## 4. Summary: The Stockroom Value Proposition

For our client **Stockroom**, its sales reps rely on the AI assistant to record customer commitments (such as *"Ali at Karachi Foods wants a price list on Friday"*). 

- A bad tool design could accidentally overwrite or delete account notes due to ambiguous parameters.
- A good tool design with Zod constraints, annotations, and structured outputs ensures that every customer commitment is stored accurately, safely, and permanently across Cloudflare's global edge network.
