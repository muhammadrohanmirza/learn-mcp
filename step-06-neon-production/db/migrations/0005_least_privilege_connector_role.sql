-- Migration 0005: Least-privilege connector role (`stockroom_app`)
-- Separates migration ownership (`neondb_owner`) from Worker runtime access (`stockroom_app`).
-- Passwords are NEVER stored in committed migrations; set LOGIN + password out-of-band
-- via Neon Console or `scripts/setup-connector-role.ts`.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_app') THEN
    CREATE ROLE stockroom_app NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  ELSE
    IF EXISTS (
      SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_app' AND rolsuper = true
    ) THEN
      RAISE EXCEPTION 'stockroom_app must not have SUPERUSER privileges (rolsuper = true).';
    END IF;

    -- Omit NOSUPERUSER in ALTER ROLE because Neon branch owners (non-superusers)
    -- cannot specify SUPERUSER/NOSUPERUSER on ALTER ROLE in PostgreSQL 16+.
    ALTER ROLE stockroom_app WITH NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;

  -- Guard against Neon's neon_superuser membership, which implicitly grants BYPASSRLS.
  IF EXISTS (
    SELECT 1
    FROM pg_auth_members am
    JOIN pg_roles r ON r.oid = am.roleid
    JOIN pg_roles m ON m.oid = am.member
    WHERE r.rolname = 'neon_superuser'
      AND m.rolname = 'stockroom_app'
  ) THEN
    RAISE EXCEPTION 'stockroom_app must not be a member of neon_superuser (creates BYPASSRLS bypass). Drop and recreate via SQL.';
  END IF;
END
$$;

-- Prevent implicit schema modification privileges for PUBLIC or connector role.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA staging FROM PUBLIC;
REVOKE ALL ON SCHEMA public, staging FROM stockroom_app;
REVOKE ALL ON ALL TABLES IN SCHEMA public, staging FROM stockroom_app;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public, staging FROM stockroom_app;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public, staging FROM stockroom_app;

-- Least-privilege runtime grants: USAGE only on schemas (no CREATE).
GRANT USAGE ON SCHEMA public TO stockroom_app;
GRANT USAGE ON SCHEMA staging TO stockroom_app;

-- Business tables: read/write rows needed by tools, explicitly excluding DELETE/TRUNCATE/DDL.
GRANT SELECT, INSERT, UPDATE ON
  public.categories,
  public.customers,
  public.products,
  public.orders,
  public.order_items
TO stockroom_app;

-- Staging tables: strictly read-only for compare_designs and schema inspection.
GRANT SELECT ON
  staging.flat_sales,
  staging.sales_1nf,
  staging.orders_2nf,
  staging.products_2nf,
  staging.order_items_2nf
TO stockroom_app;

-- Explicitly enforce no TRUNCATE, DELETE, TRIGGER, REFERENCES, or schema_migrations access.
REVOKE TRUNCATE, DELETE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public, staging FROM stockroom_app;
REVOKE ALL ON TABLE public.schema_migrations FROM stockroom_app;
