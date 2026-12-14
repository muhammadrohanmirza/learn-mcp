import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import worker from "../src/index";
import {
  buildSignedOAuthQuery,
  renderConsentPage,
  renderSelectOrganizationPage,
  renderSignInPage,
} from "../src/auth-pages";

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

describe("Phase 3: Better Auth + D1 + OAuth 2.1 Discovery & Flows", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("serves RFC 9728 Protected Resource Metadata with CORS headers", async () => {
    const res = await dispatch(
      new Request("http://localhost/.well-known/oauth-protected-resource")
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");

    const data = await res.json<{
      resource: string;
      authorization_servers: string[];
      bearer_methods_supported: string[];
      scopes_supported?: string[];
    }>();
    expect(data.resource).toBe("http://localhost/mcp");
    expect(data.authorization_servers).toContain("http://localhost/api/auth");
    expect(data.bearer_methods_supported).toContain("header");

    const pathRes = await dispatch(
      new Request("http://localhost/.well-known/oauth-protected-resource/mcp")
    );
    expect(pathRes.status).toBe(200);
  });

  it("serves RFC 8414 Authorization Server Metadata advertising CIMD, S256 PKCE, and DCR fallback", async () => {
    const rootRes = await dispatch(
      new Request("http://localhost/.well-known/oauth-authorization-server")
    );
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers.get("access-control-allow-origin")).toBe("*");

    const meta = await rootRes.json<{
      issuer: string;
      authorization_endpoint: string;
      token_endpoint: string;
      jwks_uri: string;
      registration_endpoint?: string;
      code_challenge_methods_supported: string[];
      client_id_metadata_document_supported?: boolean;
    }>();
    expect(meta.issuer).toBe("http://localhost/api/auth");
    expect(meta.authorization_endpoint).toBe(
      "http://localhost/api/auth/oauth2/authorize"
    );
    expect(meta.token_endpoint).toBe("http://localhost/api/auth/oauth2/token");
    expect(meta.jwks_uri).toBe("http://localhost/api/auth/jwks");
    expect(meta.code_challenge_methods_supported).toContain("S256");
    expect(meta.client_id_metadata_document_supported).toBe(true);
    expect(meta.registration_endpoint).toBe(
      "http://localhost/api/auth/oauth2/register"
    );

    const issuerPathRes = await dispatch(
      new Request("http://localhost/.well-known/oauth-authorization-server/api/auth")
    );
    expect(issuerPathRes.status).toBe(200);
  });

  it("renders hardened /sign-in and /consent HTML pages", async () => {
    const signInRes = await dispatch(
      new Request("http://localhost/sign-in?client_id=test-client")
    );
    expect(signInRes.status).toBe(200);
    expect(signInRes.headers.get("content-type")).toContain("text/html");
    expect(signInRes.headers.get("x-frame-options")).toBe("DENY");
    expect(signInRes.headers.get("cache-control")).toBe("no-store");
    const signInHtml = await signInRes.text();
    expect(signInHtml).toContain("/api/auth/sign-in/email");
    expect(signInHtml).toContain("/api/auth/sign-up/email");

    const consentRes = await dispatch(
      new Request(
        "http://localhost/consent?client_id=%3Cscript%3E&scope=openid+sales%3Aread"
      )
    );
    expect(consentRes.status).toBe(200);
    const consentHtml = await consentRes.text();
    expect(consentHtml).not.toContain("<script></div>");
    expect(consentHtml).toContain("&lt;script&gt;");
    expect(consentHtml).toContain("/api/auth/oauth2/consent");
  });

  it("supports email/password signup and sign-in persisted in D1", async () => {
    const email = `signup-${crypto.randomUUID()}@stockroom.test`;
    const password = "StrongPassword123!";

    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Rohan Mirza",
          email,
          password,
        }),
      })
    );
    expect(signupRes.status).toBe(200);
    const signupBody = await signupRes.json<{
      user: { id: string; email: string; name: string };
    }>();
    expect(signupBody.user.email).toBe(email);

    const signinRes = await dispatch(
      new Request("http://localhost/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ email, password }),
      })
    );
    expect(signinRes.status).toBe(200);
    const cookie = extractCookies(signinRes);
    expect(cookie).toContain("better-auth.session_token");
  });

  it("completes full OAuth 2.1 Authorization Code + PKCE flow via DCR fallback and issues resource-bound JWT", async () => {
    // 1. Register a public MCP client via DCR fallback
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const regRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "Claude Test Client",
          redirect_uris: [redirectUri],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      })
    );
    expect(regRes.status).toBe(201);
    const client = await regRes.json<{ client_id: string }>();
    expect(client.client_id).toBeTruthy();

    // 2. Sign up a user first (unauthenticated session)
    const email = `oauth-${crypto.randomUUID()}@stockroom.test`;
    const password = "OAuthPassword123!";
    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ name: "OAuth Tester", email, password }),
      })
    );
    expect(signupRes.status).toBe(200);

    // 3. Start /oauth2/authorize without session -> redirects to /sign-in with signed oauth_query
    const { verifier, challenge } = await createPkcePair();
    const state = "csrf-state-123";
    const authorizeUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", client.client_id);
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("scope", "openid profile email sales:read");
    authorizeUrl.searchParams.set("code_challenge", challenge);
    authorizeUrl.searchParams.set("code_challenge_method", "S256");
    authorizeUrl.searchParams.set("resource", "http://localhost/mcp");
    authorizeUrl.searchParams.set("state", state);

    const authStartRes = await dispatch(new Request(authorizeUrl.toString()));
    expect(authStartRes.status).toBe(302);
    const loginLocation = authStartRes.headers.get("location");
    expect(loginLocation).toBeTruthy();
    const loginUrl = new URL(loginLocation!, "http://localhost");
    expect(loginUrl.pathname).toBe("/sign-in");
    const signedQueryForLogin = loginUrl.search.slice(1);

    // 4. Sign in with oauth_query -> resumes authorize and returns redirect to /consent
    const loginPostRes = await dispatch(
      new Request("http://localhost/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          email,
          password,
          oauth_query: signedQueryForLogin,
        }),
      })
    );
    expect(loginPostRes.status).toBe(200);
    const cookie = extractCookies(loginPostRes);
    const loginPostJson = await loginPostRes.json<{
      redirect?: boolean;
      url?: string;
    }>();
    expect(loginPostJson.redirect).toBe(true);
    expect(loginPostJson.url).toBeTruthy();

    const consentUrl = new URL(loginPostJson.url!, "http://localhost");
    expect(consentUrl.pathname).toBe("/consent");
    const signedQueryForConsent = consentUrl.search.slice(1);

    // 5. Submit consent -> returns callback URL with authorization code + state + iss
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
          oauth_query: signedQueryForConsent,
        }),
      })
    );
    expect(consentPostRes.status).toBe(200);
    const consentJson = await consentPostRes.json<{
      redirect: boolean;
      url: string;
    }>();
    expect(consentJson.redirect).toBe(true);

    const callbackUrl = new URL(consentJson.url);
    expect(`${callbackUrl.origin}${callbackUrl.pathname}`).toBe(redirectUri);
    expect(callbackUrl.searchParams.get("state")).toBe(state);
    expect(callbackUrl.searchParams.get("iss")).toBe("http://localhost/api/auth");
    const code = callbackUrl.searchParams.get("code");
    expect(code).toBeTruthy();

    // 6. Exchange code + PKCE verifier at /api/auth/oauth2/token
    const tokenParams = new URLSearchParams({
      grant_type: "authorization_code",
      code: code!,
      redirect_uri: redirectUri,
      client_id: client.client_id,
      code_verifier: verifier,
      resource: "http://localhost/mcp",
    });

    const tokenRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: tokenParams.toString(),
      })
    );
    expect(tokenRes.status).toBe(200);
    const tokenJson = await tokenRes.json<{
      access_token: string;
      token_type: string;
      scope: string;
    }>();
    expect(tokenJson.token_type.toLowerCase()).toBe("bearer");
    expect(tokenJson.access_token.split(".").length).toBe(3);

    // Decode JWT payload to verify issuer & RFC 8707 audience
    const payloadJson = JSON.parse(
      atob(tokenJson.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    ) as { iss: string; aud: string | string[]; sub: string; azp: string };
    expect(payloadJson.iss).toBe("http://localhost/api/auth");
    const audiences = Array.isArray(payloadJson.aud)
      ? payloadJson.aud
      : [payloadJson.aud];
    expect(audiences).toContain("http://localhost/mcp");
    expect(payloadJson.azp).toBe(client.client_id);

    // 7. Verify JWKS endpoint publishes public key
    const jwksRes = await dispatch(new Request("http://localhost/api/auth/jwks"));
    expect(jwksRes.status).toBe(200);
    const jwks = await jwksRes.json<{ keys: Array<{ kid: string }> }>();
    expect(jwks.keys.length).toBeGreaterThan(0);
  });

  it("ignores unsigned tracking parameters like ?utm_source=chatgpt.com across all auth pages", async () => {
    expect(buildSignedOAuthQuery("")).toBe("");
    expect(buildSignedOAuthQuery("?utm_source=chatgpt.com")).toBe("");
    expect(buildSignedOAuthQuery("?client_id=fake&utm_source=chatgpt.com")).toBe("");
    expect(buildSignedOAuthQuery("?sig=only-sig&utm_source=chatgpt.com")).toBe("");
    expect(buildSignedOAuthQuery("?ba_param=client_id&client_id=abc")).toBe("");

    const signInHtml = await renderSignInPage(
      new URL("http://localhost/sign-in?utm_source=chatgpt.com")
    ).text();
    const selectOrgHtml = await renderSelectOrganizationPage([
      {
        organizationId: "org-1",
        organizationName: "Test Co",
        organizationSlug: "test-co",
        role: "admin",
      },
    ]).text();
    const consentHtml = await renderConsentPage(
      new URL("http://localhost/consent?utm_source=chatgpt.com")
    ).text();

    for (const html of [signInHtml, selectOrgHtml, consentHtml]) {
      expect(html).toContain("function buildSignedOAuthQuery(");
      expect(html).toContain("buildSignedOAuthQuery(window.location.search)");
      expect(html).not.toContain("window.location.search.slice(1)");
    }
    expect(signInHtml).toContain("Sign in or create your Stockroom AI account.");

    // Guardrail check: forwarding raw unsigned tracking query triggers Better Auth invalid_signature,
    // while omitting oauth_query (as buildSignedOAuthQuery now does) allows normal signup.
    const rawTrackingSignupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Tracking Fail Check",
          email: `tracking-fail-${crypto.randomUUID()}@stockroom.test`,
          password: "StrongPassword123!",
          oauth_query: "utm_source=chatgpt.com",
        }),
      })
    );
    expect(rawTrackingSignupRes.status).toBe(400);
    const failBody = await rawTrackingSignupRes.json<{ error?: string }>();
    expect(failBody.error).toBe("invalid_signature");

    const filteredOAuthQuery = buildSignedOAuthQuery("?utm_source=chatgpt.com");
    const cleanPayload: Record<string, string> = {
      name: "Clean Tracking Signup",
      email: `clean-utm-${crypto.randomUUID()}@stockroom.test`,
      password: "StrongPassword123!",
    };
    if (filteredOAuthQuery) {
      cleanPayload.oauth_query = filteredOAuthQuery;
    }
    const cleanSignupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify(cleanPayload),
      })
    );
    expect(cleanSignupRes.status).toBe(200);
  });

  it("strips extra tracking parameters from legitimate signed OAuth queries across sign-in, org selection, and consent", async () => {
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const regRes = await dispatch(
      new Request("http://localhost/api/auth/oauth2/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "UTM Polluted Signed Query Test",
          redirect_uris: [redirectUri],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      })
    );
    expect(regRes.status).toBe(201);
    const client = await regRes.json<{ client_id: string }>();

    const { challenge } = await createPkcePair();
    const state = "utm-signed-state";
    const authorizeUrl = new URL("http://localhost/api/auth/oauth2/authorize");
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", client.client_id);
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("scope", "openid profile email sales:read");
    authorizeUrl.searchParams.set("code_challenge", challenge);
    authorizeUrl.searchParams.set("code_challenge_method", "S256");
    authorizeUrl.searchParams.set("resource", "http://localhost/mcp");
    authorizeUrl.searchParams.set("state", state);

    // 1. Start /oauth2/authorize unauthenticated -> redirects to signed /sign-in?...
    const authStartRes = await dispatch(new Request(authorizeUrl.toString()));
    expect(authStartRes.status).toBe(302);
    const loginUrl = new URL(authStartRes.headers.get("location")!, "http://localhost");
    expect(loginUrl.pathname).toBe("/sign-in");
    expect(loginUrl.searchParams.has("sig")).toBe(true);
    expect(loginUrl.searchParams.getAll("ba_param").length).toBeGreaterThan(0);

    // Append unrelated tracking param to /sign-in and confirm buildSignedOAuthQuery strips it
    const pollutedSignInUrl = new URL(loginUrl.toString());
    pollutedSignInUrl.searchParams.set("utm_source", "chatgpt.com");
    const filteredLoginQuery = buildSignedOAuthQuery(pollutedSignInUrl.search);
    expect(filteredLoginQuery).toBeTruthy();
    expect(new URLSearchParams(filteredLoginQuery).has("utm_source")).toBe(false);
    expect(new URLSearchParams(filteredLoginQuery).get("client_id")).toBe(client.client_id);

    // Sign up directly during the OAuth flow with the filtered signed query
    const signupRes = await dispatch(
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "OAuth UTM User",
          email: `oauth-utm-${crypto.randomUUID()}@stockroom.test`,
          password: "OAuthPassword123!",
          oauth_query: filteredLoginQuery,
        }),
      })
    );
    expect(signupRes.status).toBe(200);
    const cookie = extractCookies(signupRes);
    const signupJson = await signupRes.json<{ url?: string }>();
    expect(signupJson.url).toBeTruthy();

    // Add second organization so /oauth2/authorize triggers /select-organization
    const orgCreateRes = await dispatch(
      new Request("http://localhost/api/auth/organization/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({
          name: "Second Org",
          slug: `second-org-${crypto.randomUUID().slice(0, 8)}`,
        }),
      })
    );
    expect(orgCreateRes.status).toBe(200);
    const secondOrg = await orgCreateRes.json<{ id: string }>();

    // 2. Restart /oauth2/authorize while authenticated -> redirects to /select-organization?...
    const authMultiOrgRes = await dispatch(
      new Request(authorizeUrl.toString(), { headers: { Cookie: cookie } })
    );
    expect(authMultiOrgRes.status).toBe(302);
    const selectOrgUrl = new URL(authMultiOrgRes.headers.get("location")!, "http://localhost");
    expect(selectOrgUrl.pathname).toBe("/select-organization");

    const pollutedSelectOrgUrl = new URL(selectOrgUrl.toString());
    pollutedSelectOrgUrl.searchParams.set("utm_source", "chatgpt.com");
    const filteredSelectOrgQuery = buildSignedOAuthQuery(pollutedSelectOrgUrl.search);
    expect(filteredSelectOrgQuery).toBeTruthy();
    expect(new URLSearchParams(filteredSelectOrgQuery).has("utm_source")).toBe(false);

    const setActiveRes = await dispatch(
      new Request("http://localhost/api/auth/organization/set-active", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({ organizationId: secondOrg.id }),
      })
    );
    expect(setActiveRes.status).toBe(200);

    const continueRes = await dispatch(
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
          oauth_query: filteredSelectOrgQuery,
        }),
      })
    );
    expect(continueRes.status).toBe(200);
    const continueJson = await continueRes.json<{ url: string }>();
    const consentUrl = new URL(continueJson.url, "http://localhost");
    expect(consentUrl.pathname).toBe("/consent");

    // 3. Pollute /consent query string with utm_source and verify filtered signed query succeeds
    const pollutedConsentUrl = new URL(consentUrl.toString());
    pollutedConsentUrl.searchParams.set("utm_source", "chatgpt.com");
    const filteredConsentQuery = buildSignedOAuthQuery(pollutedConsentUrl.search);
    expect(filteredConsentQuery).toBeTruthy();
    expect(new URLSearchParams(filteredConsentQuery).has("utm_source")).toBe(false);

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
          oauth_query: filteredConsentQuery,
        }),
      })
    );
    expect(consentRes.status).toBe(200);
    const consentJson = await consentRes.json<{ url: string }>();
    const callbackUrl = new URL(consentJson.url);
    expect(callbackUrl.searchParams.get("code")).toBeTruthy();
    expect(callbackUrl.searchParams.get("state")).toBe(state);
  });
});
