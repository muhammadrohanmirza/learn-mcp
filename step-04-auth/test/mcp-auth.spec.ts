import {
  env,
  applyD1Migrations,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { symmetricDecrypt } from "better-auth/crypto";
import { importJWK, SignJWT } from "jose";
import { createAuth } from "../src/auth";
import { authenticateMcpRequest } from "../src/mcp-auth";
import { dispatchWithEnv, provisionUserAndMcpToken } from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

function mcpToolsListRequest(token?: string): Request {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Host: "localhost",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return new Request("http://localhost/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "mcp-auth-check",
      method: "tools/list",
      params: {},
    }),
  });
}

async function signJwtWithServerKey(
  payload: Record<string, unknown>,
  options?: { expiresInSeconds?: number }
): Promise<string> {
  const row = await testEnv.AUTH_DB.prepare(
    `SELECT "id", "privateKey", "alg" FROM "jwks" ORDER BY "createdAt" DESC LIMIT 1`
  ).first<{ id: string; privateKey: string; alg: string | null }>();

  if (!row) {
    throw new Error("No JWKS signing key found in D1.");
  }

  const auth = createAuth(testEnv, "http://localhost");
  const authCtx = await auth.$context;
  const parsedPrivateKey = JSON.parse(row.privateKey) as unknown;
  const jwkJson =
    typeof parsedPrivateKey === "string"
      ? await symmetricDecrypt({
          key: authCtx.secretConfig,
          data: parsedPrivateKey,
        })
      : row.privateKey;
  const jwk = JSON.parse(jwkJson) as Record<string, unknown>;
  const alg = row.alg ?? (jwk.alg as string | undefined) ?? "EdDSA";
  const key = await importJWK(jwk, alg);

  const now = Math.floor(Date.now() / 1000);
  const exp = now + (options?.expiresInSeconds ?? 300);

  return new SignJWT(payload)
    .setProtectedHeader({ alg, kid: row.id, typ: "at+jwt" })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(key);
}

describe("Phase 5: /mcp Endpoint Protection, JWT Validation & Live Membership Check", () => {
  let validUser: Awaited<ReturnType<typeof provisionUserAndMcpToken>>;

  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
    validUser = await provisionUserAndMcpToken(testEnv);
  });

  it("rejects unauthenticated requests to /mcp with HTTP 401 and RFC 9728 WWW-Authenticate header", async () => {
    const res = await dispatchWithEnv(testEnv, mcpToolsListRequest());
    expect(res.status).toBe(401);

    const wwwAuth = res.headers.get("www-authenticate") ?? "";
    expect(wwwAuth).toContain("Bearer");
    expect(wwwAuth).toContain("resource_metadata=");
    expect(wwwAuth).toContain("/.well-known/oauth-protected-resource");
    expect(res.headers.get("access-control-expose-headers")).toContain(
      "WWW-Authenticate"
    );
  });

  it("rejects malformed or tampered Bearer tokens with HTTP 401 invalid_token", async () => {
    const res = await dispatchWithEnv(
      testEnv,
      mcpToolsListRequest("not.a.valid.jwt")
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate") ?? "").toContain("invalid_token");

    // Tamper with the signature of a real JWT
    const parts = validUser.accessToken.split(".");
    const tampered = `${parts[0]}.${parts[1]}.tamperedSignature123`;
    const tamperedRes = await dispatchWithEnv(
      testEnv,
      mcpToolsListRequest(tampered)
    );
    expect(tamperedRes.status).toBe(401);
    expect(tamperedRes.headers.get("www-authenticate") ?? "").toContain(
      "invalid_token"
    );
  });

  it("rejects expired JWTs signed by the server key with HTTP 401", async () => {
    const expiredJwt = await signJwtWithServerKey(
      {
        iss: "http://localhost/api/auth",
        aud: "http://localhost/mcp",
        sub: validUser.userId,
        azp: validUser.clientId,
        org_id: validUser.orgId,
        scope: "openid notes:read",
      },
      { expiresInSeconds: -120 }
    );

    const res = await dispatchWithEnv(testEnv, mcpToolsListRequest(expiredJwt));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate") ?? "").toContain("invalid_token");
  });

  it("rejects tokens minted for a different audience (RFC 8707) with HTTP 401", async () => {
    const wrongAudJwt = await signJwtWithServerKey({
      iss: "http://localhost/api/auth",
      aud: "https://other-service.example.com/mcp",
      sub: validUser.userId,
      azp: validUser.clientId,
      org_id: validUser.orgId,
      scope: "openid notes:read",
    });

    const res = await dispatchWithEnv(testEnv, mcpToolsListRequest(wrongAudJwt));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate") ?? "").toContain("invalid_token");
  });

  it("rejects tokens from a different issuer with HTTP 401", async () => {
    const wrongIssJwt = await signJwtWithServerKey({
      iss: "https://evil-auth.example.com/api/auth",
      aud: "http://localhost/mcp",
      sub: validUser.userId,
      azp: validUser.clientId,
      org_id: validUser.orgId,
      scope: "openid notes:read",
    });

    const res = await dispatchWithEnv(testEnv, mcpToolsListRequest(wrongIssJwt));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate") ?? "").toContain("invalid_token");
  });

  it("rejects valid JWTs missing org_id with HTTP 403", async () => {
    const noOrgJwt = await signJwtWithServerKey({
      iss: "http://localhost/api/auth",
      aud: "http://localhost/mcp",
      sub: validUser.userId,
      azp: validUser.clientId,
      scope: "openid notes:read",
    });

    const res = await dispatchWithEnv(testEnv, mcpToolsListRequest(noOrgJwt));
    expect(res.status).toBe(403);
  });

  it("re-checks D1 membership on every request and rejects removed members immediately", async () => {
    const ephemeral = await provisionUserAndMcpToken(testEnv);

    // 1. Works while membership is active
    const okRes = await dispatchWithEnv(
      testEnv,
      mcpToolsListRequest(ephemeral.accessToken)
    );
    expect(okRes.status).toBe(200);

    // 2. Remove user from organization in D1
    await testEnv.AUTH_DB.prepare(
      `DELETE FROM "member" WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(ephemeral.userId, ephemeral.orgId)
      .run();

    // 3. Very next request using the SAME valid JWT must be rejected with 403
    const rejectedRes = await dispatchWithEnv(
      testEnv,
      mcpToolsListRequest(ephemeral.accessToken)
    );
    expect(rejectedRes.status).toBe(403);
    const body = await rejectedRes.json<{ error: { message: string } }>();
    expect(body.error.message).toContain("membership");
  });

  it("re-reads live role from D1 on every request so role demotions take effect immediately", async () => {
    const user = await provisionUserAndMcpToken(testEnv);

    let capturedRole: string | null = null;
    const firstRes = await authenticateMcpRequest(
      mcpToolsListRequest(user.accessToken),
      testEnv,
      async (_req, authCtx) => {
        capturedRole = authCtx.role;
        expect(authCtx.userId).toBe(user.userId);
        expect(authCtx.orgId).toBe(user.orgId);
        return new Response("ok", { status: 200 });
      }
    );
    expect(firstRes.status).toBe(200);
    expect(capturedRole).toBe("admin");

    // Demote user from admin -> member in D1
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'member' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(user.userId, user.orgId)
      .run();

    const secondRes = await authenticateMcpRequest(
      mcpToolsListRequest(user.accessToken),
      testEnv,
      async (_req, authCtx) => {
        capturedRole = authCtx.role;
        return new Response("ok", { status: 200 });
      }
    );
    expect(secondRes.status).toBe(200);
    expect(capturedRole).toBe("member");
  });
});
