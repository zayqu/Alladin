import * as XLSX from "xlsx";
import { uploadImportBatches } from "@/utils/spreadsheetImport.js";

export const PRODUCT_IMPORT_HEADERS = [
  "name",
  "category",
  "brand",
  "price",
  "currency",
  "original_price",
  "original_price_currency",
  "stock_quantity",
  "status",
  "description",
  "sort_order",
  "image_urls",
];

const EXAMPLE_ROW = [
  "Sample product name",
  "Chargers & cables",
  "Anker",
  49.99,
  "USD",
  59.99,
  "USD",
  25,
  "active",
  "Optional product description",
  0,
  "https://example.com/image-1.jpg, https://example.com/image-2.jpg",
];

const INSTRUCTIONS = [
  ["Product import template"],
  [""],
  ["Required columns: name, category, price, currency"],
  ["Optional columns: brand, original_price, original_price_currency, stock_quantity, status, description, sort_order, image_urls"],
  ["currency: active code such as USD, TZS, or CNY (each row can use a different currency)"],
  ["original_price: optional higher price shown as a discount on the shop (leave blank if not on sale)"],
  ["category and brand can be names (recommended) or numeric IDs from the admin store"],
  ["if a category or brand name does not exist yet, it is created automatically during import"],
  ["status must be draft or active (defaults to draft if empty)"],
  ["image_urls accepts one or more image URLs separated by commas (first URL becomes the cover image)"],
  ["Image URLs are saved on the product as-is — the shop loads them directly from that address"],
  ["Existing products match by name + category and will be updated"],
  ["Upload processes 50 products per batch to keep the admin panel responsive"],
  [""],
  ["Do not rename or remove the header row on the Products sheet"],
];

/** Download a ready-to-fill Excel template for bulk product import. */
export function downloadProductImportTemplate() {
  const productsSheet = XLSX.utils.aoa_to_sheet([PRODUCT_IMPORT_HEADERS, EXAMPLE_ROW]);
  productsSheet["!cols"] = [
    { wch: 24 },
    { wch: 20 },
    { wch: 14 },
    { wch: 12 },
    { wch: 10 },
    { wch: 14 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 28 },
    { wch: 8 },
    { wch: 48 },
  ];

  const instructionsSheet = XLSX.utils.aoa_to_sheet(INSTRUCTIONS);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");
  XLSX.utils.book_append_sheet(workbook, productsSheet, "Products");
  XLSX.writeFile(workbook, "product-import-template.xlsx");
}

const HEADER_ALIASES = {
  product_name: "name",
  title: "name",
  category_name: "category",
  selling_price: "price",
  price_tzs: "price",
  price_usd: "price",
  currency_code: "currency",
  compare_price: "original_price",
  compare_at_price: "original_price",
  compare_at_price_tzs: "original_price",
  compare_currency: "original_price_currency",
  stock: "stock_quantity",
  qty: "stock_quantity",
  quantity: "stock_quantity",
  sort: "sort_order",
  image: "image_urls",
  images: "image_urls",
  image_url: "image_urls",
};

function canonicalHeader(key) {
  const k = String(key ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return HEADER_ALIASES[k] ?? k;
}

function cleanCell(value) {
  if (value == null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  return value;
}

/** Map spreadsheet row object keys to canonical import field names. */
export function mapProductImportRow(row) {
  const mapped = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === "_row") continue;
    mapped[canonicalHeader(key)] = cleanCell(value);
  }
  return mapped;
}

/**
 * Parse uploaded workbook into normalized product rows for the API.
 * @param {ArrayBuffer|Uint8Array} buffer
 */
export function parseProductImportWorkbook(buffer) {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName =
    workbook.SheetNames.find((n) => n.toLowerCase() === "products") ?? workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: null });

  return rawRows
    .map((row, index) => {
      const mapped = mapProductImportRow(row);
      if (!mapped.name && !mapped.category) return null;
      return { ...mapped, _row: index + 2 };
    })
    .filter(Boolean);
}

/** Split rows into batches for progressive upload. */
export function chunkProductImportRows(rows, size = 50) {
  const chunks = [];
  for (let i = 0; i < rows.length; i += size) {
    chunks.push(rows.slice(i, i + size));
  }
  return chunks;
}

/** Client-side sanity check before upload (server still validates). */
export function validateProductImportRowsPreview(rows) {
  const issues = [];
  rows.forEach((row, index) => {
    const mapped = mapProductImportRow(row);
    if (!mapped.name && !mapped.category) return;
    const rowNum = row._row ?? index + 2;
    if (!mapped.name) issues.push({ row: rowNum, message: "Missing product name" });
    if (!mapped.category) issues.push({ row: rowNum, message: "Missing category" });
    if (mapped.price == null || mapped.price === "") {
      issues.push({ row: rowNum, message: "Missing price" });
    }
    if (!mapped.currency) issues.push({ row: rowNum, message: "Missing currency code" });
  });
  return issues;
}

export function parseProductImportFile(arrayBuffer) {
  return parseProductImportWorkbook(arrayBuffer);
}

export function uploadProductImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importProductsBatch",
  });
}
