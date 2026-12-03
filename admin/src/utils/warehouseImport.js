import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const WAREHOUSE_IMPORT_HEADERS = [
  "code",
  "name",
  "phone",
  "address_line",
  "city",
  "region",
  "country",
  "is_active",
  "sort_order",
];

const EXAMPLE_ROW = [
  "WH-DSM",
  "Dar Main Warehouse",
  "+255700000000",
  "Industrial Area, Plot 5",
  "Dar es Salaam",
  "Dar es Salaam",
  "Tanzania",
  "active",
  0,
];

const INSTRUCTIONS = [
  ["Warehouse import template"],
  [""],
  ["Required: code, name"],
  ["Optional: phone, address_line, city, region, country, is_active, sort_order"],
  ["Upsert by unique warehouse code"],
  ["country defaults to Tanzania when empty"],
];

export function downloadWarehouseImportTemplate() {
  buildImportWorkbook({
    sheetName: "Warehouses",
    headers: WAREHOUSE_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "warehouse-import-template.xlsx",
  });
}

export function parseWarehouseImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Warehouses",
    rowHasData: (row) => Boolean(row.code && row.name),
  });
}

export function uploadWarehouseImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importWarehousesBatch",
  });
}
