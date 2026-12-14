import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import worker from "../src/index";
import { provisionUserAndMcpToken } from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

async function dispatch(request: Request): Promise<Response> {
  const ctx = createExecutionContext();
  const response = await worker.fetch(request, testEnv, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

function extractCookies(response: Response): string {
  const headersWithGetSetCookie = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const rawCookies = headersWithGetSetCookie.getSetCookie
    ? headersWithGetSetCookie.getSetCookie()
    : [response.headers.get("set-cookie")].filter((v): v is string => Boolean(v));

  return rawCookies.map((c) => c.split(";")[0]).join("; ");
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return { verifier, challenge };
}

function decodeJwtPayload(jwt: string): Record<string, unknown> {
  return JSON.parse(
    atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
  ) as Record<string, unknown>;
}

async function registerDcrClient(redirectUri: string): Promise<string> {
  const regRes = await dispatch(
    new Request("http://localhost/api/auth/oauth2/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Org Test Client",
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      }),
    })
  );
  expect(regRes.status).toBe(201);
  const client = await regRes.json<{ client_id: string }>();
  return client.client_id;
}

describe("Phase 4: Companies, Roles & Multi-Company OAuth Selection", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("auto-creates a personal company with admin role on first signup and sets activeOrganizationId", async () => {
    const email = `founder-${crypto.randomUUID()}@stockroom.test`;
    const password = "FounderPassword123!";

    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Amina Khan",
          email,
          password,
        }),
      })
    );
    expect(signupRes.status).toBe(200);
    const cookie = extractCookies(signupRes);
    const { user } = await signupRes.json<{ user: { id: string } }>();

    const membership = await testEnv.AUTH_DB.prepare(
      `SELECT m."organizationId" AS orgId, m."role" AS role, o."name" AS name
       FROM "member" m
       INNER JOIN "organization" o ON o."id" = m."organizationId"
       WHERE m."userId" = ?`
    )
      .bind(user.id)
      .first<{ orgId: string; role: string; name: string }>();

    expect(membership).toBeTruthy();
    expect(membership?.role).toBe("admin");
    expect(membership?.name).toBe("Amina Khan's Company");

    // Verify session has activeOrganizationId populated automatically
    const sessionRes = await dispatch(
      new Request("http://localhost/api/auth/get-session", {
        headers: { Cookie: cookie },
      })
    );
    expect(sessionRes.status).toBe(200);
    const sessionData = await sessionRes.json<{
      session: { activeOrganizationId?: string };
    }>();
    expect(sessionData.session.activeOrganizationId).toBe(membership?.orgId);
  });

  it("embeds org_id into OAuth JWT access token for a single-company user without extra selection step", async () => {
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const clientId = await registerDcrClient(redirectUri);

    const email = `single-org-${crypto.randomUUID()}@stockroom.test`;
    const password = "SingleOrgPassword123!";
    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ name: "Single Org User", email, password }),
      })
    );
    expect(signupRes.status).toBe(200);
    const { user } = await signupRes.json<{ user: { id: string } }>();
    const cookie = extractCookies(signupRes);

    const orgRow = await testEnv.AUTH_DB.prepare(
      `SELECT "organizationId" FROM "member" WHERE "userId" = ?`
    )
      .bind(user.id)
      .first<{ organizationId: string }>();
    expect(orgRow?.organizationId).toBeTruthy();

    const { verifier, challenge } = await createPkcePair();
    const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", "openid profile email sales:read");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("resource", "http://localhost/mcp");
    authUrl.searchParams.set("state", "single-org-state");

    const authRes = await dispatch(
      new Request(authUrl.toString(), { headers: { Cookie: cookie } })
    );
    expect(authRes.status).toBe(302);
    const consentLoc = new URL(
      authRes.headers.get("location")!,
      "http://localhost"
    );
    expect(consentLoc.pathname).toBe("/consent");

    const consentRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({
          accept: true,
          oauth_query: consentLoc.search.slice(1),
        }),
      })
    );
    expect(consentRes.status).toBe(200);
    const consentJson = await consentRes.json<{ url: string }>();
    const code = new URL(consentJson.url).searchParams.get("code")!;

    const tokenRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          code_verifier: verifier,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    expect(tokenRes.status).toBe(200);
    const { access_token } = await tokenRes.json<{ access_token: string }>();
    const claims = decodeJwtPayload(access_token);
    expect(claims.sub).toBe(user.id);
    expect(claims.org_id).toBe(orgRow!.organizationId);
  });

  it("prompts multi-company user at /select-organization and binds chosen company org_id into JWT", async () => {
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const clientId = await registerDcrClient(redirectUri);

    // 1. User A signs up -> gets personal Company A as admin
    const email = `multi-org-${crypto.randomUUID()}@stockroom.test`;
    const password = "MultiOrgPassword123!";
    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ name: "Bilal Traders", email, password }),
      })
    );
    expect(signupRes.status).toBe(200);
    const { user } = await signupRes.json<{ user: { id: string } }>();
    const cookie = extractCookies(signupRes);

    const companyA = await testEnv.AUTH_DB.prepare(
      `SELECT "organizationId" FROM "member" WHERE "userId" = ?`
    )
      .bind(user.id)
      .first<{ organizationId: string }>();
    expect(companyA?.organizationId).toBeTruthy();

    // 2. Add user to Company B with "member" role
    const companyBId = crypto.randomUUID();
    const now = new Date().toISOString();
    await testEnv.AUTH_DB.batch([
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "organization" ("id", "name", "slug", "createdAt") VALUES (?, ?, ?, ?)`
      ).bind(companyBId, "Karachi Wholesale", `karachi-${companyBId.slice(0, 6)}`, now),
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), companyBId, user.id, "member", now),
    ]);

    // 3. Start OAuth authorize -> should redirect to /select-organization
    const { verifier, challenge } = await createPkcePair();
    const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", "openid profile email sales:read");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("resource", "http://localhost/mcp");
    authUrl.searchParams.set("state", "multi-org-state");

    const authRes = await dispatch(
      new Request(authUrl.toString(), { headers: { Cookie: cookie } })
    );
    expect(authRes.status).toBe(302);
    const selectUrl = new URL(
      authRes.headers.get("location")!,
      "http://localhost"
    );
    expect(selectUrl.pathname).toBe("/select-organization");

    // 4. Verify /select-organization page lists both companies with roles
    const selectPageRes = await dispatch(
      new Request(selectUrl.toString(), { headers: { Cookie: cookie } })
    );
    expect(selectPageRes.status).toBe(200);
    const selectHtml = await selectPageRes.text();
    expect(selectHtml).toContain("Bilal Traders&#39;s Company");
    expect(selectHtml).toContain("Karachi Wholesale");
    expect(selectHtml).toContain("admin");
    expect(selectHtml).toContain("member");

    // 5. User selects Company B -> set-active + oauth2/continue
    const setActiveRes = await dispatch(
      new Request("http://localhost/api/auth/organization/set-active", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({ organizationId: companyBId }),
      })
    );
    expect(setActiveRes.status).toBe(200);

    const contRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/continue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({
          postLogin: true,
          oauth_query: selectUrl.search.slice(1),
        }),
      })
    );
    expect(contRes.status).toBe(200);
    const contJson = await contRes.json<{ redirect: boolean; url: string }>();
    expect(contJson.redirect).toBe(true);
    const consentUrl = new URL(contJson.url, "http://localhost");
    expect(consentUrl.pathname).toBe("/consent");

    // Verify /consent displays the selected company & role
    const consentPageRes = await dispatch(
      new Request(consentUrl.toString(), { headers: { Cookie: cookie } })
    );
    expect(consentPageRes.status).toBe(200);
    const consentHtml = await consentPageRes.text();
    expect(consentHtml).toContain("Karachi Wholesale");
    expect(consentHtml).toContain("member");

    // 6. Approve consent & exchange code -> JWT must carry Company B's org_id
    const consentPostRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({
          accept: true,
          oauth_query: consentUrl.search.slice(1),
        }),
      })
    );
    expect(consentPostRes.status).toBe(200);
    const consentPostJson = await consentPostRes.json<{ url: string }>();
    const code = new URL(consentPostJson.url).searchParams.get("code")!;

    const tokenRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          code_verifier: verifier,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    expect(tokenRes.status).toBe(200);
    const { access_token } = await tokenRes.json<{ access_token: string }>();
    const claims = decodeJwtPayload(access_token);
    expect(claims.org_id).toBe(companyBId);
    expect(claims.org_id).not.toBe(companyA!.organizationId);
  });

  it("blocks token issuance if user membership is removed before token exchange", async () => {
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const clientId = await registerDcrClient(redirectUri);

    const email = `removed-${crypto.randomUUID()}@stockroom.test`;
    const password = "RemovedPassword123!";
    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ name: "Soon Removed", email, password }),
      })
    );
    expect(signupRes.status).toBe(200);
    const { user } = await signupRes.json<{ user: { id: string } }>();
    const cookie = extractCookies(signupRes);

    const { verifier, challenge } = await createPkcePair();
    const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", "openid profile email sales:read");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("resource", "http://localhost/mcp");
    authUrl.searchParams.set("state", "removed-state");

    const authRes = await dispatch(
      new Request(authUrl.toString(), { headers: { Cookie: cookie } })
    );
    const consentLoc = new URL(
      authRes.headers.get("location")!,
      "http://localhost"
    );
    const consentRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({
          accept: true,
          oauth_query: consentLoc.search.slice(1),
        }),
      })
    );
    const consentJson = await consentRes.json<{ url: string }>();
    const code = new URL(consentJson.url).searchParams.get("code")!;

    // Remove the user from all companies before exchanging the authorization code
    await testEnv.AUTH_DB.prepare(`DELETE FROM "member" WHERE "userId" = ?`)
      .bind(user.id)
      .run();

    const tokenRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          code_verifier: verifier,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    expect(tokenRes.status).toBeGreaterThanOrEqual(400);
  });

  it("never exposes userId, orgId, or role as tool input arguments", async () => {
    const { accessToken } = await provisionUserAndMcpToken(testEnv);
    const res = await dispatch(
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "check-tool-schemas",
          method: "tools/list",
          params: {},
        }),
      })
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
    const parsed = dataLine
      ? JSON.parse(dataLine.slice(5).trim())
      : JSON.parse(text);

    for (const tool of parsed.result.tools as Array<{
      name: string;
      inputSchema?: { properties?: Record<string, unknown> };
    }>) {
      const props = Object.keys(tool.inputSchema?.properties ?? {});
      expect(props).not.toContain("userId");
      expect(props).not.toContain("user_id");
      expect(props).not.toContain("orgId");
      expect(props).not.toContain("org_id");
      expect(props).not.toContain("organizationId");
      if (tool.name !== "invite_member") {
        expect(props).not.toContain("role");
      }
    }
  });
});
