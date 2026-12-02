import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import worker, { type Env } from "../src/index";

export async function dispatchWithEnv(
  testEnv: Env,
  request: Request
): Promise<Response> {
  const ctx = createExecutionContext();
  const response = await worker.fetch(request, testEnv, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

export function extractCookies(response: Response): string {
  const headersWithGetSetCookie = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const rawCookies = headersWithGetSetCookie.getSetCookie
    ? headersWithGetSetCookie.getSetCookie()
    : [response.headers.get("set-cookie")].filter((v): v is string => Boolean(v));

  return rawCookies.map((c) => c.split(";")[0]).join("; ");
}

export async function createPkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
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

export interface ProvisionedUserToken {
  userId: string;
  orgId: string;
  accessToken: string;
  cookie: string;
  clientId: string;
}

/**
 * Signs up a fresh user, registers a DCR client, runs the OAuth 2.1 + PKCE
 * authorization + consent flow, and returns an access token bound to `/mcp`.
 */
export async function provisionUserAndMcpToken(
  testEnv: Env,
  options?: { name?: string; email?: string; password?: string }
): Promise<ProvisionedUserToken> {
  const name = options?.name ?? "Test Rep";
  const email =
    options?.email ?? `rep-${crypto.randomUUID()}@stockroom.test`;
  const password = options?.password ?? "StrongPassword123!";
  const redirectUri = "https://claude.ai/api/mcp/auth_callback";

  const regRes = await dispatchWithEnv(
    testEnv,
    new Request("http://localhost/api/auth/oauth2/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Test MCP Client",
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      }),
    })
  );
  if (regRes.status !== 201) {
    throw new Error(`DCR registration failed: ${regRes.status}`);
  }
  const { client_id: clientId } = await regRes.json<{ client_id: string }>();

  const signupRes = await dispatchWithEnv(
    testEnv,
    new Request("http://localhost/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost",
      },
      body: JSON.stringify({ name, email, password }),
    })
  );
  if (signupRes.status !== 200) {
    throw new Error(`Signup failed: ${signupRes.status}`);
  }
  const { user } = await signupRes.json<{ user: { id: string } }>();
  const cookie = extractCookies(signupRes);

  const memberRow = await testEnv.AUTH_DB.prepare(
    `SELECT "organizationId" FROM "member" WHERE "userId" = ? LIMIT 1`
  )
    .bind(user.id)
    .first<{ organizationId: string }>();

  if (!memberRow?.organizationId) {
    throw new Error("Expected personal company membership after signup.");
  }

  const { verifier, challenge } = await createPkcePair();
  const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid profile email notes:read notes:write");
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("resource", "http://localhost/mcp");
  authUrl.searchParams.set("state", `state-${crypto.randomUUID()}`);

  const authRes = await dispatchWithEnv(
    testEnv,
    new Request(authUrl.toString(), { headers: { Cookie: cookie } })
  );
  const consentLoc = new URL(
    authRes.headers.get("location")!,
    "http://localhost"
  );

  const consentRes = await dispatchWithEnv(
    testEnv,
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

  const tokenRes = await dispatchWithEnv(
    testEnv,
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
  if (tokenRes.status !== 200) {
    throw new Error(`Token exchange failed: ${tokenRes.status}`);
  }
  const { access_token: accessToken } = await tokenRes.json<{
    access_token: string;
  }>();

  return {
    userId: user.id,
    orgId: memberRow.organizationId,
    accessToken,
    cookie,
    clientId,
  };
}
