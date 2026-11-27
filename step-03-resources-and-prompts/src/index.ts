import { createMcpHandler } from "agents/mcp/server";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { AsyncLocalStorage } from "node:async_hooks";

export interface Env {
  NOTES: KVNamespace;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteMetadata {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

// Request-scoped storage for Cloudflare Workers environment bindings.
// Guarantees zero state retention between requests and prevents cross-request leakage.
const envStorage = new AsyncLocalStorage<Env>();

function getKvBinding(): KVNamespace {
  const currentEnv = envStorage.getStore();
  if (!currentEnv?.NOTES) {
    throw new Error("Cloudflare KV binding 'NOTES' is not available in the current execution context.");
  }
  return currentEnv.NOTES;
}

/**
 * Cloudflare stateless createMcpHandler.
 * Created once at module level. For every incoming request, the server factory
 * builds a fresh McpServer instance, registers the tools, resources, and prompts,
 * and executes the request without keeping state in worker memory.
 */
const handler = createMcpHandler(
  () => {
    const server = new McpServer({
      name: "learn-mcp-step-03",
      version: "1.0.0",
    });

    // =========================================================================
    // PRIMITIVE 1: TOOLS (Model-Controlled)
    // =========================================================================

    // Tool 1: list_notes (read-only)
    server.tool(
      "list_notes",
      "List sales account notes stored in Cloudflare Workers KV with summary metadata (ID, title, and timestamps). Use this tool to view available notes or search by title before retrieving full content with get_note or deleting with delete_note.",
      {
        prefix: z
          .string()
          .optional()
          .describe("Optional title prefix or keyword to filter notes by title"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(50)
          .optional()
          .describe("Maximum number of notes to return (default: 50, max: 100)"),
        cursor: z
          .string()
          .optional()
          .describe("Pagination cursor from a previous list_notes call"),
      },
      {
        readOnlyHint: true,
      },
      async ({ prefix, limit, cursor }) => {
        try {
          const kv = getKvBinding();
          const pageLimit = limit ?? 50;
          const listResult = await kv.list<NoteMetadata>({
            prefix: "note:",
            limit: pageLimit,
            cursor,
          });

          let notes: NoteMetadata[] = listResult.keys
            .filter((k) => k.metadata)
            .map((k) => k.metadata as NoteMetadata);

          if (prefix) {
            const query = prefix.toLowerCase();
            notes = notes.filter((n) => n.title.toLowerCase().includes(query));
          }

          const count = notes.length;
          let textSummary =
            count === 0
              ? "No sales notes found in Workers KV."
              : `Found ${count} sales note(s):\n` +
                notes
                  .map(
                    (n) => `- [${n.id}] "${n.title}" (created: ${n.createdAt})`
                  )
                  .join("\n");

          if (!listResult.list_complete && listResult.cursor) {
            textSummary += `\n\n(Additional notes available. Pass cursor "${listResult.cursor}" in next call).`;
          }

          return {
            content: [
              {
                type: "text" as const,
                text: textSummary,
              },
            ],
            structuredContent: {
              notes,
              count,
              list_complete: listResult.list_complete,
              cursor: listResult.list_complete ? undefined : listResult.cursor,
            },
          };
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `Error listing notes: ${message}`,
              },
            ],
            structuredContent: {
              error: "LIST_FAILED",
              message,
            },
          };
        }
      }
    );

    // Tool 2: get_note (read-only)
    server.tool(
      "get_note",
      "Retrieve the complete content and metadata of a specific sales account note by its unique ID from Workers KV. Returns an actionable error if the note is not found.",
      {
        id: z
          .string()
          .min(1)
          .describe("The unique ID of the note to retrieve (e.g. 'f47ac10b-58cc-4372-a567-0e02b2c3d479')"),
      },
      {
        readOnlyHint: true,
      },
      async ({ id }) => {
        try {
          const kv = getKvBinding();
          const key = `note:${id}`;
          const rawNote = await kv.get<Note>(key, "json");

          if (!rawNote) {
            return {
              isError: true,
              content: [
                {
                  type: "text" as const,
                  text: `Note with ID '${id}' was not found. Use list_notes to find valid note IDs.`,
                },
              ],
              structuredContent: {
                error: "NOT_FOUND",
                id,
                message: `Note with ID '${id}' was not found in Workers KV.`,
              },
            };
          }

          return {
            content: [
              {
                type: "text" as const,
                text: `Sales Note [${rawNote.id}]\nTitle: "${rawNote.title}"\nCreated: ${rawNote.createdAt}\nUpdated: ${rawNote.updatedAt}\n\nContent:\n${rawNote.content}`,
              },
            ],
            structuredContent: {
              note: rawNote,
            },
          };
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `Error retrieving note '${id}': ${message}`,
              },
            ],
            structuredContent: {
              error: "GET_FAILED",
              id,
              message,
            },
          };
        }
      }
    );

    // Tool 3: create_note
    server.tool(
      "create_note",
      "Create a new sales account note in Cloudflare Workers KV. Generates a unique UUID and stores the note with title, content, and ISO timestamps across all distributed Worker edge instances.",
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
      },
      async ({ title, content }) => {
        try {
          const kv = getKvBinding();
          const id = crypto.randomUUID();
          const now = new Date().toISOString();

          const note: Note = {
            id,
            title,
            content,
            createdAt: now,
            updatedAt: now,
          };

          const metadata: NoteMetadata = {
            id,
            title,
            createdAt: now,
            updatedAt: now,
          };

          await kv.put(`note:${id}`, JSON.stringify(note), { metadata });

          // Send resource list changed notification to connected clients
          try {
            server.sendResourceListChanged();
          } catch {
            // Ignored in stateless HTTP request/response when no stream is open
          }

          return {
            content: [
              {
                type: "text" as const,
                text: `Note created successfully in Workers KV.\nID: ${id}\nTitle: "${title}"\nCreated: ${now}`,
              },
            ],
            structuredContent: {
              note,
            },
          };
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `Error creating note: ${message}`,
              },
            ],
            structuredContent: {
              error: "CREATE_FAILED",
              message,
            },
          };
        }
      }
    );

    // Tool 4: delete_note (destructive)
    server.tool(
      "delete_note",
      "Permanently delete a sales account note by its unique ID from Cloudflare Workers KV. This action is irreversible. Returns an actionable error if the note does not exist.",
      {
        id: z
          .string()
          .min(1)
          .describe("The unique ID of the note to permanently delete"),
      },
      {
        destructiveHint: true,
      },
      async ({ id }) => {
        try {
          const kv = getKvBinding();
          const key = `note:${id}`;
          const existing = await kv.get(key, "json");

          if (!existing) {
            return {
              isError: true,
              content: [
                {
                  type: "text" as const,
                  text: `Cannot delete: note with ID '${id}' was not found. Use list_notes to check available note IDs.`,
                },
              ],
              structuredContent: {
                error: "NOT_FOUND",
                id,
                message: `Cannot delete: note with ID '${id}' was not found in Workers KV.`,
              },
            };
          }

          await kv.delete(key);

          // Send resource list changed notification to connected clients
          try {
            server.sendResourceListChanged();
          } catch {
            // Ignored in stateless HTTP request/response when no stream is open
          }

          return {
            content: [
              {
                type: "text" as const,
                text: `Note with ID '${id}' was permanently deleted from Workers KV.`,
              },
            ],
            structuredContent: {
              deleted: true,
              id,
            },
          };
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `Error deleting note '${id}': ${message}`,
              },
            ],
            structuredContent: {
              error: "DELETE_FAILED",
              id,
              message,
            },
          };
        }
      }
    );

    // =========================================================================
    // PRIMITIVE 2: RESOURCES (Application / User Controlled)
    // =========================================================================

    // Resource Template: note://{id}
    server.resource(
      "note",
      new ResourceTemplate("note://{id}", {
        list: async () => {
          try {
            const kv = getKvBinding();
            const listResult = await kv.list<NoteMetadata>({ prefix: "note:" });
            const resources = listResult.keys
              .filter((k) => k.metadata)
              .map((k) => ({
                uri: `note://${k.metadata!.id}`,
                name: k.metadata!.title,
                description: `Stockroom sales note: ${k.metadata!.title}`,
                mimeType: "text/plain",
              }));
            return { resources };
          } catch {
            return { resources: [] };
          }
        },
      }),
      {
        description: "Template for Stockroom sales account notes by ID",
        mimeType: "text/plain",
      },
      async (uri, { id }) => {
        const kv = getKvBinding();
        const key = `note:${id}`;
        const rawNote = await kv.get<Note>(key, "json");

        if (!rawNote) {
          throw new McpError(
            ErrorCode.InvalidParams,
            `Note with ID '${id}' was not found in Workers KV.`
          );
        }

        const noteText = [
          `Title: ${rawNote.title}`,
          `ID: ${rawNote.id}`,
          `Created: ${rawNote.createdAt}`,
          `Updated: ${rawNote.updatedAt}`,
          "",
          "Content:",
          rawNote.content,
        ].join("\n");

        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "text/plain",
              text: noteText,
            },
          ],
        };
      }
    );

    // =========================================================================
    // PRIMITIVE 3: PROMPTS (User-Controlled)
    // =========================================================================

    // Prompt: summarize_notes
    server.prompt(
      "summarize_notes",
      "Generate a structured summary of Stockroom sales account notes, highlighting customer commitments, action items, follow-ups, and commercial risks",
      {
        tag: z
          .string()
          .optional()
          .describe("Optional customer name, tag, or topic filter (e.g. 'Karachi Foods' or 'urgent')"),
      },
      async ({ tag }) => {
        const tagInstruction = tag
          ? `Focus specifically on account notes associated with or referencing "${tag}".`
          : "Review all available account notes across all customer accounts.";

        const promptText = [
          "You are Stockroom's sales intelligence assistant.",
          tagInstruction,
          "Use the notes tools (list_notes, get_note) or any attached note resources to inspect the relevant notes.",
          "Synthesize a clear, structured executive summary with the following sections:",
          "1. Key Customer Commitments (what we promised to the customer)",
          "2. Customer Requests & Open Needs (pricing lists, product samples, delivery schedules)",
          "3. Action Items & Next Steps (assigned rep, deadlines, follow-up dates)",
          "4. Commercial Risks & Deal Blockers (pricing pushback, competitor threats, supply constraints)",
          "",
          "Be concise, actionable, and cite the specific note titles or IDs for every customer commitment."
        ].join("\n");

        return {
          description: tag
            ? `Summarize Stockroom sales notes filtered by "${tag}"`
            : "Summarize all Stockroom sales notes",
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: promptText,
              },
            },
          ],
        };
      }
    );

    // Cast: @modelcontextprotocol/sdk McpServer to agents McpServerFactory
    // return type (avoids structural mismatch on internal methods).
    return server as any;
  },
  {
    route: "/mcp",
  }
);

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // Handle MCP Streamable HTTP transport at /mcp
    if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
      return envStorage.run(env, () => handler(request, env, ctx));
    }

    // Health / info endpoint
    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({
          status: "ok",
          server: "learn-mcp-step-03",
          endpoint: "/mcp",
          description: "Stockroom sales notes remote MCP server with Tools, Resources, and Prompts",
          primitives: {
            tools: ["list_notes", "get_note", "create_note", "delete_note"],
            resources: ["note://{id}"],
            prompts: ["summarize_notes"],
          },
        }),
        {
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return new Response("Not Found", { status: 404 });
  },
};
