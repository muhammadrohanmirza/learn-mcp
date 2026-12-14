import { getOrgAdapter } from "better-auth/plugins";
import { createAuth, ORGANIZATION_PLUGIN_OPTIONS, type AuthEnv } from "./auth";
import { clearUserActiveOrgForOrganization, normalizeCompanyRole } from "./org-db";
import type { TenantContext } from "./tenant";

export class OrgManagementError extends Error {
  readonly code:
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "ALREADY_A_MEMBER"
    | "ALREADY_INVITED"
    | "CANNOT_REMOVE_LAST_ADMIN"
    | "INVALID_INPUT";
  readonly status: number;

  constructor(
    code: OrgManagementError["code"],
    message: string,
    status = 400
  ) {
    super(message);
    this.name = "OrgManagementError";
    this.code = code;
    this.status = status;
  }
}

export type InvitedMemberResult = {
  invitationId: string;
  organizationId: string;
  companyName: string;
  email: string;
  role: "admin" | "member";
  status: string;
  expiresAt: string;
  acceptPath: string;
  emailSent: false;
  note: string;
};

export type RemovedMemberResult = {
  removedMemberId: string;
  removedUserId: string;
  removedEmail: string;
  organizationId: string;
  companyName: string;
};

export interface PendingUserInvitation {
  id: string;
  organizationId: string;
  organizationName: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
}

type OrgAdapterInstance = ReturnType<typeof getOrgAdapter>;

function createOrgPluginAdapter(authCtx: Awaited<ReturnType<typeof createAuth>["$context"]>): OrgAdapterInstance {
  // Better Auth's `auth.$context` narrows `options` to our concrete config object, whereas
  // `getOrgAdapter` accepts the base `AuthContext` generic (`BetterAuthOptions`).
  return getOrgAdapter(authCtx as unknown as Parameters<typeof getOrgAdapter>[0], {
    ...ORGANIZATION_PLUGIN_OPTIONS,
  });
}

async function getAuthorizedOrgAdminAdapter(
  env: AuthEnv,
  requestUrl: string,
  tenant: TenantContext
) {
  if (tenant.role !== "admin") {
    throw new OrgManagementError(
      "FORBIDDEN",
      `403 Forbidden: Only company admins can manage members or invitations. Your current role in "${tenant.companyName}" is '${tenant.role}'.`,
      403
    );
  }

  const auth = createAuth(env, requestUrl);
  const authCtx = await auth.$context;
  const orgAdapter = createOrgPluginAdapter(authCtx);

  // Re-check live membership and admin role directly through Better Auth's adapter.
  const liveCallerMember = await orgAdapter.findMemberByOrgId({
    userId: tenant.userId,
    organizationId: tenant.orgId,
  });
  if (!liveCallerMember || normalizeCompanyRole(liveCallerMember.role) !== "admin") {
    throw new OrgManagementError(
      "FORBIDDEN",
      `403 Forbidden: Admin role in "${tenant.companyName}" is required for this operation.`,
      403
    );
  }

  return { authCtx, orgAdapter, liveCallerMember };
}

/**
 * Creates a Better Auth organization invitation through the plugin's adapter.
 * No outbound email is sent; callers share the invitation ID / `/invitations` link directly,
 * and acceptance requires a signed-in user with a verified matching email.
 */
export async function inviteCompanyMember(
  env: AuthEnv,
  requestUrl: string,
  tenant: TenantContext,
  input: { email: string; role: "admin" | "member" }
): Promise<InvitedMemberResult> {
  const email = input.email.trim().toLowerCase();
  const { authCtx, orgAdapter } = await getAuthorizedOrgAdminAdapter(
    env,
    requestUrl,
    tenant
  );

  const callerUser = await authCtx.internalAdapter.findUserById(tenant.userId);
  if (!callerUser) {
    throw new OrgManagementError(
      "FORBIDDEN",
      "403 Forbidden: Authenticated user record was not found.",
      403
    );
  }

  const existingMember = await orgAdapter.findMemberByEmail({
    email,
    organizationId: tenant.orgId,
  });
  if (existingMember) {
    throw new OrgManagementError(
      "ALREADY_A_MEMBER",
      `User '${email}' is already a member of "${tenant.companyName}".`,
      400
    );
  }

  const pendingInvitations = await orgAdapter.findPendingInvitation({
    email,
    organizationId: tenant.orgId,
  });
  if (pendingInvitations.length > 0) {
    throw new OrgManagementError(
      "ALREADY_INVITED",
      `A pending invitation already exists for '${email}' in "${tenant.companyName}".`,
      400
    );
  }

  const org = await orgAdapter.findOrganizationById(tenant.orgId);
  if (!org) {
    throw new OrgManagementError(
      "NOT_FOUND",
      "Company organization was not found.",
      404
    );
  }

  const created = await orgAdapter.createInvitation({
    invitation: {
      email,
      role: input.role,
      organizationId: tenant.orgId,
      teamIds: [],
    },
    user: callerUser,
  });

  const expiresAtIso =
    created.expiresAt instanceof Date
      ? created.expiresAt.toISOString()
      : String(created.expiresAt);

  return {
    invitationId: created.id,
    organizationId: tenant.orgId,
    companyName: tenant.companyName,
    email: created.email,
    role: normalizeCompanyRole(String(created.role)),
    status: created.status,
    expiresAt: expiresAtIso,
    acceptPath: `/invitations?invitationId=${encodeURIComponent(created.id)}`,
    emailSent: false,
    note:
      "Invitation created in Better Auth D1. This server does NOT send invitation emails; share the invitation ID or /invitations path out-of-band. The invitee must sign in with a verified email matching the invitation.",
  };
}

