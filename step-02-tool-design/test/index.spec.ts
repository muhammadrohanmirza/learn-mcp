import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { describe, it, expect, beforeEach } from "vitest";
import worker from "../src/index";

// Helper function to dispatch JSON-RPC MCP requests to worker
async function callMcp(body: Record<string, unknown>) {
  const request = new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Host: "localhost",
    },
    body: JSON.stringify(body),
  });

  const ctx = createExecutionContext();
  const response = await worker.fetch(request, env, ctx);
  await waitOnExecutionContext(ctx);

  const text = await response.text();
  expect(response.status).toBe(200);

  // Parse SSE response or plain JSON-RPC response
  // When Streamable HTTP returns SSE text/event-stream, parse "data: ..." lines
  if (text.startsWith("event:") || text.includes("data:")) {
    const dataLine = text
      .split("\n")
      .find((line) => line.startsWith("data:"));
    if (!dataLine) {
      throw new Error(`SSE response did not contain data line: ${text}`);
    }
    return JSON.parse(dataLine.slice(5).trim());
  }

  return JSON.parse(text);
}

describe("learn-mcp-step-02: Tool Design & Workers KV Notes Server", () => {
  it("serves health / info metadata at GET /", async () => {
    const request = new Request("http://localhost/");
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
    const data = await response.json<{ server: string; tools: string[] }>();
    expect(data.server).toBe("learn-mcp-step-02");
    expect(data.tools).toEqual([
      "list_notes",
      "get_note",
      "create_note",
      "delete_note",
    ]);
  });

  it("lists all 4 tools with correct annotations and schema descriptions", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-list-tools",
      method: "tools/list",
      params: {},
    });

    expect(res.error).toBeUndefined();
    expect(res.result).toBeDefined();
    const tools: Array<{
      name: string;
      description?: string;
      annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
    }> = res.result.tools;

    const toolNames = tools.map((t) => t.name);
    expect(toolNames).toContain("list_notes");
    expect(toolNames).toContain("get_note");
    expect(toolNames).toContain("create_note");
    expect(toolNames).toContain("delete_note");

    const listTool = tools.find((t) => t.name === "list_notes");
    expect(listTool?.annotations?.readOnlyHint).toBe(true);

    const getTool = tools.find((t) => t.name === "get_note");
    expect(getTool?.annotations?.readOnlyHint).toBe(true);

    const deleteTool = tools.find((t) => t.name === "delete_note");
    expect(deleteTool?.annotations?.destructiveHint).toBe(true);
  });

  it("completes full CRUD lifecycle in Workers KV with structuredContent", async () => {
    // 1. Create a note
    const createRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-create-1",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "Ali at Karachi Foods",
          content: "Called Ali at Karachi Foods, wants a price list on Friday.",
        },
      },
    });

    expect(createRes.error).toBeUndefined();
    expect(createRes.result.isError).toBeFalsy();
    const note = createRes.result.structuredContent.note;
    expect(note.id).toBeDefined();
    expect(note.title).toBe("Ali at Karachi Foods");
    expect(note.content).toContain("price list on Friday");
    expect(createRes.result.content[0].text).toContain("Note created successfully");

    const noteId = note.id;

    // 2. List notes and verify created note is included
    const listRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-list-1",
      method: "tools/call",
      params: {
        name: "list_notes",
        arguments: {
          prefix: "Karachi",
        },
      },
    });

    expect(listRes.error).toBeUndefined();
    expect(listRes.result.isError).toBeFalsy();
    const notes = listRes.result.structuredContent.notes;
    expect(notes.some((n: { id: string }) => n.id === noteId)).toBe(true);
    expect(listRes.result.content[0].text).toContain("Ali at Karachi Foods");

    // 3. Get note by ID
    const getRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-get-1",
      method: "tools/call",
      params: {
        name: "get_note",
        arguments: {
          id: noteId,
        },
      },
    });

    expect(getRes.error).toBeUndefined();
    expect(getRes.result.isError).toBeFalsy();
    expect(getRes.result.structuredContent.note.id).toBe(noteId);
    expect(getRes.result.structuredContent.note.content).toContain("wants a price list on Friday");
    expect(getRes.result.content[0].text).toContain("Sales Note [");

    // 4. Delete the note
    const deleteRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-delete-1",
      method: "tools/call",
      params: {
        name: "delete_note",
        arguments: {
          id: noteId,
        },
      },
    });

    expect(deleteRes.error).toBeUndefined();
    expect(deleteRes.result.isError).toBeFalsy();
    expect(deleteRes.result.structuredContent.deleted).toBe(true);
    expect(deleteRes.result.content[0].text).toContain("permanently deleted");

    // 5. Verify get_note now returns recoverable error
    const getDeletedRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-get-deleted",
      method: "tools/call",
      params: {
        name: "get_note",
        arguments: {
          id: noteId,
        },
      },
    });

    expect(getDeletedRes.result.isError).toBe(true);
    expect(getDeletedRes.result.content[0].text).toContain("was not found");
    expect(getDeletedRes.result.structuredContent.error).toBe("NOT_FOUND");
  });

  it("returns recoverable errors for non-existent note deletion", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-delete-nonexistent",
      method: "tools/call",
      params: {
        name: "delete_note",
        arguments: {
          id: "non-existent-uuid-9999",
        },
      },
    });

    expect(res.result.isError).toBe(true);
    expect(res.result.content[0].text).toContain("Cannot delete: note with ID 'non-existent-uuid-9999' was not found");
    expect(res.result.structuredContent.error).toBe("NOT_FOUND");
  });

  it("handles input validation errors with clear feedback", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-invalid-input",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "", // empty title violates z.string().min(1)
          content: "Valid content",
        },
      },
    });

    // In MCP SDK, schema validation errors are returned with isError: true or jsonrpc error
    if (res.result) {
      expect(res.result.isError).toBe(true);
      expect(res.result.content[0].text).toBeDefined();
    } else {
      expect(res.error).toBeDefined();
    }
  });

  it("proves stateless execution under 20 concurrent requests without data leakage", async () => {
    const indices = Array.from({ length: 20 }, (_, i) => i + 1);

    const requests = indices.map(async (i) => {
      const title = `Concurrent Customer ${i}`;
      const content = `Meeting notes for customer ${i} regarding Q4 supply chain orders.`;

      const createRes = await callMcp({
        jsonrpc: "2.0",
        id: `concurrent-create-${i}`,
        method: "tools/call",
        params: {
          name: "create_note",
          arguments: { title, content },
        },
      });

      expect(createRes.error).toBeUndefined();
      const noteId = createRes.result.structuredContent.note.id;

      const getRes = await callMcp({
        jsonrpc: "2.0",
        id: `concurrent-get-${i}`,
        method: "tools/call",
        params: {
          name: "get_note",
          arguments: { id: noteId },
        },
      });

      expect(getRes.result.isError).toBeFalsy();
      expect(getRes.result.structuredContent.note.title).toBe(title);
      expect(getRes.result.structuredContent.note.content).toBe(content);
    });

    await Promise.all(requests);
  });
});
