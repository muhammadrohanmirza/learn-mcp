-- Migration 0001: Original unnormalized staging table before 1NF, 2NF, and 3NF.
-- Holds a year (2025) of flat sales spreadsheet rows for the Stockroom demo company:
--   • Each row repeats customer details (name, email, city) and product details
--     (name, category, price), causing update, insert, and delete anomalies.
--   • Several rows pack multiple products into a single cell (violating 1NF).
--   • Customer CUST-101 (Karachi Foods) has conflicting cities across rows.
-- Subsequent migrations (0002–0004) will normalize this dataset into 1NF -> 2NF -> 3NF.

CREATE SCHEMA IF NOT EXISTS staging;

CREATE TABLE IF NOT EXISTS staging.flat_sales (
  row_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  org_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  order_date DATE NOT NULL,
  order_status TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_city TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category_name TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  line_total NUMERIC(10, 2) NOT NULL
);

-- Year of realistic flat sales data loaded into the 'demo' tenant.
INSERT INTO staging.flat_sales (
  org_id,
  order_id,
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
  line_total
) VALUES
  -- January 2025: multi-line order for Karachi Foods
  ('demo', 'ORD-2025-001', '2025-01-14', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Karachi', 'PRD-201', 'Basmati Rice 25kg', 'Grains', 48.00, 10, 480.00),
  ('demo', 'ORD-2025-001', '2025-01-14', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Karachi', 'PRD-202', 'Canola Cooking Oil 5L', 'Edible Oils', 14.50, 20, 290.00),
  -- February 2025
  ('demo', 'ORD-2025-002', '2025-02-09', 'fulfilled', 'CUST-102', 'Lahore Cash & Carry', 'purchasing@lahorecc.pk', 'Lahore', 'PRD-203', 'Masala Chai Bulk 5kg', 'Beverages', 32.00, 8, 256.00),
  ('demo', 'ORD-2025-003', '2025-02-21', 'fulfilled', 'CUST-103', 'Islamabad Fresh Mart', 'buyer@isbfresh.pk', 'Islamabad', 'PRD-205', 'Whole Wheat Flour 20kg', 'Grains', 19.00, 15, 285.00),
  -- March 2025: 1NF violation #1 (multiple products packed into a single cell)
  ('demo', 'ORD-2025-004', '2025-03-19', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Karachi', 'PRD-201, PRD-202', 'Basmati Rice 25kg, Canola Cooking Oil 5L', 'Grains, Edible Oils', 62.50, 5, 312.50),
  -- April 2025
  ('demo', 'ORD-2025-005', '2025-04-11', 'fulfilled', 'CUST-104', 'Peshawar Grocers', 'supply@peshawargrocers.pk', 'Peshawar', 'PRD-204', 'Green Cardamom 1kg', 'Spices', 29.00, 6, 174.00),
  ('demo', 'ORD-2025-005', '2025-04-11', 'fulfilled', 'CUST-104', 'Peshawar Grocers', 'supply@peshawargrocers.pk', 'Peshawar', 'PRD-206', 'Mineral Water Case 24x500ml', 'Beverages', 6.50, 40, 260.00),
  -- May 2025: category drift ('Hot Drinks' instead of 'Beverages' on PRD-203)
  ('demo', 'ORD-2025-006', '2025-05-06', 'fulfilled', 'CUST-102', 'Lahore Cash & Carry', 'purchasing@lahorecc.pk', 'Lahore', 'PRD-203', 'Masala Chai Bulk 5kg', 'Hot Drinks', 32.00, 12, 384.00),
  -- June 2025
  ('demo', 'ORD-2025-007', '2025-06-18', 'fulfilled', 'CUST-105', 'Multan Corner Store', 'owner@multancorner.pk', 'Multan', 'PRD-205', 'Whole Wheat Flour 20kg', 'Grains', 19.00, 25, 475.00),
  ('demo', 'ORD-2025-008', '2025-06-27', 'fulfilled', 'CUST-103', 'Islamabad Fresh Mart', 'buyer@isbfresh.pk', 'Islamabad', 'PRD-202', 'Canola Cooking Oil 5L', 'Edible Oils', 14.50, 30, 435.00),
  -- July 2025: 1NF violation #2 + update anomaly (Karachi Foods recorded as 'Lahore')
  ('demo', 'ORD-2025-009', '2025-07-08', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Lahore', 'PRD-203, PRD-206', 'Masala Chai Bulk 5kg, Mineral Water Case 24x500ml', 'Beverages, Beverages', 38.50, 4, 154.00),
  -- August 2025: catalog price increase on Basmati Rice 25kg (48.00 -> 52.00)
  ('demo', 'ORD-2025-010', '2025-08-15', 'fulfilled', 'CUST-102', 'Lahore Cash & Carry', 'purchasing@lahorecc.pk', 'Lahore', 'PRD-201', 'Basmati Rice 25kg', 'Grains', 52.00, 14, 728.00),
  ('demo', 'ORD-2025-010', '2025-08-15', 'fulfilled', 'CUST-102', 'Lahore Cash & Carry', 'purchasing@lahorecc.pk', 'Lahore', 'PRD-204', 'Green Cardamom 1kg', 'Spices', 29.00, 4, 116.00),
  -- September 2025
  ('demo', 'ORD-2025-011', '2025-09-12', 'fulfilled', 'CUST-104', 'Peshawar Grocers', 'supply@peshawargrocers.pk', 'Peshawar', 'PRD-202', 'Canola Cooking Oil 5L', 'Edible Oils', 14.50, 24, 348.00),
  ('demo', 'ORD-2025-012', '2025-09-29', 'fulfilled', 'CUST-105', 'Multan Corner Store', 'owner@multancorner.pk', 'Multan', 'PRD-206', 'Mineral Water Case 24x500ml', 'Beverages', 6.50, 50, 325.00),
  -- October 2025: 1NF violation #3 + conflicting city on CUST-101 ('Lahore')
  ('demo', 'ORD-2025-013', '2025-10-22', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Lahore', 'PRD-204, PRD-205', 'Green Cardamom 1kg, Whole Wheat Flour 20kg', 'Spices, Grains', 48.00, 3, 144.00),
  -- November 2025: single-row product (PRD-207 Saffron Gift Tin) illustrating delete anomaly
  ('demo', 'ORD-2025-014', '2025-11-17', 'cancelled', 'CUST-103', 'Islamabad Fresh Mart', 'buyer@isbfresh.pk', 'Islamabad', 'PRD-207', 'Saffron Gift Tin 250g', 'Spices', 95.00, 2, 190.00),
  -- December 2025
  ('demo', 'ORD-2025-015', '2025-12-10', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Karachi', 'PRD-201', 'Basmati Rice 25kg', 'Grains', 52.00, 20, 1040.00),
  ('demo', 'ORD-2025-015', '2025-12-10', 'fulfilled', 'CUST-101', 'Karachi Foods', 'orders@karachifoods.pk', 'Karachi', 'PRD-203', 'Masala Chai Bulk 5kg', 'Beverages', 32.00, 10, 320.00);
