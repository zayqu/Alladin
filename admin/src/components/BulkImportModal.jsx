import React from "react";
import { ArrowDownTrayIcon, ArrowUpTrayIcon, XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

function formatSummaryLine(summary) {
  if (!summary) return "";
  const imported = (summary.created ?? 0) + (summary.updated ?? 0);
  const parts = [`${imported} imported`, `${summary.failed ?? 0} failed`];
  if ((summary.images_imported ?? 0) > 0 || (summary.images_skipped ?? 0) > 0) {
    parts.push(`${summary.images_imported ?? 0} images saved`);
    if ((summary.images_skipped ?? 0) > 0) {
      parts.push(`${summary.images_skipped} images skipped`);
    }
  }
  return parts.join(" · ");
}

/**
 * Reusable bulk import modal (Excel/CSV) — same flow as product import.
 */
export default function BulkImportModal({
  open,
  onClose,
  onComplete,
  title,
  description,
  entityLabel = "row",
  downloadTemplate,
  parseFile,
  uploadRows,
}) {
  const inputRef = React.useRef(null);
  const [fileName, setFileName] = React.useState("");
  const [parsedCount, setParsedCount] = React.useState(0);
  const [rows, setRows] = React.useState([]);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(null);
  const [result, setResult] = React.useState(null);

  React.useEffect(() => {
    if (!open) {
      setFileName("");
      setParsedCount(0);
      setRows([]);
      setUploading(false);
      setProgress(null);
      setResult(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [open]);

  if (!open) return null;

  const handleFile = async (file) => {
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseFile(buffer);
      if (!parsed.length) {
        toast.error(`No ${entityLabel} rows found in the file`);
        return;
      }
      setFileName(file.name);
      setParsedCount(parsed.length);
      setRows(parsed);
      setResult(null);
      toast.success(`Loaded ${parsed.length} ${entityLabel}${parsed.length === 1 ? "" : "s"}`);
    } catch {
      toast.error("Could not read the file");
    }
  };

  const startImport = async () => {
    if (!rows.length || uploading) return;
    setUploading(true);
    setResult(null);
    setProgress({
      chunk: 0,
      totalChunks: Math.ceil(rows.length / 50),
      processedRows: 0,
      totalRows: rows.length,
      percent: 0,
      summary: { created: 0, updated: 0, failed: 0, images_imported: 0, images_skipped: 0, errors: [] },
    });

    try {
      const summary = await uploadRows(rows, { onProgress: setProgress });
      setResult(summary);
      setProgress((prev) => (prev ? { ...prev, percent: 100, processedRows: rows.length } : prev));

      const imported = summary.created + summary.updated;
      if (summary.failed === 0) {
        toast.success(`Import complete: ${imported} ${entityLabel}${imported === 1 ? "" : "s"}`);
      } else {
        toast.error(`Import finished: ${imported} imported, ${summary.failed} failed`);
      }
      onComplete?.();
    } catch {
      toast.error("Import failed — check your connection and try again");
    } finally {
      setUploading(false);
    }
  };

  const progressPct = progress?.percent ?? 0;
  const liveSummary = progress?.summary ?? result;
  const errorKeyField = result?.errors?.[0]?.sku !== undefined ? "sku" : "name";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{title}</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Download template
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg admin-btn-primary text-sm"
            >
              <ArrowUpTrayIcon className="w-4 h-4" />
              Choose Excel / CSV file
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </div>

          {fileName ? (
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 px-4 py-3 text-sm">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{fileName}</p>
              <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                {parsedCount} {entityLabel}{parsedCount === 1 ? "" : "s"} ready ·{" "}
                {Math.ceil(parsedCount / 50)} batch{Math.ceil(parsedCount / 50) === 1 ? "" : "es"} of 50
              </p>
            </div>
          ) : null}

          {uploading && progress ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
                <span>
                  Uploading batch {progress.chunk} of {progress.totalChunks}
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progressPct}%` }} />
              </div>
              {liveSummary ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-300">{formatSummaryLine(liveSummary)}</p>
              ) : null}
            </div>
          ) : null}

          {result ? (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-3 text-sm space-y-2">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">Import summary</p>
              <p className="text-zinc-600 dark:text-zinc-300">{formatSummaryLine(result)}</p>
              <p className="text-zinc-500 dark:text-zinc-400">
                {result.created} created · {result.updated} updated · {result.failed} failed
              </p>
              {result.errors?.length ? (
                <div className="max-h-40 overflow-y-auto rounded-md bg-red-500/5 border border-red-500/20 p-3 space-y-2">
                  {result.errors.map((err) => (
                    <div key={`${err.row}-${err[errorKeyField] ?? "row"}`} className="text-red-600 dark:text-red-400">
                      <span className="font-semibold">Row {err.row}</span>
                      {err[errorKeyField] ? ` (${err[errorKeyField]})` : ""}: {err.messages?.join(", ")}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="px-4 py-2 rounded-lg text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {result ? "Close" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => void startImport()}
            disabled={!rows.length || uploading}
            className="px-4 py-2 rounded-lg admin-btn-primary text-sm disabled:opacity-50"
          >
            {uploading ? "Importing…" : "Start import"}
          </button>
        </div>
      </div>
    </div>
  );
}
