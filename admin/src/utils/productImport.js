import * as XLSX from "xlsx";
import { uploadImportBatches } from "@/utils/spreadsheetImport.js";

export const PRODUCT_IMPORT_HEADERS = [
  "sku",
  "name",
  "category",
  "brand",
  "price",
  "currency",
  "original_price",
  "original_price_currency",
  "stock_quantity",
  "minimum_order_quantity",
  "status",
  "description",
  "sort_order",
  "image_urls",
];

const EXAMPLE_ROW = [
  "CHAIR-001",
  "Sample product name",
  "Chargers & cables",
  "Anker",
  49.99,
  "USD",
  59.99,
  "USD",
  25,
  10,
  "draft",
  "Optional product description",
  0,
  "https://example.com/image-1.jpg, https://example.com/image-2.jpg",
];

const INSTRUCTIONS = [
  ["Product import template"],
  [""],
  ["Write your products on the Products sheet. The Example sheet shows one row and is never imported"],
  ["A new product needs: name, category, price, currency"],
  ["sku: your own code for one product. Use it always: two products can have the same name"],
  ["To change a product, write its sku and only the columns you want to change. An empty cell changes nothing"],
  ["Without sku, a product is found by name and category, but only when no other product has the same ones"],
  ["To empty brand, description or original_price, write the word clear"],
  ["currency: an active code such as USD, TZS, or CNY. It is needed next to every price"],
  ["original_price: a higher price, shown as a discount in the shop"],
  ["minimum_order_quantity: the smallest number a customer can order"],
  ["category and brand can be names (recommended) or numbers from the admin. A new name is created for you"],
  ["status is draft or active. A new product is a draft when you leave it empty"],
  ["image_urls: one or more photo addresses separated by commas. The first is the main photo. Products that have photos keep them"],
  ["Before anything is saved you see how many products are new and how many change"],
  [""],
  ["Do not rename or remove the header row on the Products sheet"],
];

/** Download a ready-to-fill Excel template for bulk product import. */
export function downloadProductImportTemplate() {
  const productsSheet = XLSX.utils.aoa_to_sheet([PRODUCT_IMPORT_HEADERS]);
  const exampleSheet = XLSX.utils.aoa_to_sheet([PRODUCT_IMPORT_HEADERS, EXAMPLE_ROW]);
  productsSheet["!cols"] = [
    { wch: 14 },
    { wch: 24 },
    { wch: 20 },
    { wch: 14 },
    { wch: 12 },
    { wch: 10 },
    { wch: 14 },
    { wch: 18 },
    { wch: 14 },
    { wch: 24 },
    { wch: 10 },
    { wch: 28 },
    { wch: 8 },
    { wch: 48 },
  ];

  exampleSheet["!cols"] = productsSheet["!cols"];

  const instructionsSheet = XLSX.utils.aoa_to_sheet(INSTRUCTIONS);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");
  XLSX.utils.book_append_sheet(workbook, productsSheet, "Products");
  XLSX.utils.book_append_sheet(workbook, exampleSheet, "Example");
  XLSX.writeFile(workbook, "product-import-template.xlsx");
}

const HEADER_ALIASES = {
  product_code: "sku",
  moq: "minimum_order_quantity",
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
      if (!Object.values(mapped).some((value) => value !== null)) return null;
      return { ...mapped, _row: index + 2 };
    })
    .filter(Boolean);
}

/** Two rows about the same product: which one counts? Found in the whole file, before anything is sent. */
export function repeatedProductRows(rows) {
  const seen = new Map();
  const errors = [];
  for (const row of rows) {
    const text = (value) => String(value ?? "").trim().toLowerCase();
    const key = row.sku != null ? `sku ${text(row.sku)}` : `name ${text(row.name)}|${text(row.category)}`;
    if (seen.has(key)) errors.push({ row: row._row, name: row.name ?? row.sku, messages: [`The same product is already in row ${seen.get(key)}. Keep one of them${row.sku != null ? "" : ", or give each its own sku"}.`] });
    else seen.set(key, row._row);
  }
  return errors;
}

export function parseProductImportFile(arrayBuffer) {
  return parseProductImportWorkbook(arrayBuffer);
}

/** With `preview` the server only says what would happen. */
export function uploadProductImportRows(rows, { preview = false, ...options }) {
  return uploadImportBatches(rows, {
    ...options,
    extra: preview ? { preview: true } : undefined,
    endpoint: "/api/v1/admin/importProductsBatch",
  });
}