interface ResolvedOrgMemberTarget {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
  user: { email: string };
}

async function findMemberInOrg(
  orgAdapter: OrgAdapterInstance,
  organizationId: string,
  memberEmailOrId: string
): Promise<ResolvedOrgMemberTarget | null> {
  if (memberEmailOrId.includes("@")) {
    const byEmail = await orgAdapter.findMemberByEmail({
      email: memberEmailOrId.toLowerCase(),
      organizationId,
    });
    return byEmail ? (byEmail as unknown as ResolvedOrgMemberTarget) : null;
  }

  const byId = await orgAdapter.findMemberById(memberEmailOrId);
  if (!byId || byId.organizationId !== organizationId) {
    return null;
  }
  return byId as unknown as ResolvedOrgMemberTarget;
}

/**
 * Removes a member from the authenticated user's active company using Better Auth's
 * organization adapter and clears that organization from their active browser sessions.
 */
export async function removeCompanyMember(
  env: AuthEnv,
  requestUrl: string,
  tenant: TenantContext,
  memberEmailOrId: string
): Promise<RemovedMemberResult> {
  const targetLookup = memberEmailOrId.trim();
  const { orgAdapter } = await getAuthorizedOrgAdminAdapter(
    env,
    requestUrl,
    tenant
  );

  const target = await findMemberInOrg(orgAdapter, tenant.orgId, targetLookup);

  if (!target || target.organizationId !== tenant.orgId) {
    throw new OrgManagementError(
      "NOT_FOUND",
      `Member '${targetLookup}' was not found in "${tenant.companyName}".`,
      404
    );
  }

  if (normalizeCompanyRole(target.role) === "admin") {
    const { members } = await orgAdapter.listMembers({
      organizationId: tenant.orgId,
    });
    const adminCount = members.filter(
      (m) => normalizeCompanyRole(String(m.role)) === "admin"
    ).length;
    if (adminCount <= 1) {
      throw new OrgManagementError(
        "CANNOT_REMOVE_LAST_ADMIN",
        `Cannot remove the only remaining admin from "${tenant.companyName}".`,
        400
      );
    }
  }

  await orgAdapter.deleteMember({
    memberId: target.id,
    organizationId: tenant.orgId,
    userId: target.userId,
  });

  await clearUserActiveOrgForOrganization(
    env.AUTH_DB,
    target.userId,
    tenant.orgId
  );

  return {
    removedMemberId: target.id,
    removedUserId: target.userId,
    removedEmail: target.user.email,
    organizationId: tenant.orgId,
    companyName: tenant.companyName,
  };
}

/**
 * Lists active pending invitations addressed to the currently signed-in user's email.
 */
export async function listPendingInvitationsForUserEmail(
  env: AuthEnv,
  requestUrl: string,
  email: string
): Promise<PendingUserInvitation[]> {
  const auth = createAuth(env, requestUrl);
  const authCtx = await auth.$context;
  const orgAdapter = createOrgPluginAdapter(authCtx);

  const rows = await orgAdapter.listUserInvitations(email.toLowerCase());
  const nowMs = Date.now();

  return rows
    .filter(
      (inv) =>
        inv.status === "pending" &&
        new Date(inv.expiresAt).getTime() > nowMs
    )
    .map((inv) => ({
      id: inv.id,
      organizationId: inv.organizationId,
      organizationName: inv.organizationName ?? inv.organizationId,
      email: inv.email,
      role: normalizeCompanyRole(String(inv.role)),
      status: inv.status,
      expiresAt:
        inv.expiresAt instanceof Date
          ? inv.expiresAt.toISOString()
          : String(inv.expiresAt),
    }));
}
