import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const MARKETING_DISCOUNT_IMPORT_HEADERS = [
  "name",
  "slug",
  "type",
  "value",
  "minimum_order_tzs",
  "maximum_discount_tzs",
  "applies_to",
  "category_ref",
  "product_ref",
  "is_active",
  "starts_at",
  "ends_at",
  "priority",
];

const EXAMPLE_ROW = [
  "Chargers Sale",
  "chargers-sale",
  "percentage",
  10,
  0,
  "",
  "category",
  "chargers",
  "",
  "active",
  "",
  "",
  10,
];

const INSTRUCTIONS = [
  ["Marketing discount import template"],
  [""],
  ["Required: name, type (percentage or fixed_amount), value, applies_to"],
  ["applies_to: all | category | product"],
  ["category_ref: required when applies_to is category (slug or name)"],
  ["product_ref: required when applies_to is product (SKU or slug)"],
  ["Upsert by slug"],
];

export function downloadMarketingDiscountImportTemplate() {
  buildImportWorkbook({
    sheetName: "Discounts",
    headers: MARKETING_DISCOUNT_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "marketing-discount-import-template.xlsx",
  });
}

export function parseMarketingDiscountImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Discounts",
    rowHasData: (row) => Boolean(row.name && row.type && row.value != null && row.value !== ""),
  });
}

export function uploadMarketingDiscountImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importMarketingDiscountsBatch",
  });
}
