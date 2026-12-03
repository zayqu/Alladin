import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const CUSTOMER_GROUP_IMPORT_HEADERS = [
  "name",
  "slug",
  "description",
  "default_discount_percent",
  "minimum_order_tzs",
  "tax_exempt",
  "free_shipping",
  "sort_order",
  "is_active",
];

const EXAMPLE_ROW = [
  "Wholesale",
  "wholesale",
  "B2B customers with volume pricing",
  15,
  500000,
  "no",
  "yes",
  0,
  "active",
];

const INSTRUCTIONS = [
  ["Customer group import template"],
  [""],
  ["Required: name"],
  ["Optional: slug, description, default_discount_percent, minimum_order_tzs, tax_exempt, free_shipping, sort_order, is_active"],
  ["Upsert by slug (auto-generated from name if empty)"],
  ["tax_exempt / free_shipping: yes / no (or 1 / 0)"],
];

export function downloadCustomerGroupImportTemplate() {
  buildImportWorkbook({
    sheetName: "CustomerGroups",
    headers: CUSTOMER_GROUP_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "customer-group-import-template.xlsx",
  });
}

export function parseCustomerGroupImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "CustomerGroups",
    rowHasData: (row) => Boolean(row.name),
  });
}

export function uploadCustomerGroupImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importCustomerGroupsBatch",
  });
}
