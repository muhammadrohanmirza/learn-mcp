import "./zod-preload";
import { createMcpHandler } from "agents/mcp/server";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";
import {
  oauthProviderAuthServerMetadata,
  oauthProviderOpenIdConfigMetadata,
} from "@better-auth/oauth-provider";
import { z } from "zod";
import { AsyncLocalStorage } from "node:async_hooks";
import { createAuth, type AuthEnv } from "./auth";
import {
  renderConsentPage,
  renderSelectOrganizationPage,
  renderSignInPage,
} from "./auth-pages";
import {
  getUserMembership,
  listCompanyMembers,
  listUserMemberships,
} from "./org-db";
import { authenticateMcpRequest, type VerifiedMcpAuth } from "./mcp-auth";

export interface Env extends AuthEnv {
  NOTES: KVNamespace;
}

export interface RequestContext {
  env: Env;
  auth: VerifiedMcpAuth;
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

// Request-scoped storage for Cloudflare Workers environment bindings + verified auth.
// Guarantees zero state retention between requests and prevents cross-request leakage.
const requestStorage = new AsyncLocalStorage<RequestContext>();

function getRequestContext(): RequestContext {
  const current = requestStorage.getStore();
  if (!current?.env?.NOTES || !current?.auth) {
    throw new Error(
      "Request context (env + verified auth) is not available in the current execution context."
    );
  }
  return current;
}

function getKvBinding(): KVNamespace {
  return getRequestContext().env.NOTES;
}

export function getAuthContext(): VerifiedMcpAuth {
  return getRequestContext().auth;
}

function userNotesPrefix(auth: VerifiedMcpAuth): string {
  return `org:${auth.orgId}:user:${auth.userId}:note:`;
}

function userNoteKey(auth: VerifiedMcpAuth, noteId: string): string {
  return `${userNotesPrefix(auth)}${noteId}`;
}

const noteIdSchema = z
  .string()
  .min(1, "Note ID must not be empty")
  .max(128, "Note ID must not exceed 128 characters")
  .refine(
    (value) => !value.includes(":") && !/[\r\n\0]/.test(value),
    "Note ID contains invalid characters"
  );

/**
 * Cloudflare stateless createMcpHandler.
 * Created once at module level. For every incoming request, the server factory
 * builds a fresh McpServer instance, registers the tools, resources, and prompts,
 * and executes the request without keeping state in worker memory.
 */
const handler = createMcpHandler(
  () => {
    const server = new McpServer({
      name: "learn-mcp-step-04",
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
          .max(200, "Prefix filter must not exceed 200 characters")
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
          .max(1024, "Cursor must not exceed 1024 characters")
          .optional()
          .describe("Pagination cursor from a previous list_notes call"),
      },
      {
        readOnlyHint: true,
      },
      async ({ prefix, limit, cursor }) => {
        try {
          const kv = getKvBinding();
          const auth = getAuthContext();
          const pageLimit = limit ?? 50;
          const listResult = await kv.list<NoteMetadata>({
            prefix: userNotesPrefix(auth),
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
          console.error(
            "[mcp-notes] list_notes failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = "Unable to list notes right now. Please try again.";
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
        id: noteIdSchema.describe(
          "The unique ID of the note to retrieve (e.g. 'f47ac10b-58cc-4372-a567-0e02b2c3d479')"
        ),
      },
      {
        readOnlyHint: true,
      },
      async ({ id }) => {
        try {
          const kv = getKvBinding();
          const auth = getAuthContext();
          const key = userNoteKey(auth, id);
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
          console.error(
            "[mcp-notes] get_note failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = "Unable to retrieve the requested note right now. Please try again.";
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
          const auth = getAuthContext();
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

          await kv.put(userNoteKey(auth, id), JSON.stringify(note), {
            metadata,
          });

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
          console.error(
            "[mcp-notes] create_note failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = "Unable to create note right now. Please try again.";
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
        id: noteIdSchema.describe("The unique ID of the note to permanently delete"),
      },
      {
        destructiveHint: true,
      },
      async ({ id }) => {
        try {
          const kv = getKvBinding();
          const auth = getAuthContext();
          const key = userNoteKey(auth, id);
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
          console.error(
            "[mcp-notes] delete_note failed",
            err instanceof Error ? err.message : "unknown error"
          );
          const message = "Unable to delete the requested note right now. Please try again.";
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

    // Tool 5: list_company_members (admin-only, read-only)
    server.tool(
      "list_company_members",
      "List members and roles belonging to the authenticated user's active Stockroom company. Admin-only: callers with the 'member' role receive a 403 Forbidden error.",
      {
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(50)
          .optional()
          .describe("Maximum number of company members to return (default: 50, max: 100)"),
      },
      {
        readOnlyHint: true,
      },
      async ({ limit }) => {
        const { env, auth } = getRequestContext();

        if (auth.role !== "admin") {
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: `403 Forbidden: Only company admins can list company members. Your current role in "${auth.companyName}" is '${auth.role}'.`,
              },
            ],
            structuredContent: {
              error: "FORBIDDEN",
              status: 403,
              requiredRole: "admin",
              currentRole: auth.role,
              message: "Only company admins can list company members.",
            },
          };
        }

        const pageLimit = limit ?? 50;
        const members = await listCompanyMembers(
          env.AUTH_DB,
          auth.orgId,
          pageLimit
        );

        const summary =
          members.length === 0
            ? `No members found in "${auth.companyName}".`
            : `Members of "${auth.companyName}" (${members.length}):\n` +
              members
                .map((m) => `- ${m.name} <${m.email}> (${m.role})`)
                .join("\n");

        return {
          content: [
            {
              type: "text" as const,
              text: summary,
            },
          ],
          structuredContent: {
            organizationId: auth.orgId,
            companyName: auth.companyName,
            members,
            count: members.length,
          },
        };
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
            const auth = getAuthContext();
            const listResult = await kv.list<NoteMetadata>({
              prefix: userNotesPrefix(auth),
            });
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
        const parsedId = noteIdSchema.safeParse(String(id ?? ""));
        if (!parsedId.success) {
          throw new McpError(
            ErrorCode.InvalidParams,
            "Invalid note ID requested."
          );
        }

        const kv = getKvBinding();
        const auth = getAuthContext();
        const key = userNoteKey(auth, parsedId.data);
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
          .max(100, "Filter tag must not exceed 100 characters")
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

const PUBLIC_CORS_AUTH_PATHS = new Set([
  "/api/auth/jwks",
  "/api/auth/oauth2/token",
  "/api/auth/oauth2/register",
  "/api/auth/oauth2/revoke",
  "/api/auth/oauth2/introspect",
  "/api/auth/oauth2/userinfo",
]);

function withCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  if (!headers.has("Access-Control-Allow-Origin")) {
    headers.set("Access-Control-Allow-Origin", "*");
  }
  headers.set("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, MCP-Protocol-Version, DPoP"
  );
  headers.set("Access-Control-Expose-Headers", "WWW-Authenticate, Mcp-Session-Id");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function corsPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, MCP-Protocol-Version, DPoP",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // 1. OAuth 2.1 / RFC 9728 / RFC 8414 discovery endpoints
    if (url.pathname.startsWith("/.well-known/")) {
      if (request.method === "OPTIONS") {
        return corsPreflightResponse();
      }
      const auth = createAuth(env, request.url);
      if (url.pathname === "/.well-known/oauth-authorization-server") {
        const res = await oauthProviderAuthServerMetadata(auth)(request);
        return withCorsHeaders(res);
      }
      if (url.pathname === "/.well-known/openid-configuration") {
        const res = await oauthProviderOpenIdConfigMetadata(auth)(request);
        return withCorsHeaders(res);
      }
      const res = await auth.handler(request);
      return withCorsHeaders(res);
    }

    // 2. Better Auth endpoints (signup, signin, oauth2/*, jwks)
    if (url.pathname === "/api/auth" || url.pathname.startsWith("/api/auth/")) {
      const isPublicCorsEndpoint = PUBLIC_CORS_AUTH_PATHS.has(url.pathname);
      if (request.method === "OPTIONS" && isPublicCorsEndpoint) {
        return corsPreflightResponse();
      }
      const auth = createAuth(env, request.url);
      const res = await auth.handler(request);
      if (isPublicCorsEndpoint) {
        return withCorsHeaders(res);
      }
      return res;
    }

    // 3. Browser UI pages for OAuth login, company selection, and consent
    if (url.pathname === "/sign-in" && request.method === "GET") {
      return renderSignInPage(url);
    }
    if (url.pathname === "/select-organization" && request.method === "GET") {
      const auth = createAuth(env, request.url);
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        return Response.redirect(
          new URL(`/sign-in${url.search}`, url.origin).toString(),
          302
        );
      }
      const memberships = await listUserMemberships(
        env.AUTH_DB,
        session.user.id
      );
      const activeOrgId = (session.session as Record<string, unknown>)
        .activeOrganizationId as string | undefined;
      return renderSelectOrganizationPage(memberships, activeOrgId);
    }
    if (url.pathname === "/consent" && request.method === "GET") {
      const auth = createAuth(env, request.url);
      const session = await auth.api.getSession({ headers: request.headers });
      const activeOrgId = (session?.session as Record<string, unknown> | undefined)
        ?.activeOrganizationId as string | undefined;
      const activeCompany =
        session && activeOrgId
          ? await getUserMembership(env.AUTH_DB, session.user.id, activeOrgId)
          : null;
      return renderConsentPage(url, activeCompany);
    }

    // 4. Handle MCP Streamable HTTP transport at /mcp (OAuth-protected)
    if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
      if (request.method === "OPTIONS") {
        return corsPreflightResponse();
      }
      const mcpResponse = await authenticateMcpRequest(
        request,
        env,
        (verifiedReq, verifiedAuth) =>
          requestStorage.run({ env, auth: verifiedAuth }, () =>
            handler(verifiedReq, env, ctx)
          )
      );
      return withCorsHeaders(mcpResponse);
    }

    // 5. Health / info endpoint
    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({
          status: "ok",
          server: "learn-mcp-step-04",
          endpoint: "/mcp",
          description:
            "Stockroom sales notes remote MCP server with Better Auth + D1 OAuth",
          auth: {
            provider: "better-auth",
            protectedResourceMetadata: "/.well-known/oauth-protected-resource",
            authorizationServerMetadata:
              "/.well-known/oauth-authorization-server",
          },
          primitives: {
            tools: [
              "list_notes",
              "get_note",
              "create_note",
              "delete_note",
              "list_company_members",
            ],
            resources: ["note://{id}"],
            prompts: ["summarize_notes"],
          },
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "X-Content-Type-Options": "nosniff",
          },
        }
      );
    }

    return new Response("Not Found", { status: 404 });
  },
};
