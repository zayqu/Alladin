-- Phone / accessories demo data for Alladin (MariaDB / MySQL).
-- Derived from export alladin.sql (May 10, 2026). Safe to re-run:
--   - Deletes demo orders DEMO-ALLADIN-* (CASCADE removes items, payments, shipment events).
--   - Deletes wishlists + product_reviews for *.demo@example.com users.
--   - Deletes product_images where path LIKE 'seed/%'.
--   - Upserts brands, categories, coupons, demo users, products; re-inserts images, orders, reviews, wishlists.
--
-- Prerequisites: base tables from Laravel migrations; roles (admin, customer); currencies + shipping_locations
-- (run default seeders once, or import a base dump). Run `01_patch_product_images_columns.sql` first if your
-- `product_images` table has no `image_url` / `is_primary` columns.
--
-- In phpMyAdmin: select database `alladin`, then Import this file (or paste and Go).

START TRANSACTION;

/* ---- tear down prior demo rows (order FK children cascade) ---- */
DELETE FROM orders WHERE order_number LIKE 'DEMO-ALLADIN-%';

DELETE w FROM wishlists w
INNER JOIN users u ON u.id = w.user_id
WHERE u.email LIKE '%.demo@example.com';

DELETE pr FROM product_reviews pr
INNER JOIN users u ON u.id = pr.user_id
WHERE u.email LIKE '%.demo@example.com';

DELETE FROM product_images WHERE path LIKE 'seed/%';

