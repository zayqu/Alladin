import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const CUSTOMER_IMPORT_HEADERS = [
  "name",
  "email",
  "country_code",
  "phone",
  "password",
  "customer_group",
];

const EXAMPLE_ROW = [
  "Maria Silva",
  "maria@example.com",
  "+44",
  "7700900123",
  "",
  "wholesale",
];

const INSTRUCTIONS = [
  ["Customer import template"],
  [""],
  ["Required: name, country_code, phone"],
  ["Optional: email, password, customer_group"],
  ["Upsert by country_code + phone"],
  ["password defaults to Welcome123 when empty"],
  ["customer_group: group name or slug"],
  ["Import customer groups before customers"],
];

export function downloadCustomerImportTemplate() {
  buildImportWorkbook({
    sheetName: "Customers",
    headers: CUSTOMER_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "customer-import-template.xlsx",
  });
}

export function parseCustomerImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Customers",
    rowHasData: (row) => Boolean(row.name && row.phone),
  });
}

export function uploadCustomerImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importCustomersBatch",
  });
}
