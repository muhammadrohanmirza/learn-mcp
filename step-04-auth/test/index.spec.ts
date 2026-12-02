import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, it, expect } from "vitest";
import worker from "../src/index";
import { provisionUserAndMcpToken } from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

let authBearerToken = "";

// Helper function to dispatch authenticated JSON-RPC MCP requests to worker
async function callMcp(body: Record<string, unknown>) {
  const request = new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${authBearerToken}`,
      Host: "localhost",
    },
    body: JSON.stringify(body),
  });

  const ctx = createExecutionContext();
  const response = await worker.fetch(request, testEnv, ctx);
  await waitOnExecutionContext(ctx);

  const text = await response.text();
  expect(response.status).toBe(200);

  // Parse SSE response or plain JSON-RPC response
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

describe("learn-mcp-step-04: Tools, Resources, and Prompts Server", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
    const provisioned = await provisionUserAndMcpToken(testEnv);
    authBearerToken = provisioned.accessToken;
  });
  // =========================================================================
  // Health & Info Endpoint
  // =========================================================================
  it("serves health / info metadata at GET / reporting all three primitives", async () => {
    const request = new Request("http://localhost/");
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
    const data = await response.json<{
      server: string;
      primitives: { tools: string[]; resources: string[]; prompts: string[] };
    }>();
    expect(data.server).toBe("learn-mcp-step-04");
    expect(data.primitives.tools).toEqual([
      "list_notes",
      "get_note",
      "create_note",
      "delete_note",
      "list_company_members",
    ]);
    expect(data.primitives.resources).toEqual(["note://{id}"]);
    expect(data.primitives.prompts).toEqual(["summarize_notes"]);
  });

  // =========================================================================
  // 1. Tools Tests (Preserving all original Tool behaviors)
  // =========================================================================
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

  // =========================================================================
  // 2. Resources Tests (Template, Listing, Reading, Missing Error)
  // =========================================================================
  it("lists resource templates including note://{id}", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-list-resource-templates",
      method: "resources/templates/list",
      params: {},
    });

    expect(res.error).toBeUndefined();
    expect(res.result).toBeDefined();
    const templates = res.result.resourceTemplates as Array<{
      name: string;
      uriTemplate: string;
      description?: string;
    }>;

    expect(templates.some((t) => t.uriTemplate === "note://{id}")).toBe(true);
  });

  it("publishes notes as resources and supports resources/list and resources/read", async () => {
    // 1. Create a note to be read as a resource
    const createRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-resource-create",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "Resource Test Note",
          content: "Resource body content to verify note:// URI reading.",
        },
      },
    });

    expect(createRes.error).toBeUndefined();
    const noteId = createRes.result.structuredContent.note.id;
    const expectedUri = `note://${noteId}`;

    // 2. Call resources/list and verify note appears
    const listRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-resources-list",
      method: "resources/list",
      params: {},
    });

    expect(listRes.error).toBeUndefined();
    const resources = listRes.result.resources as Array<{
      uri: string;
      name: string;
      mimeType?: string;
    }>;
    expect(resources.some((r) => r.uri === expectedUri)).toBe(true);

    // 3. Call resources/read on the note URI
    const readRes = await callMcp({
      jsonrpc: "2.0",
      id: "req-resources-read",
      method: "resources/read",
      params: {
        uri: expectedUri,
      },
    });

    expect(readRes.error).toBeUndefined();
    expect(readRes.result.contents).toBeDefined();
    expect(readRes.result.contents.length).toBeGreaterThan(0);
    const content = readRes.result.contents[0];
    expect(content.uri).toBe(expectedUri);
    expect(content.text).toContain("Resource Test Note");
    expect(content.text).toContain("Resource body content to verify note:// URI reading.");
  });

  it("returns proper MCP error when reading nonexistent resource URI", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-resource-read-missing",
      method: "resources/read",
      params: {
        uri: "note://nonexistent-resource-id-9999",
      },
    });

    expect(res.error).toBeDefined();
    expect(res.error.code).toBe(-32602); // InvalidParams error code
    expect(res.error.message).toContain("nonexistent-resource-id-9999");
  });

  // =========================================================================
  // 3. Prompts Tests (Listing, Execution without Tag, Execution with Tag)
  // =========================================================================
  it("lists prompts including summarize_notes with optional tag argument", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-prompts-list",
      method: "prompts/list",
      params: {},
    });

    expect(res.error).toBeUndefined();
    const prompts = res.result.prompts as Array<{
      name: string;
      description?: string;
      arguments?: Array<{ name: string; required?: boolean }>;
    }>;

    const summarizePrompt = prompts.find((p) => p.name === "summarize_notes");
    expect(summarizePrompt).toBeDefined();
    expect(summarizePrompt?.arguments?.some((arg) => arg.name === "tag")).toBe(true);
  });

  it("executes summarize_notes prompt without tag argument", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-prompt-get-default",
      method: "prompts/get",
      params: {
        name: "summarize_notes",
        arguments: {},
      },
    });

    expect(res.error).toBeUndefined();
    expect(res.result.messages).toBeDefined();
    expect(res.result.messages.length).toBe(1);

    const message = res.result.messages[0];
    expect(message.role).toBe("user");
    expect(message.content.text).toContain("Review all available account notes across all customer accounts.");
    expect(message.content.text).toContain("Key Customer Commitments");
    expect(message.content.text).toContain("Commercial Risks & Deal Blockers");
  });

  it("executes summarize_notes prompt with specific tag argument", async () => {
    const res = await callMcp({
      jsonrpc: "2.0",
      id: "req-prompt-get-tag",
      method: "prompts/get",
      params: {
        name: "summarize_notes",
        arguments: {
          tag: "Karachi Foods",
        },
      },
    });

    expect(res.error).toBeUndefined();
    const message = res.result.messages[0];
    expect(message.role).toBe("user");
    expect(message.content.text).toContain('Focus specifically on account notes associated with or referencing "Karachi Foods".');
    expect(message.content.text).toContain("Key Customer Commitments");
    expect(message.content.text).toContain("Commercial Risks & Deal Blockers");
  });
});
