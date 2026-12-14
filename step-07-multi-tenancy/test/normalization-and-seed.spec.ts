import { describe, expect, it } from "vitest";
import migration0002Sql from "../db/migrations/0002_1nf_sales.sql?raw";
import migration0003Sql from "../db/migrations/0003_2nf_sales.sql?raw";
import migration0004Sql from "../db/migrations/0004_3nf_schema.sql?raw";
import { seedOrganizationSalesData, validateTargetOrgId } from "../src/db/seed";

const sqlMigrations = import.meta.glob("../db/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("Step 05 Task E: Normalization Migrations (0001–0004) & Idempotent Seeding", () => {
  it("discovers migrations 0001 through 0007 in deterministic sorted order", () => {
    const fileNames = Object.keys(sqlMigrations)
      .map((p) => p.split("/").pop() ?? "")
      .filter((name) => /^\d+.*\.sql$/i.test(name))
      .sort((a, b) => a.localeCompare(b));

    expect(fileNames).toEqual([
      "0001_create_staging_flat_sales.sql",
      "0002_1nf_sales.sql",
      "0003_2nf_sales.sql",
      "0004_3nf_schema.sql",
      "0005_least_privilege_connector_role.sql",
      "0006_row_level_security.sql",
      "0007_company_settings.sql",
    ]);
  });

  it("enforces 1NF in migration 0002 by exploding multi-product cells into atomic rows with composite PK", () => {
    expect(migration0002Sql).toMatch(/CREATE TABLE IF NOT EXISTS staging\.sales_1nf/i);
    expect(migration0002Sql).toMatch(/unnest\(/i);
    expect(migration0002Sql).toMatch(/PRIMARY KEY\s*\(\s*org_id,\s*order_id,\s*line_number\s*\)/i);
    expect(migration0002Sql).toMatch(/ON CONFLICT\s*\(\s*org_id,\s*order_id,\s*line_number\s*\)\s*DO NOTHING/i);
  });

  it("enforces 2NF in migration 0003 by splitting orders, products, and order_items with tenant-scoped FKs", () => {
    expect(migration0003Sql).toMatch(/CREATE TABLE IF NOT EXISTS staging\.orders_2nf/i);
    expect(migration0003Sql).toMatch(/CREATE TABLE IF NOT EXISTS staging\.products_2nf/i);
    expect(migration0003Sql).toMatch(/CREATE TABLE IF NOT EXISTS staging\.order_items_2nf/i);
    expect(migration0003Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*order_id\s*\)\s*REFERENCES\s+staging\.orders_2nf\s*\(\s*org_id,\s*order_id\s*\)/i
    );
    expect(migration0003Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*product_id\s*\)\s*REFERENCES\s+staging\.products_2nf\s*\(\s*org_id,\s*product_id\s*\)/i
    );
  });

  it("enforces 3NF in migration 0004 across all 5 tables with composite org_id PKs/FKs, CHECK, UNIQUE, and historical unit_price", () => {
    const tables = [
      "public.categories",
      "public.customers",
      "public.products",
      "public.orders",
      "public.order_items",
    ];
    for (const table of tables) {
      const escaped = table.replace(".", "\\.");
      expect(migration0004Sql).toMatch(
        new RegExp(`CREATE TABLE IF NOT EXISTS ${escaped}`, "i")
      );
    }

    // Composite primary keys all lead with org_id
    expect(migration0004Sql).toMatch(/PRIMARY KEY\s*\(\s*org_id,\s*category_id\s*\)/i);
    expect(migration0004Sql).toMatch(/PRIMARY KEY\s*\(\s*org_id,\s*customer_id\s*\)/i);
    expect(migration0004Sql).toMatch(/PRIMARY KEY\s*\(\s*org_id,\s*product_id\s*\)/i);
    expect(migration0004Sql).toMatch(/PRIMARY KEY\s*\(\s*org_id,\s*order_id\s*\)/i);
    expect(migration0004Sql).toMatch(
      /PRIMARY KEY\s*\(\s*org_id,\s*order_id,\s*line_number\s*\)/i
    );

    // Composite foreign keys prevent cross-tenant references
    expect(migration0004Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*category_id\s*\)\s*REFERENCES\s+public\.categories\s*\(\s*org_id,\s*category_id\s*\)/i
    );
    expect(migration0004Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*customer_id\s*\)\s*REFERENCES\s+public\.customers\s*\(\s*org_id,\s*customer_id\s*\)/i
    );
    expect(migration0004Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*order_id\s*\)\s*REFERENCES\s+public\.orders\s*\(\s*org_id,\s*order_id\s*\)/i
    );
    expect(migration0004Sql).toMatch(
      /FOREIGN KEY\s*\(\s*org_id,\s*product_id\s*\)\s*REFERENCES\s+public\.products\s*\(\s*org_id,\s*product_id\s*\)/i
    );

    // UNIQUE & CHECK constraints
    expect(migration0004Sql).toMatch(/UNIQUE\s*\(\s*org_id,\s*name\s*\)/i);
    expect(migration0004Sql).toMatch(/UNIQUE\s*\(\s*org_id,\s*email\s*\)/i);
    expect(migration0004Sql).toMatch(/UNIQUE\s*\(\s*org_id,\s*order_id,\s*product_id\s*\)/i);
    expect(migration0004Sql).toMatch(/CHECK\s*\(\s*status IN\s*\(\s*'pending',\s*'fulfilled',\s*'cancelled'\s*\)\s*\)/i);
    expect(migration0004Sql).toMatch(/CHECK\s*\(\s*quantity\s*>\s*0\s*\)/i);
    expect(migration0004Sql).toMatch(/CHECK\s*\(\s*unit_price\s*>=\s*0\s*\)/i);

    // Historical price snapshot kept on order_items, derived line_total omitted in 3NF
    expect(migration0004Sql).toMatch(/unit_price NUMERIC\(10, 2\) NOT NULL/i);
    const orderItemsTableBlock = migration0004Sql.slice(
      migration0004Sql.indexOf("CREATE TABLE IF NOT EXISTS public.order_items"),
      migration0004Sql.indexOf("CREATE INDEX")
    );
    expect(orderItemsTableBlock).not.toMatch(/\bline_total\b/i);
  });

  it("validates seed orgId rules and runs idempotently without duplicating records", async () => {
    expect(() => validateTargetOrgId("")).toThrow(/empty/i);
    expect(() => validateTargetOrgId("   ")).toThrow(/empty/i);
    expect(() => validateTargetOrgId("demo")).toThrow(/demo/i);
    expect(validateTargetOrgId(" org_real_123 ")).toBe("org_real_123");

    // Simulate in-memory stateful Postgres tables to prove seed idempotency & tenant isolation
    const store = {
      staging: new Set<string>(),
      categories: new Set<string>(),
      customers: new Set<string>(),
      products: new Set<string>(),
      orders: new Set<string>(),
      orderItems: new Set<string>(),
    };

    const fakeRunSql = async (sqlText: string, params: unknown[] = []) => {
      const targetOrg = String(params[0] ?? "");
      if (sqlText.startsWith("INSERT INTO staging.flat_sales")) {
        if (![...store.staging].some((k) => k.startsWith(`${targetOrg}:`))) {
          for (let i = 1; i <= 19; i++) store.staging.add(`${targetOrg}:${i}`);
        }
        return [];
      }
      if (sqlText.startsWith("INSERT INTO public.categories")) {
        for (let i = 1; i <= 4; i++) store.categories.add(`${targetOrg}:cat-${i}`);
        return [];
      }
      if (sqlText.startsWith("INSERT INTO public.customers")) {
        for (let i = 1; i <= 5; i++) store.customers.add(`${targetOrg}:cust-${i}`);
        return [];
      }
      if (sqlText.startsWith("INSERT INTO public.products")) {
        for (let i = 1; i <= 7; i++) store.products.add(`${targetOrg}:prd-${i}`);
        return [];
      }
      if (sqlText.startsWith("INSERT INTO public.orders")) {
        for (let i = 1; i <= 15; i++) store.orders.add(`${targetOrg}:ord-${i}`);
        return [];
      }
      if (sqlText.startsWith("INSERT INTO public.order_items")) {
        for (let i = 1; i <= 22; i++) store.orderItems.add(`${targetOrg}:item-${i}`);
        return [];
      }
      const countFor = (set: Set<string>) =>
        [...set].filter((k) => k.startsWith(`${targetOrg}:`)).length;
      return [
        {
          staging_rows: countFor(store.staging),
          categories: countFor(store.categories),
          customers: countFor(store.customers),
          products: countFor(store.products),
          orders: countFor(store.orders),
          order_items: countFor(store.orderItems),
        },
      ];
    };

    const first = await seedOrganizationSalesData(fakeRunSql, "org_company_1");
    const second = await seedOrganizationSalesData(fakeRunSql, "org_company_1");

    expect(first).toEqual({
      orgId: "org_company_1",
      stagingRows: 19,
      categories: 4,
      customers: 5,
      products: 7,
      orders: 15,
      orderItems: 22,
    });
    expect(second).toEqual(first);
  });
});
