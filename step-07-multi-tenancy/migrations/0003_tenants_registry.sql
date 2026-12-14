-- Migration: 0003_tenants_registry.sql
-- Purpose: Register per-company tenancy tier and database Hyperdrive binding name in D1 (AUTH_DB).
-- Shared-tier companies default to tier = 'shared' and database_binding_name = 'HYPERDRIVE'.
-- Enterprise-tier companies store tier = 'enterprise' and their dedicated Hyperdrive binding name.

CREATE TABLE IF NOT EXISTS "tenants" (
  "org_id" TEXT NOT NULL PRIMARY KEY REFERENCES "organization" ("id") ON DELETE CASCADE,
  "tier" TEXT NOT NULL DEFAULT 'shared' CHECK ("tier" IN ('shared', 'enterprise')),
  "database_binding_name" TEXT NOT NULL DEFAULT 'HYPERDRIVE',
  "created_at" DATE NOT NULL,
  "updated_at" DATE NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_tenants_tier" ON "tenants" ("tier");

-- Backfill any existing organizations with the default shared-tier routing.
INSERT OR IGNORE INTO "tenants" (
  "org_id",
  "tier",
  "database_binding_name",
  "created_at",
  "updated_at"
)
SELECT
  "id",
  'shared',
  'HYPERDRIVE',
  COALESCE("createdAt", datetime('now')),
  COALESCE("createdAt", datetime('now'))
FROM "organization";
