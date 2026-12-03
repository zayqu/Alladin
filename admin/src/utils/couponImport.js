import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const COUPON_IMPORT_HEADERS = [
  "code",
  "type",
  "value",
  "minimum_order_tzs",
  "maximum_discount_tzs",
  "usage_limit",
  "is_active",
  "expires_at",
];

const EXAMPLE_ROW = [
  "WELCOME10",
  "percentage",
  10,
  50000,
  20000,
  100,
  "active",
  "2026-12-31",
];

const INSTRUCTIONS = [
  ["Coupon import template"],
  [""],
  ["Required: type (percentage or fixed), value"],
  ["Optional: code, minimum_order_tzs, maximum_discount_tzs, usage_limit, is_active, expires_at"],
  ["type: percentage or fixed"],
  ["Upsert by coupon code; random code generated if empty"],
];

export function downloadCouponImportTemplate() {
  buildImportWorkbook({
    sheetName: "Coupons",
    headers: COUPON_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "coupon-import-template.xlsx",
  });
}

export function parseCouponImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Coupons",
    rowHasData: (row) => Boolean(row.type && row.value != null && row.value !== ""),
  });
}

export function uploadCouponImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importCouponsBatch",
  });
}
