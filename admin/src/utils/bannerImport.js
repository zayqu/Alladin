import {
  buildImportWorkbook,
  parseSpreadsheetFile,
  uploadImportBatches,
} from "@/utils/spreadsheetImport.js";

export const BANNER_IMPORT_HEADERS = [
  "title",
  "subtitle",
  "image_url",
  "link_url",
  "button_label",
  "placement",
  "sort_order",
  "is_active",
  "starts_at",
  "ends_at",
];

const EXAMPLE_ROW = [
  "Summer Sale",
  "Up to 30% off smartphones",
  "https://example.com/banner.webp",
  "/categories/smartphones",
  "Shop now",
  "home_hero",
  0,
  "active",
  "",
  "",
];

const INSTRUCTIONS = [
  ["Banner import template"],
  [""],
  ["Required: title, image_url"],
  ["placement: home_hero | category_banner | sidebar | popup | footer"],
  ["link_url: internal path (/products, /categories/slug) or full URL"],
  ["Upsert by title + placement combination"],
  ["Remote image_url is downloaded and stored (WebP supported)"],
];

export function downloadBannerImportTemplate() {
  buildImportWorkbook({
    sheetName: "Banners",
    headers: BANNER_IMPORT_HEADERS,
    exampleRow: EXAMPLE_ROW,
    instructions: INSTRUCTIONS,
    filename: "banner-import-template.xlsx",
  });
}

export function parseBannerImportFile(arrayBuffer) {
  return parseSpreadsheetFile(arrayBuffer, {
    sheetName: "Banners",
    rowHasData: (row) => Boolean(row.title),
  });
}

export function uploadBannerImportRows(rows, options) {
  return uploadImportBatches(rows, {
    ...options,
    endpoint: "/api/v1/admin/importBannersBatch",
  });
}
