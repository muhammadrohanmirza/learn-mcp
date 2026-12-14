import { describe, expect, it } from "vitest";
import migration0001Sql from "../db/migrations/0001_create_staging_flat_sales.sql?raw";
import migrateRunnerSource from "../scripts/migrate.ts?raw";
import migrateTenantsSource from "../scripts/migrate-tenants.ts?raw";
import neonMigratorSource from "../scripts/lib/neon-migrator.ts?raw";

const sqlMigrations = import.meta.glob("../db/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("Step 05 Task 4: Migration 0001 (staging.flat_sales)", () => {
  it("exists under db/migrations/ with numbered filename matching scripts/migrate.ts discovery", () => {
    const fileNames = Object.keys(sqlMigrations)
      .map((fullPath) => fullPath.split("/").pop() ?? "")
      .filter((name) => /^\d+.*\.sql$/i.test(name))
      .sort((a, b) => a.localeCompare(b));

    expect(fileNames).toContain("0001_create_staging_flat_sales.sql");
    expect(fileNames[0]).toBe("0001_create_staging_flat_sales.sql");

    // Verify scripts/migrate.ts and scripts/migrate-tenants.ts delegate to the shared migrator
    expect(migrateRunnerSource).toContain("migrateDatabaseTarget");
    expect(migrateTenantsSource).toContain("migrateDatabaseTarget");
    expect(neonMigratorSource).toContain("/^\\d+.*\\.sql$/i");
    expect(neonMigratorSource).toContain("public.schema_migrations");
    expect(neonMigratorSource).toContain('await client.query("BEGIN")');
    expect(neonMigratorSource).toContain('await client.query("COMMIT")');
    expect(neonMigratorSource).toContain('await client.query("ROLLBACK")');

    const versionMatch = /^(\d+)/.exec("0001_create_staging_flat_sales.sql");
    expect(versionMatch?.[1]).toBe("0001");
  });

  it("creates the staging schema and staging.flat_sales table with all required flat dataset columns", () => {
    expect(migration0001Sql).toMatch(/CREATE\s+SCHEMA\s+IF\s+NOT\s+EXISTS\s+staging\s*;/i);
    expect(migration0001Sql).toMatch(
      /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+staging\.flat_sales\s*\(/i
    );

    const requiredColumns = [
      "row_id",
      "org_id",
      "order_id",
      "order_date",
      "order_status",
      "customer_id",
      "customer_name",
      "customer_email",
      "customer_city",
      "product_id",
      "product_name",
      "category_name",
      "unit_price",
      "quantity",
      "line_total",
    ];

    for (const column of requiredColumns) {
      expect(migration0001Sql).toMatch(new RegExp(`\\b${column}\\b`, "i"));
    }
  });

  it("is not prematurely normalized and does not create final 3NF business tables", () => {
    const normalizedTables = [
      "customers",
      "categories",
      "products",
      "orders",
      "order_items",
    ];

    for (const tableName of normalizedTables) {
      expect(migration0001Sql).not.toMatch(
        new RegExp(`CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(?:\\w+\\.)?${tableName}\\b`, "i")
      );
    }

    // Must not introduce foreign keys inside the unnormalized staging spreadsheet
    expect(migration0001Sql).not.toMatch(/\bREFERENCES\b/i);
  });

  it("seeds a full year of realistic sales including multi-product cells and city/category anomalies", () => {
    expect(migration0001Sql).toMatch(/INSERT\s+INTO\s+staging\.flat_sales/i);

    // Covers all 12 months of 2025
    for (let month = 1; month <= 12; month++) {
      const mm = String(month).padStart(2, "0");
      expect(migration0001Sql).toContain(`2025-${mm}-`);
    }

    // Includes repeating multi-product cells (1NF violation)
    expect(migration0001Sql).toContain(
      "Basmati Rice 25kg, Canola Cooking Oil 5L"
    );
    expect(migration0001Sql).toContain(
      "Masala Chai Bulk 5kg, Mineral Water Case 24x500ml"
    );

    // Includes conflicting cities for the same customer (Karachi Foods)
    expect(migration0001Sql).toMatch(/'CUST-101',\s*'Karachi Foods',\s*'orders@karachifoods\.pk',\s*'Karachi'/);
    expect(migration0001Sql).toMatch(/'CUST-101',\s*'Karachi Foods',\s*'orders@karachifoods\.pk',\s*'Lahore'/);
  });
});
