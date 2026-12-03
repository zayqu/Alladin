-- Same as sql/patches/2026_06_06_product_gallery_images.sql (phpMyAdmin / mysql client).

SET @db := DATABASE();

SELECT COUNT(*) INTO @col_exists FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'product_images' AND COLUMN_NAME = 'image_url';
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `product_images` ADD COLUMN `image_url` varchar(512) NULL AFTER `path`',
  'SELECT ''skip: product_images.image_url already present'' AS notice');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SELECT COUNT(*) INTO @col_exists FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'product_images' AND COLUMN_NAME = 'is_primary';
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `product_images` ADD COLUMN `is_primary` tinyint(1) NOT NULL DEFAULT 0 AFTER `sort_order`',
  'SELECT ''skip: product_images.is_primary already present'' AS notice');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

DELETE FROM `product_images` WHERE `path` LIKE 'seed/gallery/%';

INSERT INTO `product_images` (`product_id`, `path`, `image_url`, `sort_order`, `is_primary`, `deleted_at`, `created_at`, `updated_at`)
SELECT
  p.id,
  CONCAT('seed/gallery/', COALESCE(NULLIF(p.sku, ''), CONCAT('product-', p.id)), '-cover.jpg'),
  CONCAT(
    'https://picsum.photos/seed/',
    REPLACE(COALESCE(NULLIF(p.sku, ''), p.slug, CONCAT('p', p.id)), ' ', '-'),
    '-cover/600/600'
  ),
  0,
  1,
  NULL,
  NOW(),
  NOW()
FROM `products` p
WHERE p.deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM `product_images` pi
    WHERE pi.product_id = p.id AND pi.deleted_at IS NULL
  );

INSERT INTO `product_images` (`product_id`, `path`, `image_url`, `sort_order`, `is_primary`, `deleted_at`, `created_at`, `updated_at`)
SELECT
  p.id,
  CONCAT('seed/gallery/', COALESCE(NULLIF(p.sku, ''), CONCAT('product-', p.id)), '-2.jpg'),
  CONCAT(
    'https://picsum.photos/seed/',
    REPLACE(COALESCE(NULLIF(p.sku, ''), p.slug, CONCAT('p', p.id)), ' ', '-'),
    '-gal-2/600/600'
  ),
  1,
  0,
  NULL,
  NOW(),
  NOW()
FROM `products` p
WHERE p.deleted_at IS NULL;

INSERT INTO `product_images` (`product_id`, `path`, `image_url`, `sort_order`, `is_primary`, `deleted_at`, `created_at`, `updated_at`)
SELECT
  p.id,
  CONCAT('seed/gallery/', COALESCE(NULLIF(p.sku, ''), CONCAT('product-', p.id)), '-3.jpg'),
  CONCAT(
    'https://picsum.photos/seed/',
    REPLACE(COALESCE(NULLIF(p.sku, ''), p.slug, CONCAT('p', p.id)), ' ', '-'),
    '-gal-3/600/600'
  ),
  2,
  0,
  NULL,
  NOW(),
  NOW()
FROM `products` p
WHERE p.deleted_at IS NULL;

UPDATE `product_images` pi
INNER JOIN (
  SELECT product_id, MIN(id) AS keep_id
  FROM `product_images`
  WHERE deleted_at IS NULL AND is_primary = 1
  GROUP BY product_id
  HAVING COUNT(*) > 1
) dup ON dup.product_id = pi.product_id AND pi.id <> dup.keep_id AND pi.is_primary = 1 AND pi.deleted_at IS NULL
SET pi.is_primary = 0, pi.updated_at = NOW();

UPDATE `product_images` pi
INNER JOIN (
  SELECT product_id, MIN(sort_order) AS min_sort
  FROM `product_images`
  WHERE deleted_at IS NULL
  GROUP BY product_id
) first_img ON first_img.product_id = pi.product_id
SET pi.is_primary = IF(pi.sort_order = first_img.min_sort AND pi.deleted_at IS NULL, 1, 0),
    pi.updated_at = NOW()
WHERE pi.deleted_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM (SELECT product_id FROM `product_images` WHERE deleted_at IS NULL AND is_primary = 1 GROUP BY product_id) x
    WHERE x.product_id = pi.product_id
  );
