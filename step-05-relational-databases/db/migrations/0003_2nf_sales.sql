-- Migration 0003: Second Normal Form (2NF)
-- Rule broken in staging.sales_1nf (composite PK: org_id, order_id, line_number):
--   • order_date, order_status, customer_id, customer_name, customer_email, and
--     customer_city depend only on (org_id, order_id), not on line_number.
--   • product_name and category_name depend only on (org_id, product_id), not on the order.
--
-- Fix in 2NF:
--   • Split order header attributes into staging.orders_2nf (PK: org_id, order_id).
--   • Split product catalog attributes into staging.products_2nf (PK: org_id, product_id),
--     resolving category drift deterministically by highest occurrence count.
--   • Keep line-level facts (product_id, quantity, historical unit_price) in
--     staging.order_items_2nf with composite foreign keys including org_id.

CREATE TABLE IF NOT EXISTS staging.orders_2nf (
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  order_date DATE NOT NULL,
  order_status TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_city TEXT NOT NULL,
  PRIMARY KEY (org_id, order_id)
);

CREATE TABLE IF NOT EXISTS staging.products_2nf (
  org_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  catalog_unit_price NUMERIC(10, 2) NOT NULL CHECK (catalog_unit_price >= 0),
  PRIMARY KEY (org_id, product_id)
);

CREATE TABLE IF NOT EXISTS staging.order_items_2nf (
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (org_id, order_id, line_number),
  FOREIGN KEY (org_id, order_id)
    REFERENCES staging.orders_2nf (org_id, order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (org_id, product_id)
    REFERENCES staging.products_2nf (org_id, product_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

INSERT INTO staging.orders_2nf (
  org_id,
  order_id,
  order_date,
  order_status,
  customer_id,
  customer_name,
  customer_email,
  customer_city
)
SELECT DISTINCT ON (org_id, order_id)
  org_id,
  order_id,
  order_date,
  order_status,
  customer_id,
  customer_name,
  customer_email,
  customer_city
FROM staging.sales_1nf
ORDER BY org_id, order_id, line_number ASC
ON CONFLICT (org_id, order_id) DO NOTHING;

INSERT INTO staging.products_2nf (
  org_id,
  product_id,
  product_name,
  category_name,
  catalog_unit_price
)
WITH category_votes AS (
  SELECT
    org_id,
    product_id,
    category_name,
    COUNT(*) AS freq,
    MAX(order_date) AS latest_date
  FROM staging.sales_1nf
  GROUP BY org_id, product_id, category_name
),
canonical_category AS (
  SELECT DISTINCT ON (org_id, product_id)
    org_id,
    product_id,
    category_name
  FROM category_votes
  ORDER BY org_id, product_id, freq DESC, latest_date DESC, category_name ASC
),
latest_product AS (
  SELECT DISTINCT ON (org_id, product_id)
    org_id,
    product_id,
    product_name,
    unit_price AS catalog_unit_price
  FROM staging.sales_1nf
  ORDER BY org_id, product_id, order_date DESC, source_row_id DESC
)
SELECT
  lp.org_id,
  lp.product_id,
  lp.product_name,
  cc.category_name,
  lp.catalog_unit_price
FROM latest_product lp
INNER JOIN canonical_category cc
  ON cc.org_id = lp.org_id AND cc.product_id = lp.product_id
ON CONFLICT (org_id, product_id) DO NOTHING;

INSERT INTO staging.order_items_2nf (
  org_id,
  order_id,
  line_number,
  product_id,
  quantity,
  unit_price
)
SELECT
  org_id,
  order_id,
  line_number,
  product_id,
  quantity,
  unit_price
FROM staging.sales_1nf
ON CONFLICT (org_id, order_id, line_number) DO NOTHING;
