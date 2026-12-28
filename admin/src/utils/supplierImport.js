import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const SUPPLIER_IMPORT_HEADERS = [
  "code",
  "company_name",
  "contact_name",
  "email",
  "phone",
  "address",
  "notes",
  "is_active",
];

const EXAMPLE_ROW = [
  "ACME",
  "Acme Supplies Ltd",
  "Jane Doe",
  "jane@acme.example",
  "+862000001111",
  "12 Market Street, Guangzhou",
  "",
  "active",
];

const INSTRUCTIONS = [
  ["Supplier import template"],
  [""],
  ["Required: company_name"],
  ["Optional: code, contact_name, email, phone, address, notes, is_active"],
  ["Upsert by code, or company name when code is empty"],
  ["is_active: active / inactive (or 1 / 0)"],
];

export function downloadSupplierImportTemplate() {
  buildImportWorkbook({
    sheetName: "Suppliers",
    headers: SUPPLIER_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "supplier-import-template.xlsx",
  });
}

export function parseSupplierImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Suppliers",
    rowHasData: (row) => Boolean(row.company_name),
  });
}

export function uploadSupplierImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importSuppliersBatch",
  });
}
