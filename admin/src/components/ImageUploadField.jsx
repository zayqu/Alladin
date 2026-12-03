import React from "react";
import { ArrowUpTrayIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

/**
 * File upload field with preview — no manual URL input.
 * @param {{ label?: string, folder: string, value?: string, previewUrl?: string, onChange: (storedValue: string, previewUrl: string) => void, storeAs?: 'path' | 'url', required?: boolean, hint?: string, className?: string }} props
 */
export default function ImageUploadField({
  label = "Image",
  folder,
  value = "",
  previewUrl = "",
  onChange,
  storeAs = "path",
  required = false,
  hint,
  className = "",
}) {
  const [uploading, setUploading] = React.useState(false);
  const displaySrc = resolveMediaUrl(previewUrl || value);

  const handleFile = async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/bmp",
      "image/svg+xml",
    ];
    const ext = file?.name?.split(".").pop()?.toLowerCase() ?? "";
    const allowedExt = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"];
    const typeOk = file && (allowedTypes.includes(file.type) || allowedExt.includes(ext));
    if (!typeOk) {
      toast.error("Choose an image file (JPG, PNG, WebP, GIF, SVG)");
      return;
    }
    if (file.size > 5120 * 1024) {
      toast.error("Image must be 5MB or smaller");
      return;
    }

    const fd = new FormData();
    fd.append("image", file);
    fd.append("folder", folder);
    setUploading(true);
    try {
      const { data } = await api.post("/api/v1/admin/uploadMediaImage", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const stored = storeAs === "url" ? data.url : data.path;
      if (!stored) {
        toast.error("Upload response missing file reference");
        return;
      }
      const preview = resolveMediaUrl(data.path ?? data.url ?? stored);
      onChange(stored, preview);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const clear = () => onChange("", "");

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="text-sm text-zinc-600 dark:text-zinc-400">
        {label}
        {required ? <span className="text-red-400 ml-0.5">*</span> : null}
      </label>
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-20 h-20 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
          {displaySrc ? (
            <img src={displaySrc} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-[10px] text-zinc-400 text-center px-1">No image</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors text-xs font-medium w-fit
              ${uploading
                ? "border-zinc-500 text-zinc-500 opacity-70 pointer-events-none"
                : "border-zinc-300 dark:border-zinc-700 hover:border-brand/60 text-zinc-700 dark:text-zinc-200"
              }`}
          >
            <ArrowUpTrayIcon className="w-4 h-4" aria-hidden />
            {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg"
              className="hidden"
              onChange={(e) => void handleFile(e)}
            />
          </label>
          {value ? (
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-400 transition-colors w-fit"
            >
              <TrashIcon className="w-3.5 h-3.5" />
              Remove
            </button>
          ) : null}
        </div>
      </div>
      <p className="text-[11px] text-zinc-500">
        {hint || "JPG, PNG, WebP, GIF, SVG — max 5 MB. WebP recommended for quality and smaller file size."}
      </p>
    </div>
  );
}
