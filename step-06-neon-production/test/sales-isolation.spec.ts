import {
  env,
  applyD1Migrations,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createFetchHandler } from "../src/index";
import {
  answerBusinessQuestion,
  compareDesigns,
  type QueryRunner,
} from "../src/db/sales-queries";
import {
  createPkcePair,
  dispatchWithEnv,
  extractCookies,
  provisionUserAndMcpToken,
} from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

function parseMcpResult(text: string): Record<string, unknown> {
  if (text.startsWith("event:") || text.includes("data:")) {
    const line = text.split("\n").find((l) => l.startsWith("data:"));
    if (!line) throw new Error(`Missing SSE data line: ${text}`);
    return JSON.parse(line.slice(5).trim()) as Record<string, unknown>;
  }
  return JSON.parse(text) as Record<string, unknown>;
}

describe("Step 05 Task D/E: Multi-Tenant Sales Isolation & Admin RBAC", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("isolates business queries across separate companies using only verified auth.orgId", async () => {
    const orgA = await provisionUserAndMcpToken(testEnv, { name: "Alpha Rep" });
    const orgB = await provisionUserAndMcpToken(testEnv, { name: "Beta Rep" });
    expect(orgA.orgId).not.toBe(orgB.orgId);

    const mockTenantRows: Record<string, Array<Record<string, unknown>>> = {
      [orgA.orgId]: [{ customer_name: "Karachi Foods", total_spend: "1200.00" }],
      [orgB.orgId]: [{ customer_name: "Beta Wholesale", total_spend: "450.00" }],
    };

    const runner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      if (sqlText === "BEGIN" || sqlText === "COMMIT" || sqlText === "ROLLBACK") {
        return [] as T[];
      }
      if (sqlText.includes("set_config('app.tenant_id'")) {
        expect(params[0]).toBeTruthy();
        return [] as T[];
      }
      expect(sqlText).toContain("org_id = $1");
      const boundOrgId = String(params[0] ?? "");
      return (mockTenantRows[boundOrgId] ?? []) as T[];
    };

    const app = createFetchHandler({ runSalesQuery: runner });

    // Call via custom app bound to our tenant-verifying runner
    const resA = await app.fetch(
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${orgA.accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "tenant-a",
          method: "tools/call",
          params: {
            name: "answer_business_question",
            arguments: { question: "best_customers" },
          },
        }),
      }),
      testEnv,
      { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext
    );
    const bodyA = parseMcpResult(await resA.text()) as {
      result: { structuredContent: { organizationId: string; rows: Array<{ customer_name: string }> } };
    };
    expect(bodyA.result.structuredContent.organizationId).toBe(orgA.orgId);
    expect(bodyA.result.structuredContent.rows[0].customer_name).toBe("Karachi Foods");

    const resB = await app.fetch(
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${orgB.accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "tenant-b",
          method: "tools/call",
          params: {
            name: "answer_business_question",
            arguments: { question: "best_customers" },
          },
        }),
      }),
      testEnv,
      { waitUntil() {}, passThroughOnException() {}, props: {} } as unknown as ExecutionContext
    );
    const bodyB = parseMcpResult(await resB.text()) as {
      result: { structuredContent: { organizationId: string; rows: Array<{ customer_name: string }> } };
    };
    expect(bodyB.result.structuredContent.organizationId).toBe(orgB.orgId);
    expect(bodyB.result.structuredContent.rows[0].customer_name).toBe("Beta Wholesale");
    expect(bodyB.result.structuredContent.rows[0].customer_name).not.toBe("Karachi Foods");
  });

  it("binds $1 = orgId across all compareDesigns queries and bounds limit cleanly in answerBusinessQuestion", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const spyRunner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      calls.push({ sql: sqlText, params });
      return [] as T[];
    };

    await answerBusinessQuestion(spyRunner, "org_isolated_1", "top_products", 999);
    expect(calls[0].params).toEqual(["org_isolated_1", 50]); // clamped to max 50

    await compareDesigns(spyRunner, "org_isolated_1", "customer_cities");
    expect(calls[1].params).toEqual(["org_isolated_1"]);
    expect(calls[2].params).toEqual(["org_isolated_1"]);
  });

  it("filters repeat_customers to fulfilled orders only while preserving org_id scoping", async () => {
    const captured: Array<{ sql: string; params: unknown[] }> = [];
    const spyRunner: QueryRunner = async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ) => {
      captured.push({ sql: sqlText, params });
      // Simulate realistic fulfilled-only vs cancelled order dataset aggregation
      const orders = [
        { org_id: "org_scoped_x", customer_id: "CUST-103", order_id: "ORD-1", status: "fulfilled", total: 285 },
        { org_id: "org_scoped_x", customer_id: "CUST-103", order_id: "ORD-2", status: "fulfilled", total: 435 },
        { org_id: "org_scoped_x", customer_id: "CUST-103", order_id: "ORD-3", status: "cancelled", total: 190 },
        { org_id: "org_other_y", customer_id: "CUST-999", order_id: "ORD-9", status: "fulfilled", total: 999 },
      ];
      const orgFilter = String(params[0] ?? "");
      const requiresFulfilled = /o\.status\s*=\s*'fulfilled'/i.test(sqlText);
      const filtered = orders.filter(
        (o) =>
          o.org_id === orgFilter && (!requiresFulfilled || o.status === "fulfilled")
      );
      const count = filtered.length;
      const spend = filtered.reduce((acc, o) => acc + o.total, 0).toFixed(2);
      return count >= 2
        ? ([{ customer_id: "CUST-103", order_count: count, total_spend: spend }] as unknown as T[])
        : ([] as T[]);
    };

    const repeatRes = await answerBusinessQuestion(
      spyRunner,
      "org_scoped_x",
      "repeat_customers",
      10
    );
    expect(captured[0].sql).toMatch(/WHERE\s+cu\.org_id\s*=\s*\$1/i);
    expect(captured[0].sql).toMatch(/AND\s+o\.status\s*=\s*'fulfilled'/i);
    expect(captured[0].params).toEqual(["org_scoped_x", 10]);
    expect(repeatRes.rows).toEqual([
      { customer_id: "CUST-103", order_count: 2, total_spend: "720.00" },
    ]);
  });

  it("enforces admin-only RBAC on list_company_members while returning 403 for members", async () => {
    const admin = await provisionUserAndMcpToken(testEnv, {
      name: "Boss Admin",
    });

    const memberEmail = `sales-member-${crypto.randomUUID()}@stockroom.test`;
    const memberSignup = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Sales Member",
          email: memberEmail,
          password: "MemberPassword123!",
        }),
      })
    );
    const memberJson = await memberSignup.json<{ user: { id: string } }>();
    const memberCookie = extractCookies(memberSignup);

    // Add second user into admin's company with role='member'
    await testEnv.AUTH_DB.prepare(
      `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt")
       VALUES (?, ?, ?, 'member', ?)`
    )
      .bind(
        crypto.randomUUID(),
        admin.orgId,
        memberJson.user.id,
        new Date().toISOString()
      )
      .run();

    // Admin succeeds
    const adminRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${admin.accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "admin-members",
          method: "tools/call",
          params: { name: "list_company_members", arguments: {} },
        }),
      })
    );
    const adminBody = parseMcpResult(await adminRes.text()) as {
      result: { isError?: boolean; structuredContent: { count: number } };
    };
    expect(adminBody.result.isError).toBeUndefined();
    expect(adminBody.result.structuredContent.count).toBe(2);

    // Member obtains token bound to admin.orgId -> gets 403 FORBIDDEN on list_company_members
    const regRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "Member Client",
          redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      })
    );
    const { client_id: clientId } = await regRes.json<{ client_id: string }>();
    const { verifier, challenge } = await createPkcePair();

    const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set(
      "redirect_uri",
      "https://claude.ai/api/mcp/auth_callback"
    );
    authUrl.searchParams.set("scope", "openid profile email sales:read");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("resource", "http://localhost/mcp");
    authUrl.searchParams.set("state", "member-rbac");

    await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/organization/set-active", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: memberCookie,
        },
        body: JSON.stringify({ organizationId: admin.orgId }),
      })
    );

    const authRes = await dispatchWithEnv(
      testEnv,
      new Request(authUrl.toString(), { headers: { Cookie: memberCookie } })
    );
    const nextLoc = new URL(authRes.headers.get("location")!, "http://localhost");
    let consentQuery = nextLoc.search.slice(1);
    if (nextLoc.pathname === "/select-organization") {
      const cont = await dispatchWithEnv(
        testEnv,
        new Request("http://localhost/api/auth/oauth2/continue", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost",
            Cookie: memberCookie,
          },
          body: JSON.stringify({ postLogin: true, oauth_query: consentQuery }),
        })
      );
      const contJson = await cont.json<{ url: string }>();
      consentQuery = new URL(contJson.url, "http://localhost").search.slice(1);
    }

    const consent = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: memberCookie,
        },
        body: JSON.stringify({ accept: true, oauth_query: consentQuery }),
      })
    );
    const consentJson = await consent.json<{ url: string }>();
    const code = new URL(consentJson.url).searchParams.get("code")!;

    const tokenRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: "https://claude.ai/api/mcp/auth_callback",
          client_id: clientId,
          code_verifier: verifier,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    const { access_token: memberToken } = await tokenRes.json<{
      access_token: string;
    }>();

    const memberRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${memberToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "member-forbidden",
          method: "tools/call",
          params: { name: "list_company_members", arguments: {} },
        }),
      })
    );
    const memberBody = parseMcpResult(await memberRes.text()) as {
      result: {
        isError: boolean;
        structuredContent: { error: string; status: number };
      };
    };
    expect(memberBody.result.isError).toBe(true);
    expect(memberBody.result.structuredContent.error).toBe("FORBIDDEN");
    expect(memberBody.result.structuredContent.status).toBe(403);
  });
});
