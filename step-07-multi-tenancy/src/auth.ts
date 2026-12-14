import { betterAuth } from "better-auth";
import { jwt, organization } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { Kysely } from "kysely";
import { D1Dialect } from "kysely-d1";
import { fetchClientMetadataResource } from "./cimd-fetch";
import {
  createPersonalCompanyForUser,
  getUserMembership,
  listUserMemberships,
  setDefaultActiveOrgForUserSessions,
  updateSessionActiveOrganization,
} from "./org-db";

export interface AuthEnv {
  AUTH_DB: D1Database;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
}

export const ORGANIZATION_PLUGIN_OPTIONS = {
  creatorRole: "admin",
  allowUserToCreateOrganization: true,
  // Server sends no email; enforce verified email before accepting invitations.
  requireEmailVerificationOnInvitation: true,
} as const;

export const MCP_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "sales:read",
] as const;

export function resolveBaseUrl(
  configuredUrl: string | undefined,
  requestUrl: string
): string {
  const fallbackOrigin = new URL(requestUrl).origin;
  const trimmed = configuredUrl?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return fallbackOrigin;
  }

  try {
    const parsed = new URL(trimmed);
    const isLoopback =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" && isLoopback)
    ) {
      return parsed.origin;
    }
    return fallbackOrigin;
  } catch {
    return fallbackOrigin;
  }
}

/**
 * Creates a request-scoped Better Auth instance bound to Cloudflare D1.
 *
 * Cloudflare Workers only expose `env.AUTH_DB` and secrets inside `fetch()`,
 * so Better Auth is instantiated per request rather than at module scope.
 */
export function createAuth(env: AuthEnv, requestUrl: string) {
  if (!env.AUTH_DB) {
    throw new Error("Cloudflare D1 binding 'AUTH_DB' is missing.");
  }

  const secret = env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be set (at least 32 characters) in .dev.vars or Worker secrets."
    );
  }

  const baseURL = resolveBaseUrl(env.BETTER_AUTH_URL, requestUrl);
  const resource = `${baseURL}/mcp`;

  // Cast needed because kysely-d1's peer @cloudflare/workers-types D1Database
  // slightly differs structurally from Wrangler's generated D1Database type.
  const db = new Kysely<Record<string, unknown>>({
    dialect: new D1Dialect({ database: env.AUTH_DB as any }),
  });

  return betterAuth({
    appName: "Stockroom AI MCP",
    baseURL,
    basePath: "/api/auth",
    secret,
    trustedOrigins: [baseURL],
    database: {
      db,
      type: "sqlite",
    },
    emailAndPassword: {
      enabled: true,
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            const { organizationId } = await createPersonalCompanyForUser(
              env.AUTH_DB,
              {
                id: user.id,
                name: user.name,
                email: user.email,
              }
            );
            // Better Auth queues user.create.after until after sign-up's transaction
            // (which already inserted the initial session), so backfill activeOrganizationId.
            await setDefaultActiveOrgForUserSessions(
              env.AUTH_DB,
              user.id,
              organizationId
            );
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const memberships = await listUserMemberships(
              env.AUTH_DB,
              session.userId
            );
            if (memberships.length === 0) {
              return { data: session };
            }
            const existingOrgId = (
              session as Record<string, unknown>
            ).activeOrganizationId as string | undefined;
            const hasValidActive =
              existingOrgId &&
              memberships.some((m) => m.organizationId === existingOrgId);

            return {
              data: {
                ...session,
                activeOrganizationId: hasValidActive
                  ? existingOrgId
                  : memberships[0].organizationId,
              },
            };
          },
        },
      },
    },
    plugins: [
      jwt(),
      organization({
        ...ORGANIZATION_PLUGIN_OPTIONS,
      }),
      mcp({
        loginPage: "/sign-in",
        consentPage: "/consent",
        resource,
        scopes: [...MCP_SCOPES],
        // Support DCR as a backward-compatible fallback alongside CIMD (primary).
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: "infer",
        postLogin: {
          page: "/select-organization",
          consentReferenceId: async ({ session }) => {
            const activeOrgId = (session as Record<string, unknown>)
              .activeOrganizationId as string | undefined;
            if (!activeOrgId) {
              throw new Error(
                "An active company must be selected before granting OAuth consent."
              );
            }
            return activeOrgId;
          },
          shouldRedirect: async ({ user, session, isContinuation }) => {
            let memberships = await listUserMemberships(env.AUTH_DB, user.id);
            if (memberships.length === 0) {
              await createPersonalCompanyForUser(env.AUTH_DB, {
                id: user.id,
                name: user.name,
                email: user.email,
              });
              memberships = await listUserMemberships(env.AUTH_DB, user.id);
            }

            const sessionRecord = session as Record<string, unknown>;
            const activeOrgId = sessionRecord.activeOrganizationId as
              | string
              | undefined;
            const hasValidActive = Boolean(
              activeOrgId &&
                memberships.some((m) => m.organizationId === activeOrgId)
            );

            // Single-company users auto-bind to their sole company without an extra screen.
            if (memberships.length === 1) {
              if (!hasValidActive) {
                const soleOrgId = memberships[0].organizationId;
                await updateSessionActiveOrganization(
                  env.AUTH_DB,
                  session.id,
                  soleOrgId
                );
                sessionRecord.activeOrganizationId = soleOrgId;
              }
              return false;
            }

            // Multi-company users explicitly choose which company to connect on each new auth flow.
            if (!hasValidActive) {
              return true;
            }
            return !isContinuation;
          },
        },
        customAccessTokenClaims: async ({ user, referenceId }) => {
          if (!user?.id) {
            throw new Error("User identity is required for MCP access token.");
          }

          let orgId = referenceId;
          if (!orgId) {
            const memberships = await listUserMemberships(env.AUTH_DB, user.id);
            if (memberships.length === 1) {
              orgId = memberships[0].organizationId;
            } else {
              throw new Error(
                "Organization context is required to issue an MCP access token."
              );
            }
          }

          // Always re-verify active membership in D1 before issuing or refreshing a token.
          const membership = await getUserMembership(
            env.AUTH_DB,
            user.id,
            orgId
          );
          if (!membership) {
            throw new Error(
              "User is no longer a member of the authorized company."
            );
          }

          return {
            org_id: orgId,
          };
        },
        advertisedMetadata: {
          claims_supported: [
            "sub",
            "iss",
            "aud",
            "exp",
            "iat",
            "sid",
            "scope",
            "azp",
            "org_id",
          ],
        },
      }),
      cimd({
        fetchClientMetadataResource,
        metadataProfile: "mcp-2026-07-28",
      }),
    ],
  });
}

export type AppAuth = ReturnType<typeof createAuth>;
