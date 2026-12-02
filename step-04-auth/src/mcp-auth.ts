import { requireMcpAuth } from "@better-auth/mcp";
import type { JWTPayload } from "jose";
import { createAuth, resolveBaseUrl, type AuthEnv } from "./auth";
import {
  getUserMembership,
  normalizeCompanyRole,
  type CompanyRole,
} from "./org-db";

export interface VerifiedMcpAuth {
  userId: string;
  orgId: string;
  role: CompanyRole;
  companyName: string;
  clientId: string;
  scopes: string[];
}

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

      if (!userId || !orgId) {
        return jsonRpcErrorResponse(
          403,
          -32001,
          "Forbidden: access token is missing required user or company context."
        );
      }

      // Always re-check membership and role against D1 on every request so
      // removals and role demotions take effect immediately.
      const membership = await getUserMembership(env.AUTH_DB, userId, orgId);
      if (!membership) {
        return jsonRpcErrorResponse(
          403,
          -32001,
          "Forbidden: your membership in this company is no longer active."
        );
      }

      const scopes =
        typeof claims.scope === "string"
          ? claims.scope.split(/\s+/).filter(Boolean)
          : [];

      const authContext: VerifiedMcpAuth = {
        userId,
        orgId,
        role: normalizeCompanyRole(membership.role),
        companyName: membership.organizationName,
        clientId: String(claims.azp ?? claims.client_id ?? ""),
        scopes,
      };

      return onAuthorized(verifiedReq, authContext);
    },
    {
      resource,
      challengeScopes: ["notes:read", "notes:write"],
    }
  );

  return protectedHandler(request);
}
