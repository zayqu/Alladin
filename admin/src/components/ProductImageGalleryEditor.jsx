import React from "react";
import { LinkIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { API_ORIGIN } from "@/hooks/config.js";
import {
  isWithinProductImageUploadLimit,
  parseCommaSeparatedImageUrls,
  productImageDisplayUrl,
  productImageSourceType,
  PRODUCT_IMAGE_UPLOAD_MAX_LABEL,
} from "@shared/productImageSource.js";

function SourceBadge({ type }) {
  if (type === "url") {
    return (
      <div className="absolute top-1 left-1 flex items-center gap-0.5 rounded bg-sky-600/90 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
        <LinkIcon className="h-2.5 w-2.5" />
        Link
      </div>
    );
  }

  if (type === "upload") {
    return (
      <div className="absolute top-1 left-1 rounded bg-emerald-600/90 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white">
        File
      </div>
    );
  }

  return null;
}

/**
 * Product gallery editor: paste image URLs, upload files, or use Excel import.
 */
export default function ProductImageGalleryEditor({
  images,
  uploading,
  savingUrls = false,
  onUploadFiles,
  onAddUrls,
  onDelete,
  onSetPrimary,
  onSetColor,
  primaryLabel = "PRIMARY",
  disabled = false,
}) {
  const [urlInput, setUrlInput] = React.useState("");
  const busy = uploading || savingUrls;

  const handleFileChange = (fileList) => {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;

    const accepted = [];
    for (const file of files) {
      if (!isWithinProductImageUploadLimit(file.size)) {
        toast.error(`${file.name} is over ${PRODUCT_IMAGE_UPLOAD_MAX_LABEL}. Choose a smaller image.`);
        continue;
      }
      accepted.push(file);
    }

    if (!accepted.length) return;
    onUploadFiles?.(accepted);
  };

  const handleAddUrls = async () => {
    const urls = parseCommaSeparatedImageUrls(urlInput);
    if (!urls.length) {
      toast.error("Paste one or more image URLs separated by commas");
      return;
    }

    try {
      await onAddUrls?.(urlInput.trim());
      setUrlInput("");
    } catch {
      // Parent shows the error toast.
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Add photos two ways: paste comma-separated image links (same as Excel), or upload files from your
        computer (max {PRODUCT_IMAGE_UPLOAD_MAX_LABEL} each). Customers see everything together on web and mobile.
        Click a thumbnail to set the cover image.
        {onSetColor ? " If this product comes in several colours, type the colour under each photo (for example Gold). Customers then choose a colour before they buy." : null}
      </p>

      {!disabled ? (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800/50">
          <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Image URLs
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/photo-1.jpg, https://example.com/photo-2.jpg"
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand focus:outline-none dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={handleAddUrls}
              disabled={busy || !urlInput.trim()}
              className="shrink-0 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-white disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {savingUrls ? "Saving…" : "Add URLs"}
            </button>
          </div>
        </div>
      ) : null}

      <datalist id="product-colours">
        {[...new Set([...images.map((i) => i.color).filter(Boolean), "Gold", "Silver", "Black", "White", "Transparent"])].map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="flex flex-wrap gap-3">
        {images.map((img) => {
          const source = productImageSourceType(img);
          const src = productImageDisplayUrl(img, API_ORIGIN);

          return (
            <div key={img.id} className="w-24">
            <div
              className={`relative h-24 w-24 cursor-pointer overflow-hidden rounded-lg border-2 transition-colors ${
                img.is_primary ? "border-brand" : "border-zinc-200 dark:border-zinc-700"
              }`}
              onClick={() => onSetPrimary?.(img.id)}
            >
              {src ? (
                <img src={src} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-100 dark:bg-zinc-800">
                  <PhotoIcon className="h-6 w-6 text-zinc-400" />
                </div>
              )}
              <SourceBadge type={source} />
              {img.is_primary ? (
                <div className="absolute bottom-0 left-0 right-0 bg-brand py-0.5 text-center text-[9px] font-bold text-white">
                  {primaryLabel}
                </div>
              ) : null}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(img.id);
                }}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500"
              >
                <XMarkIcon className="h-3 w-3 text-white" />
              </button>
            </div>
            {onSetColor ? (
              <input
                key={img.color ?? ""}
                type="text"
                list="product-colours"
                maxLength={40}
                defaultValue={img.color ?? ""}
                placeholder="Colour"
                aria-label="Colour in this photo"
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                onBlur={(e) => {
                  const color = e.target.value.trim();
                  if (color !== (img.color ?? "")) onSetColor(img.id, color);
                }}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs text-zinc-900 focus:border-brand focus:outline-none dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              />
            ) : null}
            </div>
          );
        })}
        {!disabled ? (
          <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 transition-colors hover:border-brand dark:border-zinc-700">
            {uploading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            ) : (
              <>
                <PhotoIcon className="h-6 w-6 text-zinc-400" />
                <span className="mt-1 text-xs text-zinc-400">Upload</span>
                <span className="text-[9px] text-zinc-400">max {PRODUCT_IMAGE_UPLOAD_MAX_LABEL}</span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              multiple
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                handleFileChange(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
