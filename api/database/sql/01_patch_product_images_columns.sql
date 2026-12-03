-- Safe for phpMyAdmin / mysql client: add product_images columns only if missing.
-- Matches Laravel migration 2026_05_10_120000_add_image_url_and_primary_to_product_images_table.
-- Database: use your `alladin` schema (or select it first).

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