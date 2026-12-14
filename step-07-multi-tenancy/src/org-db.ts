export type CompanyRole = "admin" | "member";
export type TenantTier = "shared" | "enterprise";

export interface CompanyMembership {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
}

export interface TenantRegistryEntry {
  orgId: string;
  tier: TenantTier;
  databaseBindingName: string;
}

export function normalizeTenantTier(tier: string | null | undefined): TenantTier {
  return tier === "enterprise" ? "enterprise" : "shared";
}

export async function getTenantRouting(
  db: D1Database,
  organizationId: string
): Promise<TenantRegistryEntry> {
  const row = await db
    .prepare(
      `SELECT
         "org_id" AS orgId,
         "tier" AS tier,
         "database_binding_name" AS databaseBindingName
       FROM "tenants"
       WHERE "org_id" = ?
       LIMIT 1`
    )
    .bind(organizationId)
    .first<{
      orgId: string;
      tier: string;
      databaseBindingName: string;
    }>();

  if (!row) {
    return {
      orgId: organizationId,
      tier: "shared",
      databaseBindingName: "HYPERDRIVE",
    };
  }

  return {
    orgId: row.orgId,
    tier: normalizeTenantTier(row.tier),
    databaseBindingName: row.databaseBindingName?.trim() || "HYPERDRIVE",
  };
}

export async function setTenantRouting(
  db: D1Database,
  entry: TenantRegistryEntry
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO "tenants" ("org_id", "tier", "database_binding_name", "created_at", "updated_at")
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT ("org_id") DO UPDATE SET
         "tier" = excluded."tier",
         "database_binding_name" = excluded."database_binding_name",
         "updated_at" = excluded."updated_at"`
    )
    .bind(entry.orgId, entry.tier, entry.databaseBindingName, now, now)
    .run();
}

export function normalizeCompanyRole(role: string): CompanyRole {
  // Treat Better Auth's legacy "owner" role equivalently to "admin" if ever present.
  return role === "admin" || role === "owner" ? "admin" : "member";
}

function buildCompanySlug(baseName: string): string {
  const cleaned = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const prefix = cleaned || "company";
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function listUserMemberships(
  db: D1Database,
  userId: string
): Promise<CompanyMembership[]> {
  const result = await db
    .prepare(
      `SELECT
         m."organizationId" AS organizationId,
         o."name" AS organizationName,
         o."slug" AS organizationSlug,
         m."role" AS role
       FROM "member" m
       INNER JOIN "organization" o ON o."id" = m."organizationId"
       WHERE m."userId" = ?
       ORDER BY m."createdAt" ASC`
    )
    .bind(userId)
    .all<CompanyMembership>();

  return result.results ?? [];
}

export async function getUserMembership(
  db: D1Database,
  userId: string,
  organizationId: string
): Promise<CompanyMembership | null> {
  const row = await db
    .prepare(
      `SELECT
         m."organizationId" AS organizationId,
         o."name" AS organizationName,
         o."slug" AS organizationSlug,
         m."role" AS role
       FROM "member" m
       INNER JOIN "organization" o ON o."id" = m."organizationId"
       WHERE m."userId" = ? AND m."organizationId" = ?
       LIMIT 1`
    )
    .bind(userId, organizationId)
    .first<CompanyMembership>();

  return row ?? null;
}

/**
 * Automatically provisions a personal company for a newly registered user
 * and assigns them the "admin" role. Idempotent if the user already belongs
 * to at least one company.
 */
export async function createPersonalCompanyForUser(
  db: D1Database,
  user: { id: string; name?: string | null; email: string }
): Promise<{ organizationId: string; memberId: string }> {
  const existing = await listUserMemberships(db, user.id);
  if (existing.length > 0) {
    return {
      organizationId: existing[0].organizationId,
      memberId: existing[0].organizationId,
    };
  }

  const displayName =
    user.name?.trim() || user.email.split("@")[0] || "Personal";
  const companyName = `${displayName}'s Company`;
  const slug = buildCompanySlug(displayName);
  const organizationId = crypto.randomUUID();
  const memberId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.batch([
    db
      .prepare(
        `INSERT INTO "organization" ("id", "name", "slug", "createdAt")
         VALUES (?, ?, ?, ?)`
      )
      .bind(organizationId, companyName, slug, now),
    db
      .prepare(
        `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt")
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(memberId, organizationId, user.id, "admin", now),
    db
      .prepare(
        `INSERT INTO "tenants" ("org_id", "tier", "database_binding_name", "created_at", "updated_at")
         VALUES (?, 'shared', 'HYPERDRIVE', ?, ?)`
      )
      .bind(organizationId, now, now),
  ]);

  return { organizationId, memberId };
}

export async function updateSessionActiveOrganization(
  db: D1Database,
  sessionId: string,
  organizationId: string
): Promise<void> {
  await db
    .prepare(
      `UPDATE "session" SET "activeOrganizationId" = ? WHERE "id" = ?`
    )
    .bind(organizationId, sessionId)
    .run();
}

export async function setDefaultActiveOrgForUserSessions(
  db: D1Database,
  userId: string,
  organizationId: string
): Promise<void> {
  await db
    .prepare(
      `UPDATE "session" SET "activeOrganizationId" = ? WHERE "userId" = ? AND "activeOrganizationId" IS NULL`
    )
    .bind(organizationId, userId)
    .run();
}

export async function clearUserActiveOrgForOrganization(
  db: D1Database,
  userId: string,
  organizationId: string
): Promise<void> {
  await db
    .prepare(
      `UPDATE "session" SET "activeOrganizationId" = NULL WHERE "userId" = ? AND "activeOrganizationId" = ?`
    )
    .bind(userId, organizationId)
    .run();
}

export interface CompanyMemberInfo {
  userId: string;
  name: string;
  email: string;
  role: CompanyRole;
  joinedAt: string;
}

export async function listCompanyMembers(
  db: D1Database,
  organizationId: string,
  limit = 50
): Promise<CompanyMemberInfo[]> {
  const result = await db
    .prepare(
      `SELECT
         m."userId" AS userId,
         u."name" AS name,
         u."email" AS email,
         m."role" AS role,
         m."createdAt" AS joinedAt
       FROM "member" m
       INNER JOIN "user" u ON u."id" = m."userId"
       WHERE m."organizationId" = ?
       ORDER BY m."createdAt" ASC
       LIMIT ?`
    )
    .bind(organizationId, limit)
    .all<{
      userId: string;
      name: string;
      email: string;
      role: string;
      joinedAt: string;
    }>();

  return (result.results ?? []).map((row) => ({
    userId: row.userId,
    name: row.name,
    email: row.email,
    role: normalizeCompanyRole(row.role),
    joinedAt: row.joinedAt,
  }));
}
