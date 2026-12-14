import {
  getTenantRouting,
  getUserMembership,
  normalizeCompanyRole,
  type CompanyRole,
  type TenantTier,
} from "./org-db";

export type { CompanyRole, TenantTier } from "./org-db";

/**
 * Canonical per-request tenant identity resolved strictly from the verified
 * authentication token + live D1 membership and tenant registry lookup.
 * Never sourced from MCP tool, resource, or prompt arguments.
 */
export interface TenantContext {
  orgId: string;
  userId: string;
  role: CompanyRole;
  tier: TenantTier;
  companyName: string;
  clientId: string;
  scopes: string[];
  requestId: string;
  databaseBindingName: string;
}

/**
 * Compact tenant boundary payload attached to future asynchronous work
 * (Queues, Cloudflare Workflows, MCP Tasks, and Events). Consumers must
 * re-verify live membership and role before taking consequential actions.
 */
export interface TenantEnvelope {
  orgId: string;
  userId: string;
  requestId: string;
}

export class TenantResolutionError extends Error {
  readonly status: number;
  readonly code: number;

  constructor(message: string, status = 403, code = -32001) {
    super(message);
    this.name = "TenantResolutionError";
    this.status = status;
    this.code = code;
  }
}

export interface ResolveTenantInput {
  userId: string;
  orgId: string;
  clientId?: string;
  scopes?: string[];
  requestId?: string;
}

function assertNonEmptyIdentifier(value: string | undefined, label: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new TenantResolutionError(
      `Forbidden: access token is missing required ${label}.`
    );
  }
  return trimmed;
}

/**
 * Resolves `{ orgId, userId, role, tier }` from D1 on EVERY request.
 * Removed members receive an immediate 403 error, and demoted admins
 * receive their updated `"member"` role immediately even with an unexpired token.
 */
export async function resolveTenantContext(
  db: D1Database,
  input: ResolveTenantInput
): Promise<TenantContext> {
  const userId = assertNonEmptyIdentifier(input.userId, "user context");
  const orgId = assertNonEmptyIdentifier(input.orgId, "company context");

  const [membership, routing] = await Promise.all([
    getUserMembership(db, userId, orgId),
    getTenantRouting(db, orgId),
  ]);

  if (!membership) {
    throw new TenantResolutionError(
      "Forbidden: your membership in this company is no longer active."
    );
  }

  return {
    orgId,
    userId,
    role: normalizeCompanyRole(membership.role),
    tier: routing.tier,
    companyName: membership.organizationName,
    clientId: input.clientId ?? "",
    scopes: input.scopes ? [...input.scopes] : [],
    requestId: input.requestId?.trim() || crypto.randomUUID(),
    databaseBindingName: routing.databaseBindingName,
  };
}

function sanitizeKeySegment(segment: string, label: string): string {
  const trimmed = segment.trim();
  if (
    !trimmed ||
    trimmed.includes("..") ||
    /[\r\n\0\s]/.test(trimmed)
  ) {
    throw new Error(`Invalid tenant key ${label}.`);
  }
  return trimmed;
}

/**
 * Builds a tenant-scoped Workers KV or cache key prefixed with `org:<orgId>:`.
 * Ensures two companies can never collide on a shared key.
 */
export function tenantKey(
  ctx: Pick<TenantContext, "orgId">,
  ...parts: string[]
): string {
  const orgId = sanitizeKeySegment(ctx.orgId, "orgId");
  if (parts.length === 0) {
    throw new Error("tenantKey requires at least one key segment.");
  }
  const normalizedParts = parts.map((part, idx) =>
    sanitizeKeySegment(part, `segment[${idx}]`)
  );
  return `org:${orgId}:${normalizedParts.join(":")}`;
}

/**
 * Builds a deterministic, tenant-scoped Durable Object name solely from
 * verified token identity (never from tool arguments).
 */
export function tenantObjectName(
  ctx: Pick<TenantContext, "orgId" | "userId">,
  scope: "user" | "org" = "user"
): string {
  const orgId = sanitizeKeySegment(ctx.orgId, "orgId");
  if (scope === "org") {
    return `org:${orgId}`;
  }
  const userId = sanitizeKeySegment(ctx.userId, "userId");
  return `org:${orgId}:user:${userId}`;
}

/**
 * Creates a request-bound TenantEnvelope for background jobs, Workflows,
 * Tasks, and Events.
 */
export function createTenantEnvelope(
  ctx: Pick<TenantContext, "orgId" | "userId" | "requestId">,
  requestIdOverride?: string
): TenantEnvelope {
  const orgId = sanitizeKeySegment(ctx.orgId, "orgId");
  const userId = sanitizeKeySegment(ctx.userId, "userId");
  const requestId = sanitizeKeySegment(
    requestIdOverride ?? ctx.requestId,
    "requestId"
  );
  return { orgId, userId, requestId };
}

/**
 * Wraps an MCP tool handler so resolved TenantContext is injected as its first argument.
 */
export function withTenantTool<TArgs, TResult>(
  getContext: () => TenantContext,
  handler: (tenant: TenantContext, args: TArgs) => Promise<TResult> | TResult
): (args: TArgs) => Promise<TResult> {
  return async (args: TArgs) => {
    const tenant = getContext();
    return await handler(tenant, args);
  };
}

/**
 * Wraps an MCP resource read handler so resolved TenantContext is injected
 * alongside the requested URI and template variables.
 */
export function withTenantResource<TVariables, TResult>(
  getContext: () => TenantContext,
  handler: (
    tenant: TenantContext,
    uri: URL,
    variables: TVariables
  ) => Promise<TResult> | TResult
): (uri: URL, variables: TVariables) => Promise<TResult> {
  return async (uri: URL, variables: TVariables) => {
    const tenant = getContext();
    return await handler(tenant, uri, variables);
  };
}

/**
 * Wraps an MCP prompt handler so resolved TenantContext is injected
 * alongside validated prompt arguments.
 */
export function withTenantPrompt<TArgs, TResult>(
  getContext: () => TenantContext,
  handler: (tenant: TenantContext, args: TArgs) => Promise<TResult> | TResult
): (args: TArgs) => Promise<TResult> {
  return async (args: TArgs) => {
    const tenant = getContext();
    return await handler(tenant, args);
  };
}
