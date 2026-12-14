import {
  env,
  applyD1Migrations,
  createExecutionContext,
  waitOnExecutionContext,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createFetchHandler } from "../src/index";
import { tenantKey } from "../src/tenant";
import type { QueryRunner } from "../src/db/sales-queries";
import migration0007Sql from "../db/migrations/0007_company_settings.sql?raw";
import { provisionUserAndMcpToken } from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
  COMPANY_SETTINGS: KVNamespace;
};

function parseMcpResponse(text: string): Record<string, unknown> {
  if (text.startsWith("event:") || text.includes("data:")) {
    const dataLine = text.split("\n").find((line) => line.startsWith("data:"));
    if (!dataLine) {
      throw new Error(`SSE response did not contain data line: ${text}`);
    }
    return JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
  }
  return JSON.parse(text) as Record<string, unknown>;
}

async function callMcp(
  app: { fetch: (req: Request, env: typeof testEnv, ctx: ExecutionContext) => Promise<Response> },
  token: string,
  body: Record<string, unknown>
): Promise<{ status: number; json: Record<string, unknown> }> {
  const request = new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${token}`,
      Host: "localhost",
    },
    body: JSON.stringify(body),
  });
  const ctx = createExecutionContext();
  const response = await app.fetch(request, testEnv, ctx);
  await waitOnExecutionContext(ctx);
  return {
    status: response.status,
    json: parseMcpResponse(await response.text()),
  };
}

class SettingsRlsDatabase {
  dbReadCount = 0;
  dbWriteCount = 0;
  private activeTenant: string | null = null;
  private rows = new Map<
    string,
    {
      org_id: string;
      currency: string;
      fiscal_year_start: number;
      sales_threshold: string;
      updated_by: string | null;
      updated_at: string;
    }
  >();

  runner(): QueryRunner {
    return async <T extends Record<string, unknown>>(
      sqlText: string,
      params: unknown[] = []
    ): Promise<T[]> => {
      if (sqlText === "BEGIN") return [] as T[];
      if (sqlText === "COMMIT" || sqlText === "ROLLBACK") {
        this.activeTenant = null;
        return [] as T[];
      }
      if (sqlText.startsWith("SELECT set_config('app.tenant_id'")) {
        this.activeTenant = String(params[0] ?? "");
        return [{ set_config: this.activeTenant }] as unknown as T[];
      }
      const tenant = this.activeTenant;
      if (!tenant) return [] as T[];

      if (sqlText.includes("FROM public.company_settings")) {
        this.dbReadCount++;
        const row = this.rows.get(tenant);
        return (row ? [row] : []) as unknown as T[];
      }

      if (sqlText.includes("INSERT INTO public.company_settings")) {
        this.dbWriteCount++;
        const [orgId, currency, fiscalYearStart, salesThreshold, updatedBy] =
          params as [string, string, number, number, string];
        if (orgId !== tenant) {
          throw new Error("new row violates row-level security policy");
        }
        const saved = {
          org_id: orgId,
          currency,
          fiscal_year_start: fiscalYearStart,
          sales_threshold: Number(salesThreshold).toFixed(2),
          updated_by: updatedBy,
          updated_at: new Date().toISOString(),
        };
        this.rows.set(orgId, saved);
        return [saved] as unknown as T[];
      }

      return [] as T[];
    };
  }
}

describe("Step 07 Company Settings (Neon RLS + KV) & Company/Member Management", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("enforces forced RLS + least-privilege grants in migration 0007_company_settings.sql", () => {
    expect(migration0007Sql).toContain("CREATE TABLE IF NOT EXISTS public.company_settings");
    expect(migration0007Sql).toContain("GRANT SELECT, INSERT, UPDATE ON public.company_settings TO stockroom_app;");
    expect(migration0007Sql).toContain("ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;");
    expect(migration0007Sql).toContain("ALTER TABLE public.company_settings FORCE ROW LEVEL SECURITY;");
    expect(migration0007Sql).toContain("USING (org_id = nullif(current_setting('app.tenant_id', true), ''))");
    expect(migration0007Sql).toContain("WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''))");
  });

  it("caches settings in Workers KV under tenantKey(ctx, 'settings'), invalidates on admin update, and isolates tenants", async () => {
    const orgA = await provisionUserAndMcpToken(testEnv);
    const orgB = await provisionUserAndMcpToken(testEnv);

    const db = new SettingsRlsDatabase();
    const app = createFetchHandler({ runSalesQuery: db.runner() });

    // 1. First read for Org A misses KV -> queries Neon under RLS -> caches under org:<orgA>:settings
    const firstGet = await callMcp(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "get-1",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(firstGet.status).toBe(200);
    const firstSc = (firstGet.json.result as { structuredContent: Record<string, unknown> })
      .structuredContent;
    expect(firstSc).toMatchObject({
      organizationId: orgA.orgId,
      currency: "USD",
      fiscalYearStart: 1,
      salesThreshold: 10000,
      isDefault: true,
      cacheStatus: "miss",
      cacheKey: tenantKey({ orgId: orgA.orgId }, "settings"),
    });
    expect(db.dbReadCount).toBe(1);

    // 2. Second read hits KV without hitting Neon
    const secondGet = await callMcp(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "get-2",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(secondGet.status).toBe(200);
    const secondSc = (secondGet.json.result as { structuredContent: Record<string, unknown> })
      .structuredContent;
    expect(secondSc.cacheStatus).toBe("hit");
    expect(db.dbReadCount).toBe(1);

    // 3. Admin updates settings -> writes to Neon and invalidates KV cache
    const updateRes = await callMcp(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "upd-1",
      method: "tools/call",
      params: {
        name: "update_company_settings",
        arguments: {
          currency: "PKR",
          fiscalYearStart: 7,
          salesThreshold: 250000,
          org_id: orgB.orgId, // forged org_id must be ignored
        },
      },
    });
    expect(updateRes.status).toBe(200);
    const updateSc = (updateRes.json.result as { structuredContent: Record<string, unknown> })
      .structuredContent;
    expect(updateSc).toMatchObject({
      organizationId: orgA.orgId,
      currency: "PKR",
      fiscalYearStart: 7,
      salesThreshold: 250000,
      isDefault: false,
    });
    expect(db.dbWriteCount).toBe(1);
    const kvAfterInvalidate = await testEnv.COMPANY_SETTINGS.get(
      tenantKey({ orgId: orgA.orgId }, "settings")
    );
    expect(kvAfterInvalidate).toBeNull();

    // 4. Subsequent read reloads fresh settings from Neon ("miss") while Org B remains isolated at defaults
    const afterUpdateGet = await callMcp(app, orgA.accessToken, {
      jsonrpc: "2.0",
      id: "get-3",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(
      (afterUpdateGet.json.result as { structuredContent: Record<string, unknown> })
        .structuredContent
    ).toMatchObject({
      organizationId: orgA.orgId,
      currency: "PKR",
      fiscalYearStart: 7,
      salesThreshold: 250000,
      cacheStatus: "miss",
    });

    const orgBGet = await callMcp(app, orgB.accessToken, {
      jsonrpc: "2.0",
      id: "get-b",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(
      (orgBGet.json.result as { structuredContent: Record<string, unknown> }).structuredContent
    ).toMatchObject({
      organizationId: orgB.orgId,
      currency: "USD",
      fiscalYearStart: 1,
      salesThreshold: 10000,
      cacheStatus: "miss",
    });
  });

  it("blocks non-admin members from updating settings, inviting, or removing members with 403 FORBIDDEN", async () => {
    const memberUser = await provisionUserAndMcpToken(testEnv);
    const db = new SettingsRlsDatabase();
    const app = createFetchHandler({ runSalesQuery: db.runner() });

    // Demote user to member in D1
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'member' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(memberUser.userId, memberUser.orgId)
      .run();

    // Member CAN read company settings
    const readRes = await callMcp(app, memberUser.accessToken, {
      jsonrpc: "2.0",
      id: "member-read",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(readRes.status).toBe(200);
    expect((readRes.json.result as { isError?: boolean }).isError).toBeUndefined();

    // Member CANNOT update settings, invite, or remove
    for (const [toolName, args] of [
      ["update_company_settings", { currency: "EUR" }],
      ["invite_member", { email: "newbie@stockroom.test", role: "member" }],
      ["remove_member", { memberEmailOrId: "someone@stockroom.test" }],
    ] as const) {
      const res = await callMcp(app, memberUser.accessToken, {
        jsonrpc: "2.0",
        id: `forbid-${toolName}`,
        method: "tools/call",
        params: { name: toolName, arguments: args },
      });
      expect(res.status).toBe(200);
      const result = res.json.result as {
        isError?: boolean;
        structuredContent: { error: string; status: number };
      };
      expect(result.isError).toBe(true);
      expect(result.structuredContent.error).toBe("FORBIDDEN");
      expect(result.structuredContent.status).toBe(403);
    }
    expect(db.dbWriteCount).toBe(0);
  });

  it("runs complete invitation lifecycle (admin invite -> verified matching email accept -> list_my_companies -> remove_member -> immediate 403)", async () => {
    const adminEmail = `admin-${crypto.randomUUID()}@stockroom.test`;
    const inviteeEmail = `invitee-${crypto.randomUUID()}@stockroom.test`;
    const bystanderEmail = `bystander-${crypto.randomUUID()}@stockroom.test`;
    const password = "StrongPassword123!";

    const admin = await provisionUserAndMcpToken(testEnv, { email: adminEmail, password });
    const invitee = await provisionUserAndMcpToken(testEnv, { email: inviteeEmail, password });
    const bystander = await provisionUserAndMcpToken(testEnv, { email: bystanderEmail, password });
    const app = createFetchHandler({ runSalesQuery: new SettingsRlsDatabase().runner() });

    // 1. Admin invites invitee (no email sent)
    const inviteRes = await callMcp(app, admin.accessToken, {
      jsonrpc: "2.0",
      id: "invite-1",
      method: "tools/call",
      params: {
        name: "invite_member",
        arguments: { email: inviteeEmail, role: "member" },
      },
    });
    expect(inviteRes.status).toBe(200);
    const invSc = (
      inviteRes.json.result as {
        isError?: boolean;
        structuredContent: {
          invitationId: string;
          organizationId: string;
          email: string;
          role: string;
          emailSent: boolean;
          acceptPath: string;
        };
      }
    );
    expect(invSc.isError).toBeUndefined();
    expect(invSc.structuredContent.emailSent).toBe(false);
    expect(invSc.structuredContent.organizationId).toBe(admin.orgId);
    expect(invSc.structuredContent.acceptPath).toContain(invSc.structuredContent.invitationId);

    const invitationId = invSc.structuredContent.invitationId;

    // 2. As bystander (different verified email) -> cannot accept invitee's invitation
    await testEnv.AUTH_DB.prepare(`UPDATE "user" SET "emailVerified" = 1 WHERE "id" = ?`)
      .bind(bystander.userId)
      .run();
    const wrongRecipientRes = await app.fetch(
      new Request("http://localhost/api/auth/organization/accept-invitation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: bystander.cookie,
        },
        body: JSON.stringify({ invitationId }),
      }),
      testEnv,
      createExecutionContext()
    );
    expect(wrongRecipientRes.status).toBe(403);

    // 3. As invitee with emailVerified = 0 -> rejected (must have verified email!)
    const unverifiedPage = await app.fetch(
      new Request(`http://localhost/invitations?invitationId=${invitationId}`, {
        headers: { Cookie: invitee.cookie },
      }),
      testEnv,
      createExecutionContext()
    );
    expect(unverifiedPage.status).toBe(200);
    expect(await unverifiedPage.text()).toContain("Email Not Verified");

    const unverifiedAcceptRes = await app.fetch(
      new Request("http://localhost/api/auth/organization/accept-invitation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: invitee.cookie,
        },
        body: JSON.stringify({ invitationId }),
      }),
      testEnv,
      createExecutionContext()
    );
    expect(unverifiedAcceptRes.status).toBe(403);

    // 4. Mark invitee email verified in D1 -> /invitations page shows Verified & accept succeeds
    await testEnv.AUTH_DB.prepare(`UPDATE "user" SET "emailVerified" = 1 WHERE "id" = ?`)
      .bind(invitee.userId)
      .run();

    const verifiedPage = await app.fetch(
      new Request(`http://localhost/invitations?invitationId=${invitationId}`, {
        headers: { Cookie: invitee.cookie },
      }),
      testEnv,
      createExecutionContext()
    );
    expect(verifiedPage.status).toBe(200);
    expect(await verifiedPage.text()).toContain("Email Verified");

    const verifiedAcceptRes = await app.fetch(
      new Request("http://localhost/api/auth/organization/accept-invitation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: invitee.cookie,
        },
        body: JSON.stringify({ invitationId }),
      }),
      testEnv,
      createExecutionContext()
    );
    expect(verifiedAcceptRes.status).toBe(200);

    // 5. Invitee calls list_my_companies -> sees both companies and reconnect instructions (no switch tool)
    const listCompaniesRes = await callMcp(app, invitee.accessToken, {
      jsonrpc: "2.0",
      id: "list-my-cos",
      method: "tools/call",
      params: { name: "list_my_companies", arguments: {} },
    });
    expect(listCompaniesRes.status).toBe(200);
    const companiesSc = (
      listCompaniesRes.json.result as {
        structuredContent: {
          activeOrganizationId: string;
          companies: Array<{ organizationId: string; role: string }>;
          switchInstruction: string;
        };
      }
    ).structuredContent;
    expect(companiesSc.activeOrganizationId).toBe(invitee.orgId);
    expect(companiesSc.companies.map((c) => c.organizationId)).toContain(admin.orgId);
    expect(companiesSc.switchInstruction).toMatch(/reconnect/i);

    // 6. Admin cannot remove another company's user or last admin, then removes invitee from admin's company
    const crossOrgRemove = await callMcp(app, admin.accessToken, {
      jsonrpc: "2.0",
      id: "remove-cross",
      method: "tools/call",
      params: { name: "remove_member", arguments: { memberEmailOrId: bystanderEmail } },
    });
    expect(
      (crossOrgRemove.json.result as { structuredContent: { error: string } }).structuredContent
        .error
    ).toBe("NOT_FOUND");

    const lastAdminRemove = await callMcp(app, admin.accessToken, {
      jsonrpc: "2.0",
      id: "remove-last-admin",
      method: "tools/call",
      params: { name: "remove_member", arguments: { memberEmailOrId: adminEmail } },
    });
    expect(
      (lastAdminRemove.json.result as { structuredContent: { error: string } }).structuredContent
        .error
    ).toBe("CANNOT_REMOVE_LAST_ADMIN");

    const validRemove = await callMcp(app, admin.accessToken, {
      jsonrpc: "2.0",
      id: "remove-ok",
      method: "tools/call",
      params: { name: "remove_member", arguments: { memberEmailOrId: inviteeEmail } },
    });
    expect((validRemove.json.result as { isError?: boolean }).isError).toBeUndefined();

    // 7. Also remove a user from their own token org and verify immediate HTTP 403 on next MCP call
    const removeSelfTarget = await provisionUserAndMcpToken(testEnv);
    await testEnv.AUTH_DB.prepare(
      `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, 'admin', ?)`
    )
      .bind(crypto.randomUUID(), removeSelfTarget.orgId, admin.userId, new Date().toISOString())
      .run();

    // Remove removeSelfTarget via Better Auth D1 adapter while they hold a live token
    await testEnv.AUTH_DB.prepare(
      `DELETE FROM "member" WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(removeSelfTarget.userId, removeSelfTarget.orgId)
      .run();

    const blockedNextCall = await callMcp(app, removeSelfTarget.accessToken, {
      jsonrpc: "2.0",
      id: "after-removal-next",
      method: "tools/call",
      params: { name: "get_company_settings", arguments: {} },
    });
    expect(blockedNextCall.status).toBe(403);
  });
});