/* ---- brands (slug unique) ---- */
INSERT INTO brands (name, slug, logo_path, description, is_active, deleted_at, created_at, updated_at) VALUES
('Samsung', 'samsung', NULL, 'Samsung mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Apple', 'apple', NULL, 'Apple mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Xiaomi', 'xiaomi', NULL, 'Xiaomi mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Tecno', 'tecno', NULL, 'Tecno mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Infinix', 'infinix', NULL, 'Infinix mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Oppo', 'oppo', NULL, 'Oppo mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Realme', 'realme', NULL, 'Realme mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Nokia', 'nokia', NULL, 'Nokia mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Anker', 'anker', NULL, 'Anker mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('JBL', 'jbl', NULL, 'JBL mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Baseus', 'baseus', NULL, 'Baseus mobile accessories and devices.', 1, NULL, NOW(), NOW()),
('Belkin', 'belkin', NULL, 'Belkin mobile accessories and devices.', 1, NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  is_active = VALUES(is_active),
  deleted_at = NULL,
  updated_at = VALUES(updated_at);

/* ---- categories (slug unique) ---- */
INSERT INTO categories (parent_id, name, slug, description, sort_order, is_active, deleted_at, created_at, updated_at) VALUES
(NULL, 'Smartphones', 'smartphones', 'Android & iOS phones', 10, 1, NULL, NOW(), NOW()),
(NULL, 'Feature phones', 'feature-phones', 'Classic keypad phones', 20, 1, NULL, NOW(), NOW()),
(NULL, 'Cases & covers', 'cases-covers', 'Protective cases', 30, 1, NULL, NOW(), NOW()),
(NULL, 'Screen protectors', 'screen-protectors', 'Glass & film', 40, 1, NULL, NOW(), NOW()),
(NULL, 'Chargers & cables', 'chargers-cables', 'USB-C, Lightning, wall adapters', 50, 1, NULL, NOW(), NOW()),
(NULL, 'Power banks', 'power-banks', 'Portable batteries', 60, 1, NULL, NOW(), NOW()),
(NULL, 'Audio', 'audio', 'Earbuds & speakers', 70, 1, NULL, NOW(), NOW()),
(NULL, 'Wearables', 'wearables', 'Smartwatches & bands', 80, 1, NULL, NOW(), NOW()),
(NULL, 'Memory & storage', 'memory-storage', 'microSD cards & OTG', 90, 1, NULL, NOW(), NOW()),
(NULL, 'Mounts & holders', 'mounts-holders', 'Car & desk phone holders', 100, 1, NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  parent_id = VALUES(parent_id),
  name = VALUES(name),
  description = VALUES(description),
  sort_order = VALUES(sort_order),
  is_active = VALUES(is_active),
  deleted_at = NULL,
  updated_at = VALUES(updated_at);

/* ---- coupons (code unique) ---- */
INSERT INTO coupons (code, type, value, minimum_order_tzs, maximum_discount_tzs, usage_limit, usage_count, is_active, expires_at, deleted_at, created_at, updated_at) VALUES
('PHONE10', 'percentage', 10.00, 150000.00, 150000.00, 500, 3, 1, '2026-11-09 21:02:41', NULL, NOW(), NOW()),
('CASES5000', 'fixed', 5000.00, 40000.00, NULL, NULL, 0, 1, NULL, NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  type = VALUES(type),
  value = VALUES(value),
  minimum_order_tzs = VALUES(minimum_order_tzs),
  maximum_discount_tzs = VALUES(maximum_discount_tzs),
  usage_limit = VALUES(usage_limit),
  is_active = VALUES(is_active),
  expires_at = VALUES(expires_at),
  deleted_at = NULL,
  updated_at = VALUES(updated_at);

/* ---- demo customers (email unique); password bcrypt = "password" ---- */
INSERT INTO users (role_id, name, email, email_verified_at, password, country_code, phone, remember_token, created_at, updated_at, deleted_at) VALUES
((SELECT r.id FROM roles r WHERE r.name = 'customer' LIMIT 1), 'Neema Mwalimu', 'neema.demo@example.com', NULL, '$2y$12$8YY0uYOldE41pNWC2oVJaeAwi.8r1EdaVSSfahCV86dBYVb2OOAt.', '+255', '712100001', NULL, NOW(), NOW(), NULL),
((SELECT r.id FROM roles r WHERE r.name = 'customer' LIMIT 1), 'Juma Omar', 'juma.demo@example.com', NULL, '$2y$12$iDhzl62AzEwJ3xas1hTkZu5avwUgNfziONce/RDJ10mydGRVZ6ZfO', '+255', '712100002', NULL, NOW(), NOW(), NULL),
((SELECT r.id FROM roles r WHERE r.name = 'customer' LIMIT 1), 'Salma Kijichi', 'salma.demo@example.com', NULL, '$2y$12$V9L9DhBf.I8CsHaZo9fL.uhZB0GI7JYhJZPl80VlgDiI73N73O3Dm', '+255', '712100003', NULL, NOW(), NOW(), NULL),
((SELECT r.id FROM roles r WHERE r.name = 'customer' LIMIT 1), 'David Mushi', 'david.demo@example.com', NULL, '$2y$12$BmWFPUND3GK/BCmsXdM9aeGDgA0TyJsyiAqZx3yermP7QLHJwIBwu', '+255', '712100004', NULL, NOW(), NOW(), NULL),
((SELECT r.id FROM roles r WHERE r.name = 'customer' LIMIT 1), 'Grace Mrema', 'grace.demo@example.com', NULL, '$2y$12$n4dys8WXyokaIch/EasAROSMiVE5Rk1rUEC9LFD0zftL3F0W1P9Cm', '+255', '712100005', NULL, NOW(), NOW(), NULL)
ON DUPLICATE KEY UPDATE
  role_id = VALUES(role_id),
  name = VALUES(name),
  password = VALUES(password),
  country_code = VALUES(country_code),
  phone = VALUES(phone),
  deleted_at = NULL,
  updated_at = VALUES(updated_at);

/* ---- products (sku + slug unique); uses category_id / brand_id as in original seed ---- */
INSERT INTO products (category_id, brand_id, name, slug, sku, description, price_tzs, compare_at_price_tzs, stock_quantity, status, sort_order, deleted_at, created_at, updated_at) VALUES
(1, 1, 'Samsung Galaxy S24 Ultra 512GB', 'samsung-galaxy-s24-ultra-512', 'SAM-S24U-512-TZ', 'Flagship with S Pen, 200MP camera, long battery.', 2890000.00, 3200000.00, 18, 'active', 0, NULL, NOW(), NOW()),
(1, 1, 'Samsung Galaxy A55 256GB', 'samsung-galaxy-a55-256', 'SAM-A55-256-BK', 'Mid-range AMOLED, IP67, great cameras.', 890000.00, 950000.00, 42, 'active', 0, NULL, NOW(), NOW()),
(1, 4, 'Tecno Camon 30 256GB', 'tecno-camon-30-256', 'TEC-C30-256', 'Portrait photography focused, fast charging.', 520000.00, NULL, 55, 'active', 0, NULL, NOW(), NOW()),
(1, 5, 'Infinix Note 40 256GB', 'infinix-note-40-256', 'INF-N40-256', '120Hz AMOLED, big battery.', 480000.00, NULL, 38, 'active', 0, NULL, NOW(), NOW()),
(1, 3, 'Xiaomi Redmi Note 13 Pro 256GB', 'xiaomi-redmi-note-13-pro-256', 'XIA-RN13P-256', '200MP main sensor, 67W charging.', 720000.00, 780000.00, 30, 'active', 0, NULL, NOW(), NOW()),
(1, 6, 'Oppo Reno 12 128GB', 'oppo-reno-12-128', 'OPP-R12-128', 'Slim design, portrait engine, 80W SUPERVOOC.', 950000.00, NULL, 22, 'active', 0, NULL, NOW(), NOW()),
(1, 7, 'Realme 12 Pro+ 256GB', 'realme-12-pro-plus-256', 'RLM-12P-256', 'Periscope zoom, curved display.', 680000.00, NULL, 25, 'active', 0, NULL, NOW(), NOW()),
(1, 2, 'iPhone 15 128GB (Certified)', 'iphone-15-128-certified', 'APL-IP15-128-RF', 'USB-C, Dynamic Island, inspected device.', 2400000.00, 2650000.00, 10, 'active', 0, NULL, NOW(), NOW()),
(2, 8, 'Nokia 105 4G', 'nokia-105-4g', 'NOK-105-4G', 'Dual SIM, long standby, loudspeaker.', 65000.00, NULL, 200, 'active', 0, NULL, NOW(), NOW()),
(3, 1, 'Clear case for Galaxy S24 Ultra', 'clear-case-galaxy-s24-ultra', 'SAM-S24U-CLEAR', 'Anti-yellow TPU, raised camera ring.', 42000.00, 55000.00, 120, 'active', 0, NULL, NOW(), NOW()),
(3, 11, 'Silicone case iPhone 15', 'silicone-case-iphone-15', 'BAS-IP15-SIL', 'Soft-touch silicone, MagSafe compatible.', 28000.00, NULL, 85, 'active', 0, NULL, NOW(), NOW()),
(4, 11, 'Tempered glass Galaxy S24 / S24+', 'tempered-glass-galaxy-s24', 'ACC-TG-S24', '9H hardness, install tray included.', 15000.00, NULL, 4, 'active', 0, NULL, NOW(), NOW()),
(5, 9, 'Anker 20W USB-C fast charger', 'anker-20w-usb-c-charger', 'ANK-20W-USBC', 'Compact wall adapter, PowerIQ 3.0.', 45000.00, 52000.00, 150, 'active', 0, NULL, NOW(), NOW()),
(5, 12, 'Braided USB-C cable 2m (60W)', 'usb-c-cable-2m-60w', 'ACC-CABLE-USBC-2M', 'Durable braid, e-marker chip.', 22000.00, NULL, 2, 'active', 0, NULL, NOW(), NOW()),
(6, 9, 'Anker PowerCore 10000mAh', 'anker-powercore-10000', 'ANK-PB-10K', 'Slim 10K, PowerIQ output.', 85000.00, 95000.00, 60, 'active', 0, NULL, NOW(), NOW()),
(6, 3, 'Xiaomi 20000mAh 33W power bank', 'xiaomi-20000mah-power-bank', 'XIA-PB-20K', 'Two-way fast charge, USB-C + USB-A.', 118000.00, NULL, 40, 'active', 0, NULL, NOW(), NOW()),
(7, 10, 'JBL Go 4 Bluetooth speaker', 'jbl-go-4-bluetooth', 'JBL-GO4-BK', 'IP67, punchy bass for the size.', 95000.00, 110000.00, 45, 'active', 0, NULL, NOW(), NOW()),
(7, 1, 'Samsung Galaxy Buds FE', 'samsung-galaxy-buds-fe', 'SAM-BUDS-FE-WH', 'ANC, comfortable fit, long battery.', 220000.00, 250000.00, 33, 'active', 0, NULL, NOW(), NOW()),
(8, 3, 'Xiaomi Smart Band 8', 'xiaomi-smart-band-8', 'XIA-BAND-8', 'AMOLED display, 150+ sport modes.', 95000.00, NULL, 70, 'active', 0, NULL, NOW(), NOW()),
(8, 1, 'Samsung Galaxy Watch FE 44mm', 'samsung-galaxy-watch-fe-44', 'SAM-WFE-44', 'Wear OS, body composition, sleep coaching.', 520000.00, NULL, 15, 'active', 0, NULL, NOW(), NOW()),
(9, 1, 'Samsung EVO Plus microSD 128GB', 'samsung-evo-plus-microsd-128', 'SAM-MICROSD-128', 'U3 V30, adapter included.', 35000.00, NULL, 90, 'active', 0, NULL, NOW(), NOW()),
(10, 11, 'Magnetic car vent phone mount', 'magnetic-car-phone-mount', 'ACC-MOUNT-CAR', 'Strong magnets, fits most vents.', 28000.00, NULL, 100, 'active', 0, NULL, NOW(), NOW()),
(10, 1, 'Samsung Tab accessory kit (draft)', 'samsung-tab-kit-draft', 'SAM-TAB-DRAFT', 'Draft listing — not visible in shop.', 150000.00, NULL, 0, 'draft', 0, NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  category_id = VALUES(category_id),
  brand_id = VALUES(brand_id),
  name = VALUES(name),
  slug = VALUES(slug),
  description = VALUES(description),
  price_tzs = VALUES(price_tzs),
  compare_at_price_tzs = VALUES(compare_at_price_tzs),
  stock_quantity = VALUES(stock_quantity),
  status = VALUES(status),
  sort_order = VALUES(sort_order),
  deleted_at = NULL,
  updated_at = VALUES(updated_at);

/* ---- primary image per product (join by sku) ---- */
INSERT INTO product_images (product_id, path, image_url, sort_order, is_primary, deleted_at, created_at, updated_at)
SELECT p.id, v.path, v.url, 0, 1, NULL, NOW(), NOW()
FROM products p
INNER JOIN (
  SELECT 'SAM-S24U-512-TZ' AS sku, 'seed/sam-s24u-512-tz.jpg' AS path, 'https://picsum.photos/seed/SAM-S24U-512-TZ/600/600' AS url UNION ALL
  SELECT 'SAM-A55-256-BK', 'seed/sam-a55-256-bk.jpg', 'https://picsum.photos/seed/SAM-A55-256-BK/600/600' UNION ALL
  SELECT 'TEC-C30-256', 'seed/tec-c30-256.jpg', 'https://picsum.photos/seed/TEC-C30-256/600/600' UNION ALL
  SELECT 'INF-N40-256', 'seed/inf-n40-256.jpg', 'https://picsum.photos/seed/INF-N40-256/600/600' UNION ALL
  SELECT 'XIA-RN13P-256', 'seed/xia-rn13p-256.jpg', 'https://picsum.photos/seed/XIA-RN13P-256/600/600' UNION ALL
  SELECT 'OPP-R12-128', 'seed/opp-r12-128.jpg', 'https://picsum.photos/seed/OPP-R12-128/600/600' UNION ALL
  SELECT 'RLM-12P-256', 'seed/rlm-12p-256.jpg', 'https://picsum.photos/seed/RLM-12P-256/600/600' UNION ALL
  SELECT 'APL-IP15-128-RF', 'seed/apl-ip15-128-rf.jpg', 'https://picsum.photos/seed/APL-IP15-128-RF/600/600' UNION ALL
  SELECT 'NOK-105-4G', 'seed/nok-105-4g.jpg', 'https://picsum.photos/seed/NOK-105-4G/600/600' UNION ALL
  SELECT 'SAM-S24U-CLEAR', 'seed/sam-s24u-clear.jpg', 'https://picsum.photos/seed/SAM-S24U-CLEAR/600/600' UNION ALL
  SELECT 'BAS-IP15-SIL', 'seed/bas-ip15-sil.jpg', 'https://picsum.photos/seed/BAS-IP15-SIL/600/600' UNION ALL
  SELECT 'ACC-TG-S24', 'seed/acc-tg-s24.jpg', 'https://picsum.photos/seed/ACC-TG-S24/600/600' UNION ALL
  SELECT 'ANK-20W-USBC', 'seed/ank-20w-usbc.jpg', 'https://picsum.photos/seed/ANK-20W-USBC/600/600' UNION ALL
  SELECT 'ACC-CABLE-USBC-2M', 'seed/acc-cable-usbc-2m.jpg', 'https://picsum.photos/seed/ACC-CABLE-USBC-2M/600/600' UNION ALL
  SELECT 'ANK-PB-10K', 'seed/ank-pb-10k.jpg', 'https://picsum.photos/seed/ANK-PB-10K/600/600' UNION ALL
  SELECT 'XIA-PB-20K', 'seed/xia-pb-20k.jpg', 'https://picsum.photos/seed/XIA-PB-20K/600/600' UNION ALL
  SELECT 'JBL-GO4-BK', 'seed/jbl-go4-bk.jpg', 'https://picsum.photos/seed/JBL-GO4-BK/600/600' UNION ALL
  SELECT 'SAM-BUDS-FE-WH', 'seed/sam-buds-fe-wh.jpg', 'https://picsum.photos/seed/SAM-BUDS-FE-WH/600/600' UNION ALL
  SELECT 'XIA-BAND-8', 'seed/xia-band-8.jpg', 'https://picsum.photos/seed/XIA-BAND-8/600/600' UNION ALL
  SELECT 'SAM-WFE-44', 'seed/sam-wfe-44.jpg', 'https://picsum.photos/seed/SAM-WFE-44/600/600' UNION ALL
  SELECT 'SAM-MICROSD-128', 'seed/sam-microsd-128.jpg', 'https://picsum.photos/seed/SAM-MICROSD-128/600/600' UNION ALL
  SELECT 'ACC-MOUNT-CAR', 'seed/acc-mount-car.jpg', 'https://picsum.photos/seed/ACC-MOUNT-CAR/600/600' UNION ALL
  SELECT 'SAM-TAB-DRAFT', 'seed/sam-tab-draft.jpg', 'https://picsum.photos/seed/SAM-TAB-DRAFT/600/600'
) v ON v.sku = p.sku;

/* ---- demo orders (resolve FKs by email / code) ---- */
INSERT INTO orders (
  order_number, user_id, guest_email, guest_phone, customer_name, customer_phone, customer_email,
  shipping_address_line1, shipping_city, shipping_region, shipping_country, shipping_notes,
  payment_method, payment_status, order_status, currency_id, coupon_id, current_shipping_location_id,
  subtotal_tzs, shipping_fee_tzs, discount_tzs, coupon_code, total_tzs, deleted_at, created_at, updated_at
) VALUES
(
  'DEMO-ALLADIN-10001',
  (SELECT u.id FROM users u WHERE u.email = 'neema.demo@example.com' LIMIT 1),
  NULL, NULL, 'Neema Mwalimu', '+255712100001', 'neema.demo@example.com',
  'Mikocheni B, Ali Hassan Mwinyi Rd', 'Dar es Salaam', 'Kinondoni', 'Tanzania', 'Call before delivery',
  'cash_on_delivery', 'paid', 'delivered',
  (SELECT c.id FROM currencies c WHERE c.code = 'TZS' LIMIT 1),
  (SELECT cp.id FROM coupons cp WHERE cp.code = 'PHONE10' LIMIT 1),
  5,
  980000.00, 25000.00, 98000.00, 'PHONE10', 907000.00,
  NULL, '2026-05-04 21:02:41', NOW()
),
(
  'DEMO-ALLADIN-10002',
  (SELECT u.id FROM users u WHERE u.email = 'juma.demo@example.com' LIMIT 1),
  NULL, NULL, 'Juma Omar', '+255712100002', 'juma.demo@example.com',
  'Masaki, Toure Drive', 'Dar es Salaam', 'Kinondoni', 'Tanzania', NULL,
  'selcom', 'paid', 'shipped',
  (SELECT c.id FROM currencies c WHERE c.code = 'TZS' LIMIT 1),
  NULL, 2,
  2890000.00, 35000.00, 0.00, NULL, 2925000.00,
  NULL, '2026-05-07 21:02:42', NOW()
),
(
  'DEMO-ALLADIN-10003',
  (SELECT u.id FROM users u WHERE u.email = 'salma.demo@example.com' LIMIT 1),
  NULL, NULL, 'Salma Kijichi', '+255712100003', 'salma.demo@example.com',
  'Ubungo External, Morogoro Rd', 'Dar es Salaam', 'Ubungo', 'Tanzania', NULL,
  'cash_on_delivery', 'paid', 'awaiting_fulfillment',
  (SELECT c.id FROM currencies c WHERE c.code = 'TZS' LIMIT 1),
  NULL, 1,
  720000.00, 20000.00, 0.00, NULL, 740000.00,
  NULL, '2026-05-08 21:02:42', NOW()
),
(
  'DEMO-ALLADIN-10004',
  (SELECT u.id FROM users u WHERE u.email = 'david.demo@example.com' LIMIT 1),
  NULL, NULL, 'David Mushi', '+255712100004', 'david.demo@example.com',
  'Mwenge, Sam Nujoma Road', 'Dar es Salaam', 'Kinondoni', 'Tanzania', NULL,
  'selcom', 'unpaid', 'pending_payment',
  (SELECT c.id FROM currencies c WHERE c.code = 'TZS' LIMIT 1),
  NULL, NULL,
  285000.00, 15000.00, 0.00, NULL, 300000.00,
  NULL, '2026-05-09 15:02:42', NOW()
);

INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_tzs, line_total_tzs, deleted_at, created_at, updated_at)
SELECT o.id, p.id, p.name, p.sku, 1, p.price_tzs, p.price_tzs, NULL, NOW(), NOW()
FROM orders o
INNER JOIN products p ON p.sku = 'SAM-A55-256-BK'
WHERE o.order_number = 'DEMO-ALLADIN-10001';

INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_tzs, line_total_tzs, deleted_at, created_at, updated_at)
SELECT o.id, p.id, p.name, p.sku, 2, p.price_tzs, p.price_tzs * 2, NULL, NOW(), NOW()
FROM orders o
INNER JOIN products p ON p.sku = 'ANK-20W-USBC'
WHERE o.order_number = 'DEMO-ALLADIN-10001';

INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_tzs, line_total_tzs, deleted_at, created_at, updated_at)
SELECT o.id, p.id, p.name, p.sku, 1, p.price_tzs, p.price_tzs, NULL, NOW(), NOW()
FROM orders o
INNER JOIN products p ON p.sku = 'SAM-S24U-512-TZ'
WHERE o.order_number = 'DEMO-ALLADIN-10002';

INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_tzs, line_total_tzs, deleted_at, created_at, updated_at)
SELECT o.id, p.id, p.name, p.sku, 1, p.price_tzs, p.price_tzs, NULL, NOW(), NOW()
FROM orders o
INNER JOIN products p ON p.sku = 'XIA-RN13P-256'
WHERE o.order_number = 'DEMO-ALLADIN-10003';

INSERT INTO order_items (order_id, product_id, product_name, sku, quantity, unit_price_tzs, line_total_tzs, deleted_at, created_at, updated_at)
SELECT o.id, p.id, p.name, p.sku, 3, p.price_tzs, p.price_tzs * 3, NULL, NOW(), NOW()
FROM orders o
INNER JOIN products p ON p.sku = 'JBL-GO4-BK'
WHERE o.order_number = 'DEMO-ALLADIN-10004';

INSERT INTO payments (order_id, provider, amount_tzs, status, external_reference, raw_payload, deleted_at, created_at, updated_at)
SELECT o.id, 'cod', 907000.00, 'completed', 'DEMO-ALLADIN-PAY-10001', NULL, NULL, NOW(), NOW()
FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';

INSERT INTO payments (order_id, provider, amount_tzs, status, external_reference, raw_payload, deleted_at, created_at, updated_at)
SELECT o.id, 'selcom', 2925000.00, 'completed', 'SEL-3GYMPVPCNB', NULL, NULL, NOW(), NOW()
FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10002';

SET @admin_uid := (SELECT u.id FROM users u WHERE u.email = 'admin@alladin.store' LIMIT 1);

INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 1, 'Packed at warehouse', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 2, 'In transit to TZ', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 3, 'Cleared customs', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 4, 'Courier out for delivery', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 5, 'Delivered to customer', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10001';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 1, 'Order confirmed', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10002';
INSERT INTO order_shipment_events (order_id, shipping_location_id, note, created_by_user_id, deleted_at, created_at, updated_at)
SELECT o.id, 2, 'Departed consolidation hub', @admin_uid, NULL, NOW(), NOW() FROM orders o WHERE o.order_number = 'DEMO-ALLADIN-10002';

/* ---- reviews & wishlists ---- */
INSERT INTO product_reviews (product_id, user_id, rating, title, body, is_approved, deleted_at, created_at, updated_at)
SELECT p.id, u.id, 5, 'Great mid-range phone', 'Battery lasts two full days for me.', 1, NULL, NOW(), NOW()
FROM products p, users u WHERE p.sku = 'SAM-A55-256-BK' AND u.email = 'neema.demo@example.com';

INSERT INTO product_reviews (product_id, user_id, rating, title, body, is_approved, deleted_at, created_at, updated_at)
SELECT p.id, u.id, 4, 'Solid A55', 'Camera is good in daylight.', 1, NULL, NOW(), NOW()
FROM products p, users u WHERE p.sku = 'SAM-A55-256-BK' AND u.email = 'juma.demo@example.com';

INSERT INTO product_reviews (product_id, user_id, rating, title, body, is_approved, deleted_at, created_at, updated_at)
SELECT p.id, u.id, 5, 'Compact power bank', 'Fits in pocket, charges fast.', 1, NULL, NOW(), NOW()
FROM products p, users u WHERE p.sku = 'ANK-PB-10K' AND u.email = 'salma.demo@example.com';

INSERT INTO product_reviews (product_id, user_id, rating, title, body, is_approved, deleted_at, created_at, updated_at)
SELECT p.id, u.id, 4, 'Loud for size', 'Please approve — want to share with others.', 0, NULL, NOW(), NOW()
FROM products p, users u WHERE p.sku = 'JBL-GO4-BK' AND u.email = 'grace.demo@example.com';

INSERT INTO wishlists (user_id, product_id, deleted_at, created_at, updated_at)
SELECT u.id, p.id, NULL, NOW(), NOW() FROM users u, products p WHERE u.email = 'neema.demo@example.com' AND p.sku = 'SAM-S24U-512-TZ';

INSERT INTO wishlists (user_id, product_id, deleted_at, created_at, updated_at)
SELECT u.id, p.id, NULL, NOW(), NOW() FROM users u, products p WHERE u.email = 'neema.demo@example.com' AND p.sku = 'SAM-BUDS-FE-WH';

INSERT INTO wishlists (user_id, product_id, deleted_at, created_at, updated_at)
SELECT u.id, p.id, NULL, NOW(), NOW() FROM users u, products p WHERE u.email = 'juma.demo@example.com' AND p.sku = 'TEC-C30-256';

COMMIT;

-- Admin login (from seed): admin@alladin.store / password
-- Demo customers: neema.demo@example.com … grace.demo@example.com / password
