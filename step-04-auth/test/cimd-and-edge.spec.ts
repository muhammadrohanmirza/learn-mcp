import {
  env,
  applyD1Migrations,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { resolveBaseUrl } from "../src/auth";
import { fetchClientMetadataResource } from "../src/cimd-fetch";
import {
  createPkcePair,
  dispatchWithEnv,
  extractCookies,
  provisionUserAndMcpToken,
} from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

describe("Phase 7: Edge Cases (CIMD SSRF Guardrails, Invalid Login, Consent Denial & Refresh Token)", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("blocks insecure or private-network URLs in CIMD fetchClientMetadataResource (SSRF protection)", async () => {
    await expect(
      fetchClientMetadataResource("http://claude.ai/client.json")
    ).rejects.toThrow(/HTTPS/i);

    await expect(
      fetchClientMetadataResource("https://user:pass@claude.ai/client.json")
    ).rejects.toThrow(/credentials/i);

    await expect(
      fetchClientMetadataResource("https://localhost/client.json")
    ).rejects.toThrow(/publicly routable/i);

    await expect(
      fetchClientMetadataResource("https://127.0.0.1/client.json")
    ).rejects.toThrow(/publicly routable/i);

    await expect(
      fetchClientMetadataResource("https://169.254.169.254/latest/meta-data/")
    ).rejects.toThrow(/publicly routable/i);

    await expect(
      fetchClientMetadataResource("https://10.0.0.5/client.json")
    ).rejects.toThrow(/publicly routable/i);

    await expect(
      fetchClientMetadataResource("https://claude.ai/client.json", {
        method: "POST",
      })
    ).rejects.toThrow(/Unsupported HTTP method/i);
  });

  it("rejects wrong password sign-in attempts without issuing a session cookie", async () => {
    const email = `badpass-${crypto.randomUUID()}@stockroom.test`;
    const signup = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Password Check",
          email,
          password: "CorrectPassword123!",
        }),
      })
    );
    expect(signup.status).toBe(200);

    const badLogin = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          email,
          password: "WrongPassword999!",
        }),
      })
    );
    expect(badLogin.status).toBeGreaterThanOrEqual(400);
    expect(extractCookies(badLogin)).toBe("");
  });

  it("redirects with access_denied when user denies OAuth consent and supports refresh_token when approved", async () => {
    const redirectUri = "https://claude.ai/api/mcp/auth_callback";
    const regRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "Refresh & Deny Client",
          redirect_uris: [redirectUri],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      })
    );
    expect(regRes.status).toBe(201);
    const { client_id: clientId } = await regRes.json<{ client_id: string }>();

    const email = `refresh-${crypto.randomUUID()}@stockroom.test`;
    const signup = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Refresh User",
          email,
          password: "RefreshPassword123!",
        }),
      })
    );
    const cookie = extractCookies(signup);

    // 1. Deny consent -> redirect contains error=access_denied
    const pkce1 = await createPkcePair();
    const authUrl1 = new URL("http://localhost/api/auth/oauth2/authorize");
    authUrl1.searchParams.set("response_type", "code");
    authUrl1.searchParams.set("client_id", clientId);
    authUrl1.searchParams.set("redirect_uri", redirectUri);
    authUrl1.searchParams.set(
      "scope",
      "openid profile email offline_access notes:read"
    );
    authUrl1.searchParams.set("code_challenge", pkce1.challenge);
    authUrl1.searchParams.set("code_challenge_method", "S256");
    authUrl1.searchParams.set("resource", "http://localhost/mcp");
    authUrl1.searchParams.set("state", "deny-state");

    const start1 = await dispatchWithEnv(
      testEnv,
      new Request(authUrl1.toString(), { headers: { Cookie: cookie } })
    );
    const consentQuery1 = new URL(
      start1.headers.get("location")!,
      "http://localhost"
    ).search.slice(1);

    const denyRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({ accept: false, oauth_query: consentQuery1 }),
      })
    );
    expect(denyRes.status).toBe(200);
    const denyJson = await denyRes.json<{ url: string }>();
    const denyRedirect = new URL(denyJson.url);
    expect(denyRedirect.searchParams.get("error")).toBe("access_denied");
    expect(denyRedirect.searchParams.get("state")).toBe("deny-state");

    // 2. Approve consent with offline_access -> verify refresh_token rotation works
    const pkce2 = await createPkcePair();
    const authUrl2 = new URL(authUrl1.toString());
    authUrl2.searchParams.set("code_challenge", pkce2.challenge);
    authUrl2.searchParams.set("state", "approve-state");

    const start2 = await dispatchWithEnv(
      testEnv,
      new Request(authUrl2.toString(), { headers: { Cookie: cookie } })
    );
    const consentQuery2 = new URL(
      start2.headers.get("location")!,
      "http://localhost"
    ).search.slice(1);

    const approveRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({ accept: true, oauth_query: consentQuery2 }),
      })
    );
    const approveJson = await approveRes.json<{ url: string }>();
    const code = new URL(approveJson.url).searchParams.get("code")!;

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
          code_verifier: pkce2.verifier,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    expect(tokenRes.status).toBe(200);
    const tokenJson = await tokenRes.json<{
      access_token: string;
      refresh_token?: string;
    }>();
    expect(tokenJson.refresh_token).toBeTruthy();

    const refreshRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: tokenJson.refresh_token!,
          client_id: clientId,
          resource: "http://localhost/mcp",
        }).toString(),
      })
    );
    expect(refreshRes.status).toBe(200);
    const refreshedJson = await refreshRes.json<{
      access_token: string;
      refresh_token?: string;
    }>();
    expect(refreshedJson.access_token).toBeTruthy();

    // Verify refreshed access token works against /mcp
    const mcpRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${refreshedJson.access_token}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "refreshed-tools-list",
          method: "tools/list",
          params: {},
        }),
      })
    );
    expect(mcpRes.status).toBe(200);
  });

  it("blocks additional RFC 6890 IPv4 and NAT64 IPv6 literals in CIMD fetch", async () => {
    for (const blockedUrl of [
      "https://192.0.2.1/client.json",
      "https://198.18.0.1/client.json",
      "https://224.0.0.1/client.json",
      "https://255.255.255.255/client.json",
      "https://[64:ff9b::127.0.0.1]/client.json",
      "https://[2001:db8::1]/client.json",
    ]) {
      await expect(fetchClientMetadataResource(blockedUrl)).rejects.toThrow(
        /publicly routable/i
      );
    }
  });

  it("restricts wildcard CORS to public OAuth/JWKS routes and excludes browser cookie routes", async () => {
    const tokenPreflight = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/token", {
        method: "OPTIONS",
      })
    );
    expect(tokenPreflight.status).toBe(204);
    expect(tokenPreflight.headers.get("access-control-allow-origin")).toBe("*");

    const jwksRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/jwks")
    );
    expect(jwksRes.status).toBe(200);
    expect(jwksRes.headers.get("access-control-allow-origin")).toBe("*");

    const consentPreflight = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/oauth2/consent", {
        method: "OPTIONS",
      })
    );
    expect(consentPreflight.headers.get("access-control-allow-origin")).toBeNull();

    const signInRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({ email: "nobody@stockroom.test", password: "invalid" }),
      })
    );
    expect(signInRes.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("rejects crafted note IDs containing KV delimiters or exceeding length limits", async () => {
    const user = await provisionUserAndMcpToken(testEnv);

    const colonToolRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${user.accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "bad-note-id-colon",
          method: "tools/call",
          params: {
            name: "get_note",
            arguments: { id: "org:other:user:other:note:secret" },
          },
        }),
      })
    );
    expect(colonToolRes.status).toBe(200);
    const colonBody = await colonToolRes.text();
    expect(colonBody).toContain("invalid characters");

    const longResourceRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${user.accessToken}`,
          Host: "localhost",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "bad-note-id-long",
          method: "resources/read",
          params: {
            uri: `note://${"a".repeat(129)}`,
          },
        }),
      })
    );
    expect(longResourceRes.status).toBe(200);
    const longBody = await longResourceRes.text();
    expect(longBody).toContain("Invalid note ID");
  });

  it("normalizes valid BETTER_AUTH_URL values and safely falls back on non-URL inputs", () => {
    const reqUrl = "https://worker.example.com/.well-known/oauth-protected-resource";
    expect(resolveBaseUrl(undefined, reqUrl)).toBe("https://worker.example.com");
    expect(resolveBaseUrl("   ", reqUrl)).toBe("https://worker.example.com");
    expect(resolveBaseUrl("not-a-url-secret-value", reqUrl)).toBe(
      "https://worker.example.com"
    );
    expect(
      resolveBaseUrl(" https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev/\n", reqUrl)
    ).toBe("https://learn-mcp-step-04.rohan-stockroom-mcp.workers.dev");
    expect(resolveBaseUrl("http://localhost:8787/", reqUrl)).toBe(
      "http://localhost:8787"
    );
  });
});
