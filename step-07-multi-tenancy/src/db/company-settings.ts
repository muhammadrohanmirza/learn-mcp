import { tenantKey, type TenantContext } from "../tenant";
import { forTenant, type TenantExecutionContext } from "./tenant-router";
import type { QueryRunner } from "./sales-queries";

export type CompanySettings = {
  organizationId: string;
  currency: string;
  fiscalYearStart: number;
  salesThreshold: number;
  isDefault: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
};

export type CompanySettingsResult = CompanySettings & {
  cacheStatus: "hit" | "miss" | "bypassed";
  cacheKey: string;
};

export interface UpdateCompanySettingsInput {
  currency?: string;
  fiscalYearStart?: number;
  salesThreshold?: number;
}

export const DEFAULT_COMPANY_SETTINGS = {
  currency: "USD",
  fiscalYearStart: 1,
  salesThreshold: 10000,
} as const;

const SETTINGS_KV_TTL_SECONDS = 60;

interface CompanySettingsRow extends Record<string, unknown> {
  org_id: string;
  currency: string;
  fiscal_year_start: number;
  sales_threshold: string | number;
  updated_by: string | null;
  updated_at: string | Date | null;
}

function normalizeRow(orgId: string, row?: CompanySettingsRow): CompanySettings {
  if (!row) {
    return {
      organizationId: orgId,
      currency: DEFAULT_COMPANY_SETTINGS.currency,
      fiscalYearStart: DEFAULT_COMPANY_SETTINGS.fiscalYearStart,
      salesThreshold: DEFAULT_COMPANY_SETTINGS.salesThreshold,
      isDefault: true,
      updatedBy: null,
      updatedAt: null,
    };
  }

  return {
    organizationId: row.org_id,
    currency: String(row.currency),
    fiscalYearStart: Number(row.fiscal_year_start),
    salesThreshold: Number(row.sales_threshold),
    isDefault: false,
    updatedBy: row.updated_by ?? null,
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : row.updated_at ?? null,
  };
}

/**
 * Queries company settings from Neon inside `forTenant` (forced RLS).
 */
export async function fetchCompanySettingsFromDb(
  query: QueryRunner,
  orgId: string
): Promise<CompanySettings> {
  const rows = await query<CompanySettingsRow>(
    `SELECT org_id, currency, fiscal_year_start, sales_threshold, updated_by, updated_at
     FROM public.company_settings
     WHERE org_id = $1
     LIMIT 1`,
    [orgId]
  );
  return normalizeRow(orgId, rows[0]);
}

/**
 * Upserts company settings in Neon inside `forTenant` (`WITH CHECK` enforces `org_id`).
 */
export async function upsertCompanySettingsInDb(
  query: QueryRunner,
  orgId: string,
  userId: string,
  input: UpdateCompanySettingsInput
): Promise<CompanySettings> {
  const current = await fetchCompanySettingsFromDb(query, orgId);
  const nextCurrency = (input.currency ?? current.currency).toUpperCase();
  const nextFiscalStart = input.fiscalYearStart ?? current.fiscalYearStart;
  const nextThreshold = input.salesThreshold ?? current.salesThreshold;

  const rows = await query<CompanySettingsRow>(
    `INSERT INTO public.company_settings (
       org_id, currency, fiscal_year_start, sales_threshold, updated_by, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (org_id) DO UPDATE SET
       currency = EXCLUDED.currency,
       fiscal_year_start = EXCLUDED.fiscal_year_start,
       sales_threshold = EXCLUDED.sales_threshold,
       updated_by = EXCLUDED.updated_by,
       updated_at = now()
     RETURNING org_id, currency, fiscal_year_start, sales_threshold, updated_by, updated_at`,
    [orgId, nextCurrency, nextFiscalStart, nextThreshold, userId]
  );

  return normalizeRow(orgId, rows[0]);
}

/**
 * Reads the authenticated company's settings, checking tenant-scoped Workers KV
 * (`tenantKey(tenant, "settings")`) before falling back to Neon via `forTenant`.
 */
export async function getCompanySettings(
  ctx: TenantExecutionContext & {
    auth: TenantContext;
    env: TenantExecutionContext["env"] & { COMPANY_SETTINGS?: KVNamespace };
  }
): Promise<CompanySettingsResult> {
  const kv = ctx.env.COMPANY_SETTINGS;
  const cacheKey = tenantKey(ctx.auth, "settings");

  if (kv) {
    const cached = await kv.get<CompanySettings>(cacheKey, "json");
    if (cached && cached.organizationId === ctx.auth.orgId) {
      return {
        ...cached,
        cacheStatus: "hit",
        cacheKey,
      };
    }
  }

  const fromDb = await forTenant(ctx, (tx) =>
    fetchCompanySettingsFromDb(tx.query, tx.orgId)
  );

  if (kv) {
    await kv.put(cacheKey, JSON.stringify(fromDb), {
      expirationTtl: SETTINGS_KV_TTL_SECONDS,
    });
  }

  return {
    ...fromDb,
    cacheStatus: kv ? "miss" : "bypassed",
    cacheKey,
  };
}

/**
 * Updates company settings in Neon inside `forTenant` and invalidates the
 * tenant's KV cache key (`tenantKey(tenant, "settings")`) immediately afterward.
 * Callers must enforce `tenant.role === "admin"` before invoking this helper.
 */
export async function updateCompanySettings(
  ctx: TenantExecutionContext & {
    auth: TenantContext;
    env: TenantExecutionContext["env"] & { COMPANY_SETTINGS?: KVNamespace };
  },
  input: UpdateCompanySettingsInput
): Promise<CompanySettingsResult> {
  const updated = await forTenant(ctx, (tx) =>
    upsertCompanySettingsInDb(tx.query, tx.orgId, tx.userId, input)
  );

  const kv = ctx.env.COMPANY_SETTINGS;
  const cacheKey = tenantKey(ctx.auth, "settings");
  if (kv) {
    await kv.delete(cacheKey);
  }

  return {
    ...updated,
    cacheStatus: kv ? "miss" : "bypassed",
    cacheKey,
  };
}
