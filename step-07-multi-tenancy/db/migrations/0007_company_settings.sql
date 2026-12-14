-- Migration 0007: Per-company settings stored in Neon Postgres with forced RLS.
-- Allows admins to configure currency, fiscal year start month, and sales alert threshold,
-- while guaranteeing row-level isolation across shared-tier and enterprise databases.

CREATE TABLE IF NOT EXISTS public.company_settings (
  org_id TEXT NOT NULL PRIMARY KEY,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3 AND currency ~ '^[A-Z]{3}$'),
  fiscal_year_start INTEGER NOT NULL DEFAULT 1 CHECK (fiscal_year_start BETWEEN 1 AND 12),
  sales_threshold NUMERIC(12, 2) NOT NULL DEFAULT 10000.00 CHECK (sales_threshold >= 0),
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Least-privilege connector grants (read/upsert rows only, no DELETE or TRUNCATE).
GRANT SELECT, INSERT, UPDATE ON public.company_settings TO stockroom_app;
REVOKE TRUNCATE, DELETE, REFERENCES, TRIGGER ON public.company_settings FROM PUBLIC, stockroom_app;
REVOKE TRUNCATE ON public.company_settings FROM neondb_owner;

-- Enforce row-level security for every caller, including table owners.
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation ON public.company_settings;
CREATE POLICY tenant_isolation ON public.company_settings
  AS PERMISSIVE
  FOR ALL
  TO stockroom_app
  USING (org_id = nullif(current_setting('app.tenant_id', true), ''))
  WITH CHECK (org_id = nullif(current_setting('app.tenant_id', true), ''));
