-- Migration 0004: Third Normal Form (3NF)
-- Rules broken in 2NF staging tables:
--   • staging.orders_2nf has a transitive dependency:
--       (org_id, order_id) -> customer_id -> (customer_name, customer_email, customer_city).
--     Repeating customer attributes on every order caused CUST-101 (Karachi Foods) to
--     drift between 'Karachi' and 'Lahore'.
--   • staging.products_2nf repeats category_name as free text rather than referencing
--     a dedicated categories entity, allowing typos like 'Hot Drinks' vs 'Beverages'.
--
-- Fix in 3NF (final public tables):
--   • public.categories  (PK: org_id, category_id; UNIQUE: org_id, name)
--   • public.customers   (PK: org_id, customer_id; UNIQUE: org_id, email)
--   • public.products    (PK: org_id, product_id; FK -> categories including org_id)
--   • public.orders      (PK: org_id, order_id;   FK -> customers including org_id)
--   • public.order_items (PK: org_id, order_id, line_number; FKs -> orders & products including org_id)
--
-- Deliberate 3NF exception ("copy on purpose"):
--   • public.order_items.unit_price retains the historical sale price at the time the
--     order was placed, so updating products.catalog_unit_price never rewrites past invoices.

CREATE TABLE IF NOT EXISTS public.categories (
  org_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, category_id),
  UNIQUE (org_id, name)
);

CREATE TABLE IF NOT EXISTS public.customers (
  org_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  email TEXT NOT NULL CHECK (position('@' IN email) > 1),
  city TEXT NOT NULL CHECK (char_length(trim(city)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, customer_id),
  UNIQUE (org_id, email)
);

CREATE TABLE IF NOT EXISTS public.products (
  org_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  catalog_unit_price NUMERIC(10, 2) NOT NULL CHECK (catalog_unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, product_id),
  UNIQUE (org_id, name),
  FOREIGN KEY (org_id, category_id)
    REFERENCES public.categories (org_id, category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.orders (
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  order_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'fulfilled', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, order_id),
  FOREIGN KEY (org_id, customer_id)
    REFERENCES public.customers (org_id, customer_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.order_items (
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (org_id, order_id, line_number),
  UNIQUE (org_id, order_id, product_id),
  FOREIGN KEY (org_id, order_id)
    REFERENCES public.orders (org_id, order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (org_id, product_id)
    REFERENCES public.products (org_id, product_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_products_org_category
  ON public.products (org_id, category_id);
CREATE INDEX IF NOT EXISTS idx_orders_org_date
  ON public.orders (org_id, order_date DESC);
CREATE INDEX IF NOT EXISTS idx_orders_org_customer
  ON public.orders (org_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_org_product
  ON public.order_items (org_id, product_id);

-- Load normalized demo tenant data deterministically from staging.
INSERT INTO public.categories (org_id, category_id, name)
SELECT DISTINCT
  org_id,
  'CAT-' || upper(regexp_replace(trim(category_name), '[^a-zA-Z0-9]+', '-', 'g')) AS category_id,
  trim(category_name) AS name
FROM staging.products_2nf
ON CONFLICT (org_id, category_id) DO NOTHING;

INSERT INTO public.customers (org_id, customer_id, name, email, city)
WITH city_votes AS (
  SELECT
    org_id,
    customer_id,
    customer_city,
    COUNT(*) AS freq,
    MAX(order_date) AS latest_date
  FROM staging.sales_1nf
  GROUP BY org_id, customer_id, customer_city
),
canonical_city AS (
  SELECT DISTINCT ON (org_id, customer_id)
    org_id,
    customer_id,
    customer_city AS city
  FROM city_votes
  ORDER BY org_id, customer_id, freq DESC, latest_date DESC, customer_city ASC
),
latest_customer AS (
  SELECT DISTINCT ON (org_id, customer_id)
    org_id,
    customer_id,
    customer_name AS name,
    customer_email AS email
  FROM staging.orders_2nf
  ORDER BY org_id, customer_id, order_date DESC, order_id DESC
)
SELECT
  lc.org_id,
  lc.customer_id,
  lc.name,
  lc.email,
  cc.city
FROM latest_customer lc
INNER JOIN canonical_city cc
  ON cc.org_id = lc.org_id AND cc.customer_id = lc.customer_id
ON CONFLICT (org_id, customer_id) DO NOTHING;

INSERT INTO public.products (
  org_id,
  product_id,
  category_id,
  name,
  catalog_unit_price
)
SELECT
  p.org_id,
  p.product_id,
  c.category_id,
  p.product_name AS name,
  p.catalog_unit_price
FROM staging.products_2nf p
INNER JOIN public.categories c
  ON c.org_id = p.org_id AND c.name = trim(p.category_name)
ON CONFLICT (org_id, product_id) DO NOTHING;

INSERT INTO public.orders (org_id, order_id, customer_id, order_date, status)
SELECT
  org_id,
  order_id,
  customer_id,
  order_date,
  order_status AS status
FROM staging.orders_2nf
ON CONFLICT (org_id, order_id) DO NOTHING;

INSERT INTO public.order_items (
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
FROM staging.order_items_2nf
ON CONFLICT (org_id, order_id, line_number) DO NOTHING;
