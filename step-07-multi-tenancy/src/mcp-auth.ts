import { requireMcpAuth } from "@better-auth/mcp";
import type { JWTPayload } from "jose";
import { createAuth, resolveBaseUrl, type AuthEnv } from "./auth";
import {
  resolveTenantContext,
  TenantResolutionError,
  type TenantContext,
} from "./tenant";

export type VerifiedMcpAuth = TenantContext;

function jsonRpcErrorResponse(
  status: number,
  code: number,
  message: string
): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code, message },
      id: null,
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    }
  );
}

/**
 * Verifies an incoming `/mcp` request using Better Auth's in-process JWKS
 * validation (`requireMcpAuth`, avoiding HTTP self-fetch), then re-checks the
 * caller's live company membership and current role in D1 before allowing
 * any MCP tool, resource, or prompt to execute.
 */
export async function authenticateMcpRequest(
  request: Request,
  env: AuthEnv,
  onAuthorized: (
    verifiedRequest: Request,
    authContext: VerifiedMcpAuth
  ) => Promise<Response>
): Promise<Response> {
  const auth = createAuth(env, request.url);
  const baseURL = resolveBaseUrl(env.BETTER_AUTH_URL, request.url);
  const resource = `${baseURL}/mcp`;

  const protectedHandler = requireMcpAuth(
    auth,
    async (verifiedReq: Request, claims: JWTPayload) => {
      const userId = typeof claims.sub === "string" ? claims.sub : "";
      const orgId = typeof claims.org_id === "string" ? claims.org_id : "";

      const scopes =
        typeof claims.scope === "string"
          ? claims.scope.split(/\s+/).filter(Boolean)
          : [];

      let tenantContext: TenantContext;
      try {
        // Re-check membership, live role, and tenant tier against D1 on EVERY request
        // so removals, demotions, and tier updates take effect immediately.
        tenantContext = await resolveTenantContext(env.AUTH_DB, {
          userId,
          orgId,
          clientId: String(claims.azp ?? claims.client_id ?? ""),
          scopes,
          requestId: crypto.randomUUID(),
        });
      } catch (err: unknown) {
        if (err instanceof TenantResolutionError) {
          return jsonRpcErrorResponse(err.status, err.code, err.message);
        }
        throw err;
      }

      return onAuthorized(verifiedReq, tenantContext);
    },
    {
      resource,
      challengeScopes: ["sales:read"],
    }
  );

  return protectedHandler(request);
}
