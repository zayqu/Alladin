import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const BRAND_IMPORT_HEADERS = ["name", "slug", "description", "is_active", "image_url"];

const EXAMPLE_ROW = [
  "Samsung",
  "samsung",
  "Electronics and mobile devices",
  "active",
  "https://example.com/samsung-logo.webp",
];

const INSTRUCTIONS = [
  ["Brand import template"],
  [""],
  ["Required: name"],
  ["Optional: slug, description, is_active, image_url"],
  ["is_active: active / inactive (or 1 / 0)"],
  ["image_url: remote logo URL (WebP, JPG, PNG supported)"],
  ["Existing slugs will be updated; new slugs will create brands"],
  ["Import brands before products when onboarding a new store"],
];

export function downloadBrandImportTemplate() {
  buildImportWorkbook({
    sheetName: "Brands",
    headers: BRAND_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "brand-import-template.xlsx",
  });
}

export function parseBrandImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Brands",
    rowHasData: (row) => Boolean(row.name),
  });
}

export function uploadBrandImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importBrandsBatch",
  });
}
