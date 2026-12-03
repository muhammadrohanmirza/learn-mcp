-- Migration 0002: First Normal Form (1NF)
-- Rule broken in staging.flat_sales:
--   • 3 rows (ORD-2025-004, ORD-2025-009, ORD-2025-013) store multiple comma-separated
--     products and categories inside a single cell.
--   • No natural composite key exists on order line items without row_id.
--
-- Fix in 1NF:
--   • Split every multi-product cell into atomic single-product rows using unnest()
--     WITH ORDINALITY, preserving every item and matching unit prices deterministically
--     from single-product lines in staging.flat_sales.
--   • Enforce atomic columns and composite primary key (org_id, order_id, line_number).

CREATE TABLE IF NOT EXISTS staging.sales_1nf (
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  order_date DATE NOT NULL,
  order_status TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_city TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
  source_row_id INTEGER NOT NULL,
  PRIMARY KEY (org_id, order_id, line_number)
);

INSERT INTO staging.sales_1nf (
  org_id,
  order_id,
  line_number,
  order_date,
  order_status,
  customer_id,
  customer_name,
  customer_email,
  customer_city,
  product_id,
  product_name,
  category_name,
  unit_price,
  quantity,
  line_total,
  source_row_id
)
WITH exploded AS (
  SELECT
    f.row_id AS source_row_id,
    f.org_id,
    f.order_id,
    f.order_date,
    f.order_status,
    f.customer_id,
    f.customer_name,
    f.customer_email,
    f.customer_city,
    trim(u.prod_id) AS product_id,
    trim(u.prod_name) AS product_name,
    trim(u.cat_name) AS category_name,
    u.ord AS item_ord,
    (f.product_name LIKE '%,%') AS is_packed_cell,
    f.unit_price AS raw_unit_price,
    f.quantity
  FROM staging.flat_sales f
  CROSS JOIN LATERAL unnest(
    string_to_array(f.product_id, ','),
    string_to_array(f.product_name, ','),
    string_to_array(f.category_name, ',')
  ) WITH ORDINALITY AS u(prod_id, prod_name, cat_name, ord)
),
priced AS (
  SELECT
    e.*,
    ROW_NUMBER() OVER (
      PARTITION BY e.org_id, e.order_id
      ORDER BY e.source_row_id ASC, e.item_ord ASC
    ) AS line_number,
    CASE
      WHEN NOT e.is_packed_cell THEN e.raw_unit_price
      ELSE COALESCE(
        (
          SELECT s.unit_price
          FROM staging.flat_sales s
          WHERE s.org_id = e.org_id
            AND s.product_id = e.product_id
            AND s.product_name NOT LIKE '%,%'
            AND s.order_date <= e.order_date
          ORDER BY s.order_date DESC, s.row_id DESC
          LIMIT 1
        ),
        (
          SELECT s.unit_price
          FROM staging.flat_sales s
          WHERE s.org_id = e.org_id
            AND s.product_id = e.product_id
            AND s.product_name NOT LIKE '%,%'
          ORDER BY s.order_date ASC, s.row_id ASC
          LIMIT 1
        )
      )
    END AS resolved_unit_price
  FROM exploded e
)
SELECT
  org_id,
  order_id,
  line_number,
  order_date,
  order_status,
  customer_id,
  customer_name,
  customer_email,
  customer_city,
  product_id,
  product_name,
  category_name,
  resolved_unit_price AS unit_price,
  quantity,
  (resolved_unit_price * quantity)::NUMERIC(10, 2) AS line_total,
  source_row_id
FROM priced
ON CONFLICT (org_id, order_id, line_number) DO NOTHING;
