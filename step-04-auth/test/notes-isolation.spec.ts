import {
  env,
  applyD1Migrations,
  type D1Migration,
} from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import {
  createPkcePair,
  dispatchWithEnv,
  extractCookies,
  provisionUserAndMcpToken,
} from "./oauth-helper";

const testEnv = env as typeof env & {
  TEST_MIGRATIONS: D1Migration[];
};

async function callMcp(token: string, body: Record<string, unknown>) {
  const res = await dispatchWithEnv(
    testEnv,
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${token}`,
        Host: "localhost",
      },
      body: JSON.stringify(body),
    })
  );
  expect(res.status).toBe(200);
  const text = await res.text();
  if (text.startsWith("event:") || text.includes("data:")) {
    const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
    if (!dataLine) {
      throw new Error(`SSE response missing data line: ${text}`);
    }
    return JSON.parse(dataLine.slice(5).trim());
  }
  return JSON.parse(text);
}

async function registerDcrClient(): Promise<string> {
  const regRes = await dispatchWithEnv(
    testEnv,
    new Request("http://localhost/api/auth/oauth2/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Isolation Test Client",
        redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      }),
    })
  );
  expect(regRes.status).toBe(201);
  const { client_id } = await regRes.json<{ client_id: string }>();
  return client_id;
}

async function getTokenForSelectedCompany(
  cookie: string,
  clientId: string,
  organizationId: string
): Promise<string> {
  const redirectUri = "https://claude.ai/api/mcp/auth_callback";
  const { verifier, challenge } = await createPkcePair();
  const authUrl = new URL("http://localhost/api/auth/oauth2/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid profile email notes:read notes:write");
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("resource", "http://localhost/mcp");
  authUrl.searchParams.set("state", `org-state-${crypto.randomUUID()}`);

  const authRes = await dispatchWithEnv(
    testEnv,
    new Request(authUrl.toString(), { headers: { Cookie: cookie } })
  );
  const nextLoc = new URL(authRes.headers.get("location")!, "http://localhost");

  let consentQuery = nextLoc.search.slice(1);
  if (nextLoc.pathname === "/select-organization") {
    const setRes = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/organization/set-active", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Cookie: cookie,
        },
        body: JSON.stringify({ organizationId }),
      })
    );
    expect(setRes.status).toBe(200);

    const contRes = await dispatchWithEnv(
      testEnv,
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
          oauth_query: nextLoc.search.slice(1),
        }),
      })
    );
    const contJson = await contRes.json<{ url: string }>();
    consentQuery = new URL(contJson.url, "http://localhost").search.slice(1);
  }

  const consentRes = await dispatchWithEnv(
    testEnv,
    new Request("http://localhost/api/auth/oauth2/consent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: "http://localhost",
        Cookie: cookie,
      },
      body: JSON.stringify({ accept: true, oauth_query: consentQuery }),
    })
  );
  const consentJson = await consentRes.json<{ url: string }>();
  const code = new URL(consentJson.url).searchParams.get("code")!;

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
        code_verifier: verifier,
        resource: "http://localhost/mcp",
      }).toString(),
    })
  );
  expect(tokenRes.status).toBe(200);
  const { access_token } = await tokenRes.json<{ access_token: string }>();
  return access_token;
}

describe("Phase 6: Per-User KV Isolation, Cross-Org Isolation & Admin Role Enforcement", () => {
  beforeAll(async () => {
    await applyD1Migrations(testEnv.AUTH_DB, testEnv.TEST_MIGRATIONS);
  });

  it("prefixes KV note keys with org:<orgId>:user:<userId>:note:<noteId>", async () => {
    const user = await provisionUserAndMcpToken(testEnv, { name: "KV Owner" });

    const createRes = await callMcp(user.accessToken, {
      jsonrpc: "2.0",
      id: "kv-prefix-create",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "Prefix Check Note",
          content: "Verifying exact KV key prefix format.",
        },
      },
    });
    const noteId = createRes.result.structuredContent.note.id as string;

    const expectedKey = `org:${user.orgId}:user:${user.userId}:note:${noteId}`;
    const stored = await testEnv.NOTES.get(expectedKey, "json");
    expect(stored).toBeTruthy();

    const legacyUnscoped = await testEnv.NOTES.get(`note:${noteId}`, "json");
    expect(legacyUnscoped).toBeNull();
  });

  it("isolates notes between two users inside the same company (tools and note:// resources)", async () => {
    const adminUser = await provisionUserAndMcpToken(testEnv, {
      name: "Company Admin",
    });

    // Create User B and place them in User A's company as a 'member'
    const memberEmail = `member-${crypto.randomUUID()}@stockroom.test`;
    const memberPassword = "MemberPassword123!";
    const signupB = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Company Member",
          email: memberEmail,
          password: memberPassword,
        }),
      })
    );
    expect(signupB.status).toBe(200);
    const { user: userB } = await signupB.json<{ user: { id: string } }>();
    const cookieB = extractCookies(signupB);

    // Replace User B's personal org membership with membership in adminUser's org as 'member'
    await testEnv.AUTH_DB.batch([
      testEnv.AUTH_DB.prepare(`DELETE FROM "member" WHERE "userId" = ?`).bind(
        userB.id
      ),
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, ?, ?)`
      ).bind(
        crypto.randomUUID(),
        adminUser.orgId,
        userB.id,
        "member",
        new Date().toISOString()
      ),
      testEnv.AUTH_DB.prepare(
        `UPDATE "session" SET "activeOrganizationId" = ? WHERE "userId" = ?`
      ).bind(adminUser.orgId, userB.id),
    ]);

    const clientId = await registerDcrClient();
    const memberToken = await getTokenForSelectedCompany(
      cookieB,
      clientId,
      adminUser.orgId
    );

    // 1. Admin creates a private sales note
    const createRes = await callMcp(adminUser.accessToken, {
      jsonrpc: "2.0",
      id: "admin-create",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "Admin Confidential Deal",
          content: "Margin terms only for Admin.",
        },
      },
    });
    const adminNoteId = createRes.result.structuredContent.note.id as string;

    // 2. Member in SAME company calls list_notes -> cannot see Admin's note
    const memberList = await callMcp(memberToken, {
      jsonrpc: "2.0",
      id: "member-list",
      method: "tools/call",
      params: { name: "list_notes", arguments: {} },
    });
    expect(memberList.result.structuredContent.notes).toEqual([]);

    // 3. Member calls get_note with Admin's note ID -> NOT_FOUND
    const memberGet = await callMcp(memberToken, {
      jsonrpc: "2.0",
      id: "member-get",
      method: "tools/call",
      params: { name: "get_note", arguments: { id: adminNoteId } },
    });
    expect(memberGet.result.isError).toBe(true);
    expect(memberGet.result.structuredContent.error).toBe("NOT_FOUND");

    // 4. Member calls delete_note with Admin's note ID -> NOT_FOUND
    const memberDel = await callMcp(memberToken, {
      jsonrpc: "2.0",
      id: "member-del",
      method: "tools/call",
      params: { name: "delete_note", arguments: { id: adminNoteId } },
    });
    expect(memberDel.result.isError).toBe(true);
    expect(memberDel.result.structuredContent.error).toBe("NOT_FOUND");

    // 5. Member calls resources/list & resources/read on Admin's note:// URI -> isolated
    const memberResList = await callMcp(memberToken, {
      jsonrpc: "2.0",
      id: "member-res-list",
      method: "resources/list",
      params: {},
    });
    expect(memberResList.result.resources).toEqual([]);

    const memberResRead = await callMcp(memberToken, {
      jsonrpc: "2.0",
      id: "member-res-read",
      method: "resources/read",
      params: { uri: `note://${adminNoteId}` },
    });
    expect(memberResRead.error).toBeDefined();
    expect(memberResRead.error.code).toBe(-32602);

    // 6. Admin's note is still intact
    const adminGet = await callMcp(adminUser.accessToken, {
      jsonrpc: "2.0",
      id: "admin-verify",
      method: "tools/call",
      params: { name: "get_note", arguments: { id: adminNoteId } },
    });
    expect(adminGet.result.isError).toBeFalsy();
    expect(adminGet.result.structuredContent.note.title).toBe(
      "Admin Confidential Deal"
    );
  });

  it("isolates notes across organizations even for the same user", async () => {
    const user = await provisionUserAndMcpToken(testEnv, {
      name: "Dual Org Rep",
    });

    // Add second company for the same user
    const orgBId = crypto.randomUUID();
    await testEnv.AUTH_DB.batch([
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "organization" ("id", "name", "slug", "createdAt") VALUES (?, ?, ?, ?)`
      ).bind(
        orgBId,
        "Second Company",
        `second-${orgBId.slice(0, 6)}`,
        new Date().toISOString()
      ),
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, ?, ?)`
      ).bind(
        crypto.randomUUID(),
        orgBId,
        user.userId,
        "admin",
        new Date().toISOString()
      ),
    ]);

    const tokenOrgA = user.accessToken;
    const tokenOrgB = await getTokenForSelectedCompany(
      user.cookie,
      user.clientId,
      orgBId
    );

    // Create note in Org A
    const createA = await callMcp(tokenOrgA, {
      jsonrpc: "2.0",
      id: "orgA-create",
      method: "tools/call",
      params: {
        name: "create_note",
        arguments: {
          title: "Org A Exclusive Note",
          content: "Only visible inside Org A.",
        },
      },
    });
    const noteAId = createA.result.structuredContent.note.id as string;

    // Org B cannot see or read Org A's note
    const listB = await callMcp(tokenOrgB, {
      jsonrpc: "2.0",
      id: "orgB-list",
      method: "tools/call",
      params: { name: "list_notes", arguments: {} },
    });
    expect(listB.result.structuredContent.notes).toEqual([]);

    const getB = await callMcp(tokenOrgB, {
      jsonrpc: "2.0",
      id: "orgB-get",
      method: "tools/call",
      params: { name: "get_note", arguments: { id: noteAId } },
    });
    expect(getB.result.isError).toBe(true);
    expect(getB.result.structuredContent.error).toBe("NOT_FOUND");
  });

  it("allows admins to call list_company_members and returns 403 FORBIDDEN error for members", async () => {
    const admin = await provisionUserAndMcpToken(testEnv, {
      name: "Boss Admin",
    });

    // Add a second user as 'member' in the same company, and another user in a different company
    const outsider = await provisionUserAndMcpToken(testEnv, {
      name: "Other Org User",
    });

    const memberEmail = `staff-${crypto.randomUUID()}@stockroom.test`;
    const signupStaff = await dispatchWithEnv(
      testEnv,
      new Request("http://localhost/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
        },
        body: JSON.stringify({
          name: "Sales Rep Member",
          email: memberEmail,
          password: "StaffPassword123!",
        }),
      })
    );
    const { user: staffUser } = await signupStaff.json<{
      user: { id: string };
    }>();
    const staffCookie = extractCookies(signupStaff);

    await testEnv.AUTH_DB.batch([
      testEnv.AUTH_DB.prepare(`DELETE FROM "member" WHERE "userId" = ?`).bind(
        staffUser.id
      ),
      testEnv.AUTH_DB.prepare(
        `INSERT INTO "member" ("id", "organizationId", "userId", "role", "createdAt") VALUES (?, ?, ?, ?, ?)`
      ).bind(
        crypto.randomUUID(),
        admin.orgId,
        staffUser.id,
        "member",
        new Date().toISOString()
      ),
      testEnv.AUTH_DB.prepare(
        `UPDATE "session" SET "activeOrganizationId" = ? WHERE "userId" = ?`
      ).bind(admin.orgId, staffUser.id),
    ]);

    const staffToken = await getTokenForSelectedCompany(
      staffCookie,
      await registerDcrClient(),
      admin.orgId
    );

    // 1. Admin calls list_company_members -> succeeds and excludes outsider
    const adminRes = await callMcp(admin.accessToken, {
      jsonrpc: "2.0",
      id: "admin-members",
      method: "tools/call",
      params: { name: "list_company_members", arguments: {} },
    });
    expect(adminRes.result.isError).toBeFalsy();
    const members = adminRes.result.structuredContent.members as Array<{
      userId: string;
      role: string;
    }>;
    expect(members.some((m) => m.userId === admin.userId && m.role === "admin")).toBe(
      true
    );
    expect(members.some((m) => m.userId === staffUser.id && m.role === "member")).toBe(
      true
    );
    expect(members.some((m) => m.userId === outsider.userId)).toBe(false);

    // 2. Member calls list_company_members -> 403 FORBIDDEN tool error
    const memberRes = await callMcp(staffToken, {
      jsonrpc: "2.0",
      id: "member-members",
      method: "tools/call",
      params: { name: "list_company_members", arguments: {} },
    });
    expect(memberRes.result.isError).toBe(true);
    expect(memberRes.result.structuredContent.error).toBe("FORBIDDEN");
    expect(memberRes.result.structuredContent.status).toBe(403);
    expect(memberRes.result.content[0].text).toContain("403 Forbidden");

    // 3. Demote Admin -> Member in D1, then verify the SAME token is now blocked
    await testEnv.AUTH_DB.prepare(
      `UPDATE "member" SET "role" = 'member' WHERE "userId" = ? AND "organizationId" = ?`
    )
      .bind(admin.userId, admin.orgId)
      .run();

    const demotedRes = await callMcp(admin.accessToken, {
      jsonrpc: "2.0",
      id: "demoted-members",
      method: "tools/call",
      params: { name: "list_company_members", arguments: {} },
    });
    expect(demotedRes.result.isError).toBe(true);
    expect(demotedRes.result.structuredContent.error).toBe("FORBIDDEN");
    expect(demotedRes.result.structuredContent.status).toBe(403);
  });
});
