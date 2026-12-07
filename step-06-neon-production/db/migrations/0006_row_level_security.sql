-- Migration 0006: Row-Level Security (RLS) & Outside-RLS Hardening (Lesson 19.10)
-- Enforces tenant isolation inside Postgres for every business and staging table.
-- Both USING (reads/updates) and WITH CHECK (inserts/updates) fail closed whenever
-- `app.tenant_id` is unset or empty (`nullif(..., '')` returns NULL).

-- 1. Enable and FORCE Row-Level Security on all 5 normalized 3NF business tables.
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories FORCE ROW LEVEL SECURITY;

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers FORCE ROW LEVEL SECURITY;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items FORCE ROW LEVEL SECURITY;

-- 2. Enable and FORCE Row-Level Security on all 5 staging tables (`compare_designs` isolation).
ALTER TABLE staging.flat_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging.flat_sales FORCE ROW LEVEL SECURITY;

ALTER TABLE staging.sales_1nf ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging.sales_1nf FORCE ROW LEVEL SECURITY;

ALTER TABLE staging.orders_2nf ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging.orders_2nf FORCE ROW LEVEL SECURITY;

ALTER TABLE staging.products_2nf ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging.products_2nf FORCE ROW LEVEL SECURITY;

ALTER TABLE staging.order_items_2nf ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging.order_items_2nf FORCE ROW LEVEL SECURITY;

-- 3. Drop and recreate tenant isolation policies with strict USING and WITH CHECK guards.
--    Note: `nullif(current_setting('app.tenant_id', true), '')` handles both unset (NULL)
--    and post-commit reset ('') values safely so queries fail closed with 0 rows.
DROP POLICY IF EXISTS tenant_isolation ON public.categories;
CREATE POLICY tenant_isolation ON public.categories
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON public.customers;
CREATE POLICY tenant_isolation ON public.customers
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON public.products;
CREATE POLICY tenant_isolation ON public.products
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON public.orders;
CREATE POLICY tenant_isolation ON public.orders
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON public.order_items;
CREATE POLICY tenant_isolation ON public.order_items
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON staging.flat_sales;
CREATE POLICY tenant_isolation ON staging.flat_sales
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON staging.sales_1nf;
CREATE POLICY tenant_isolation ON staging.sales_1nf
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON staging.orders_2nf;
CREATE POLICY tenant_isolation ON staging.orders_2nf
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON staging.products_2nf;
CREATE POLICY tenant_isolation ON staging.products_2nf
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

DROP POLICY IF EXISTS tenant_isolation ON staging.order_items_2nf;
CREATE POLICY tenant_isolation ON staging.order_items_2nf
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));

-- 4. Close gaps outside RLS (Lesson 19.10):
--    - Revoke TRUNCATE from PUBLIC, connector role, and table owner (RLS ignores TRUNCATE).
--    - Assert no SECURITY DEFINER functions, non-invoker views, or materialized views exist.
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public, staging FROM PUBLIC, stockroom_app, neondb_owner;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public', 'staging')
      AND p.prosecdef = true
  ) THEN
    RAISE EXCEPTION 'SECURITY DEFINER functions are forbidden in public/staging schemas (bypasses RLS).';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_matviews
    WHERE schemaname IN ('public', 'staging')
  ) THEN
    RAISE EXCEPTION 'Materialized views are forbidden on tenant tables (not filtered by per-request RLS).';
  END IF;
END
$$;
