import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

/**
 * BAD TOOL DESIGN EXAMPLE
 * 
 * This file illustrates common anti-patterns in MCP tool design:
 * 
 * 1. Overloaded "Swiss-Army Knife" Name:
 *    - Named `manage_notes` instead of separate focused tools (`list_notes`, `get_note`, etc.).
 * 2. Vague Description:
 *    - Description says "Manage notes in the system", providing zero context on
 *      when to call it, what operations are supported, or what side effects occur.
 * 3. Weak / Loose Schema:
 *    - Parameters `action`, `data`, and `id` are all optional unconstrained strings.
 *    - No enum for `action`, leaving the model guessing whether to pass "create", "add", "new", or "insert".
 *    - No length limits on `data`, creating context-window inflation risks.
 * 4. Missing Annotations:
 *    - No `readOnlyHint` or `destructiveHint`. The host client (Claude / ChatGPT) cannot
 *      distinguish a safe read from an irreversible deletion.
 * 5. Unstructured Output:
 *    - Returns concatenated plain strings without `structuredContent`, forcing the host
 *      to parse text with regex.
 * 6. Opaque Error Handling:
 *    - Throws raw JavaScript exceptions or returns cryptic text without recovery guidance.
 */
export function registerBadTool(server: McpServer) {
  server.tool(
    "manage_notes",
    "Manage notes in the system",
    {
      action: z
        .string()
        .optional()
        .describe("The action to perform"),
      data: z
        .string()
        .optional()
        .describe("The note data"),
      id: z
        .string()
        .optional()
        .describe("The note id"),
    },
    async ({ action, data, id }) => {
      // Anti-pattern: Opaque error that gives the model no recovery path
      if (!action) {
        throw new Error("Action required");
      }

      const normalizedAction = action.toLowerCase();

      if (normalizedAction === "create") {
        if (!data) {
          throw new Error("Data missing");
        }
        // Returns ambiguous unparsed string without structuredContent
        return {
          content: [
            {
              type: "text" as const,
              text: `OK: created note with data=${data}`,
            },
          ],
        };
      }

      if (normalizedAction === "delete") {
        if (!id) {
          throw new Error("ID missing");
        }
        // Irreversible delete executed with no destructiveHint annotation
        return {
          content: [
            {
              type: "text" as const,
              text: `Deleted ${id}`,
            },
          ],
        };
      }

      // Model passed an unrecognized verb (e.g., "fetch", "get", "find")
      throw new Error(`Unknown action: ${action}`);
    }
  );
}
