import * as XLSX from "xlsx";

export function canonicalKey(key) {
  return String(key ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function cleanCell(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  return value;
}

export function chunkRows(rows, size = 50) {
  const chunks = [];
  for (let i = 0; i < rows.length; i += size) {
    chunks.push(rows.slice(i, i + size));
  }
  return chunks;
}

/**
 * Parse a workbook sheet into row objects with _row line numbers.
 * @param {ArrayBuffer} arrayBuffer
 * @param {{ sheetName?: string, rowHasData?: (row: object) => boolean }} options
 */
export function parseSpreadsheetFile(arrayBuffer, { sheetName, rowHasData } = {}) {
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const resolvedSheet = sheetName && workbook.SheetNames.includes(sheetName)
    ? sheetName
    : workbook.SheetNames[0];
  const sheet = workbook.Sheets[resolvedSheet];
  const table = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: false });

  const rows = [];
  table.forEach((rawRow, index) => {
    const mapped = { _row: index + 2 };
    let hasValue = false;

    Object.entries(rawRow).forEach(([key, value]) => {
      const field = canonicalKey(key);
      const cleaned = cleanCell(value);
      if (cleaned !== null) hasValue = true;
      mapped[field] = cleaned;
    });

    if (!hasValue) return;
    if (rowHasData && !rowHasData(mapped)) return;

    rows.push(mapped);
  });

  return rows;
}

export function buildImportWorkbook({ sheetName, headers, exampleRow, instructions, filename }) {
  const dataSheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, dataSheet, sheetName);
  if (instructions?.length) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(instructions), "Instructions");
  }
  XLSX.writeFile(workbook, filename);
}

export async function uploadImportBatches(rows, { api, endpoint, chunkSize = 50, onProgress, extra }) {
  const chunks = chunkRows(rows, chunkSize);
  const summary = {
    created: 0,
    updated: 0,
    unchanged: 0,
    failed: 0,
    categories_created: 0,
    brands_created: 0,
    images_imported: 0,
    images_skipped: 0,
    images_kept: 0,
    image_warnings: [],
    errors: [],
  };

  for (let i = 0; i < chunks.length; i += 1) {
    const { data } = await api.post(endpoint, {
      rows: chunks[i],
      chunk: i + 1,
      total_chunks: chunks.length,
      ...extra,
    });

    summary.created += data.created ?? 0;
    summary.updated += data.updated ?? 0;
    summary.unchanged += data.unchanged ?? 0;
    summary.failed += data.failed ?? 0;
    summary.categories_created += data.categories_created ?? 0;
    summary.brands_created += data.brands_created ?? 0;
    summary.images_imported += data.images_imported ?? 0;
    summary.images_skipped += data.images_skipped ?? 0;
    summary.images_kept += data.images_kept ?? 0;
    if (Array.isArray(data.image_warnings)) {
      summary.image_warnings.push(...data.image_warnings);
    }
    if (Array.isArray(data.errors)) {
      summary.errors.push(...data.errors);
    }

    onProgress?.({
      chunk: i + 1,
      totalChunks: chunks.length,
      processedRows: Math.min((i + 1) * chunkSize, rows.length),
      totalRows: rows.length,
      percent: Math.round((Math.min((i + 1) * chunkSize, rows.length) / rows.length) * 100),
      summary: { ...summary },
    });
  }

  return summary;
}
