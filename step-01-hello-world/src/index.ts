import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export interface Env {
  // Bindings can be declared here in subsequent steps
}

/**
 * Cloudflare stateless createMcpHandler.
 * Created once at module level. For every incoming request, the server factory
 * builds a fresh McpServer instance, registers the tools, and processes that
 * single request without persisting state in memory.
 */
const handler = createMcpHandler(
  () => {
    const server = new McpServer({
      name: "learn-mcp-step-01",
      version: "1.0.0",
    });

    // Tool 1: greet
    server.tool(
      "greet",
      "Return a friendly greeting to the specified name.",
      {
        name: z.string().min(1).describe("The name of the person to greet"),
      },
      async ({ name }) => {
        return {
          content: [
            {
              type: "text",
              text: `Hello, ${name}! Welcome to Stockroom MCP.`,
            },
          ],
        };
      }
    );

    // Tool 2: get_time
    server.tool(
      "get_time",
      "Return the current date and time, optionally formatted for a specific IANA timezone.",
      {
        timezone: z
          .string()
          .optional()
          .describe(
            "Optional IANA timezone name (e.g. 'UTC', 'America/New_York', 'Asia/Karachi')"
          ),
      },
      async ({ timezone }) => {
        try {
          const tz = timezone || "UTC";
          const options: Intl.DateTimeFormatOptions = {
            dateStyle: "full",
            timeStyle: "long",
            timeZone: tz,
          };
          const formatted = new Intl.DateTimeFormat("en-US", options).format(
            new Date()
          );
          return {
            content: [
              {
                type: "text",
                text: `Current time (${tz}): ${formatted}`,
              },
            ],
          };
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: `Invalid timezone '${timezone}': ${msg}`,
              },
            ],
          };
        }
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
      return handler(request, env, ctx);
    }

    // Health / info endpoint
    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({
          status: "ok",
          server: "learn-mcp-step-01",
          endpoint: "/mcp",
          description: "Stockroom minimal remote MCP server",
        }),
        {
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return new Response("Not Found", { status: 404 });
  },
};
