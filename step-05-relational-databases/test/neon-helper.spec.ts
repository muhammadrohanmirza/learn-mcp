import { describe, expect, it } from "vitest";
import { createNeonClient, getNeonDatabaseUrl } from "../src/db/neon";

describe("Neon Postgres helper (step-05)", () => {
  it("throws a clear non-secret error when DATABASE_URL is missing", () => {
    expect(() => getNeonDatabaseUrl({})).toThrow(/DATABASE_URL is not configured/i);
    expect(() => getNeonDatabaseUrl({ DATABASE_URL: "   " })).toThrow(
      /DATABASE_URL is not configured/i
    );
  });

  it("rejects non-postgres URIs without echoing input credentials", () => {
    const fakeSecret = "mysql://user:supersecret123@host/db";
    let caught = "";
    try {
      getNeonDatabaseUrl({ DATABASE_URL: fakeSecret });
    } catch (err) {
      caught = err instanceof Error ? err.message : String(err);
    }
    expect(caught).toMatch(/postgresql:\/\//i);
    expect(caught).not.toContain("supersecret123");
  });

  it("accepts and constructs a stateless Neon client for a valid postgresql:// URI", () => {
    const uri = getNeonDatabaseUrl({
      DATABASE_URL: "postgresql://demo:pass@ep-demo.us-east-2.aws.neon.tech/neondb?sslmode=require",
    });
    const sql = createNeonClient(uri);
    expect(typeof sql).toBe("function");
    expect(typeof sql.query).toBe("function");
  });
});
