import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

describe("learn-mcp-step-01 stateless MCP server", () => {
  it("proves server is stateless under 20 concurrent requests", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User-${i + 1}`);

    const requests = names.map(async (name) => {
      const request = new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: `req-${name}`,
          method: "tools/call",
          params: {
            name: "greet",
            arguments: { name },
          },
        }),
      });

      const ctx = createExecutionContext();
      const response = await worker.fetch(request, env, ctx);
      await waitOnExecutionContext(ctx);

      const text = await response.text();
      expect(response.status).toBe(200);
      expect(text).toContain(name);
      expect(text).toContain(`Hello, ${name}!`);
    });

    await Promise.all(requests);
  });
});
