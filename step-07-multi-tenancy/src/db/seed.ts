export type SqlRunner = (
  sqlText: string,
  params?: unknown[]
) => Promise<Record<string, unknown>[]>;

export interface SeedResult {
  orgId: string;
  stagingRows: number;
  categories: number;
  customers: number;
  products: number;
  orders: number;
  orderItems: number;
}

/**
 * Validates that a target company org_id is present and never silently uses
 * the template 'demo' tenant as a signed-in user's organization.
 */
export function validateTargetOrgId(orgId: string): string {
  const trimmed = orgId.trim();
  if (!trimmed) {
    throw new Error("Target organization ID must not be empty.");
  }
  if (trimmed === "demo") {
    throw new Error(
      "Cannot seed into 'demo' directly; provide an authenticated company organization ID."
    );
  }
  return trimmed;
}

/**
 * Idempotently copies the Stockroom demo sales dataset (staging.flat_sales +
 * normalized 3NF tables) into an authenticated organization (`orgId`).
 * Safe to run repeatedly without creating duplicate rows or leaking across tenants.
 */
export async function seedOrganizationSalesData(
  runSql: SqlRunner,
  targetOrgId: string
): Promise<SeedResult> {
  const orgId = validateTargetOrgId(targetOrgId);

  // Copy staging.flat_sales rows only if this org has no staging rows yet,
  // so repeated runs remain idempotent (staging.flat_sales uses identity row_id).
  await runSql(
    `INSERT INTO staging.flat_sales (
       org_id, order_id, order_date, order_status,
       customer_id, customer_name, customer_email, customer_city,
       product_id, product_name, category_name,
       unit_price, quantity, line_total
     )
     SELECT
       $1, order_id, order_date, order_status,
       customer_id, customer_name, customer_email, customer_city,
       product_id, product_name, category_name,
       unit_price, quantity, line_total
     FROM staging.flat_sales
     WHERE org_id = 'demo'
       AND NOT EXISTS (
         SELECT 1 FROM staging.flat_sales existing WHERE existing.org_id = $1
       )`,
    [orgId]
  );

  // Copy 3NF tables in dependency order with composite conflict keys.
  await runSql(
    `INSERT INTO public.categories (org_id, category_id, name)
     SELECT $1, category_id, name
     FROM public.categories
     WHERE org_id = 'demo'
     ON CONFLICT (org_id, category_id) DO NOTHING`,
    [orgId]
  );

  await runSql(
    `INSERT INTO public.customers (org_id, customer_id, name, email, city)
     SELECT $1, customer_id, name, email, city
     FROM public.customers
     WHERE org_id = 'demo'
     ON CONFLICT (org_id, customer_id) DO NOTHING`,
    [orgId]
  );

  await runSql(
    `INSERT INTO public.products (org_id, product_id, category_id, name, catalog_unit_price)
     SELECT $1, product_id, category_id, name, catalog_unit_price
     FROM public.products
     WHERE org_id = 'demo'
     ON CONFLICT (org_id, product_id) DO NOTHING`,
    [orgId]
  );

  await runSql(
    `INSERT INTO public.orders (org_id, order_id, customer_id, order_date, status)
     SELECT $1, order_id, customer_id, order_date, status
     FROM public.orders
     WHERE org_id = 'demo'
     ON CONFLICT (org_id, order_id) DO NOTHING`,
    [orgId]
  );

  await runSql(
    `INSERT INTO public.order_items (org_id, order_id, line_number, product_id, quantity, unit_price)
     SELECT $1, order_id, line_number, product_id, quantity, unit_price
     FROM public.order_items
     WHERE org_id = 'demo'
     ON CONFLICT (org_id, order_id, line_number) DO NOTHING`,
    [orgId]
  );

  const countRows = await runSql(
    `SELECT
       (SELECT COUNT(*)::int FROM staging.flat_sales WHERE org_id = $1) AS staging_rows,
       (SELECT COUNT(*)::int FROM public.categories WHERE org_id = $1) AS categories,
       (SELECT COUNT(*)::int FROM public.customers WHERE org_id = $1) AS customers,
       (SELECT COUNT(*)::int FROM public.products WHERE org_id = $1) AS products,
       (SELECT COUNT(*)::int FROM public.orders WHERE org_id = $1) AS orders,
       (SELECT COUNT(*)::int FROM public.order_items WHERE org_id = $1) AS order_items`,
    [orgId]
  );

  const counts = countRows[0] ?? {};
  return {
    orgId,
    stagingRows: Number(counts.staging_rows ?? 0),
    categories: Number(counts.categories ?? 0),
    customers: Number(counts.customers ?? 0),
    products: Number(counts.products ?? 0),
    orders: Number(counts.orders ?? 0),
    orderItems: Number(counts.order_items ?? 0),
  };
}
