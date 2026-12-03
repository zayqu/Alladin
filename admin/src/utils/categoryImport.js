import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const CATEGORY_IMPORT_HEADERS = [
  "name",
  "slug",
  "description",
  "parent",
  "sort_order",
  "is_active",
  "image_url",
];

const EXAMPLE_ROW = [
  "Smartphones",
  "smartphones",
  "Mobile phones and accessories",
  "",
  0,
  "active",
  "https://example.com/category-cover.webp",
];

const INSTRUCTIONS = [
  ["Category import template"],
  [""],
  ["Required: name"],
  ["Optional: slug, description, parent, sort_order, is_active, image_url"],
  ["parent can be another category name, slug, or numeric ID"],
  ["is_active: active / inactive (or 1 / 0)"],
  ["image_url: remote image URL (WebP, JPG, PNG supported)"],
  ["Existing slugs will be updated; new slugs will create categories"],
  ["Import categories before products when onboarding a new store"],
];

export function downloadCategoryImportTemplate() {
  buildImportWorkbook({
    sheetName: "Categories",
    headers: CATEGORY_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "category-import-template.xlsx",
  });
}

export function parseCategoryImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Categories",
    rowHasData: (row) => Boolean(row.name),
  });
}

export function uploadCategoryImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importCategoriesBatch",
  });
}
