import React from "react";
import { useNavigate } from "react-router-dom";
import { CameraIcon, ChevronRightIcon, LockClosedIcon, PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { usePhotoSearchStore } from "@/stores/photoSearchStore.js";
import { preparePhotoReader } from "@shared/photo/browser.js";
import { PHOTO_SEARCH } from "@shared/storefrontLabels.js";

/** A file field that looks like whatever is inside it. */
function PickPhoto({ camera = false, className, children }) {
  const navigate = useNavigate();
  const setFile = usePhotoSearchStore((s) => s.setFile);
  return (
    <label className={`photo-pick cursor-pointer ${className}`}>
      <input type="file" accept="image/*" capture={camera ? "environment" : undefined} className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setFile(file);
          navigate("/photo-search");
        }} />
      {children}
    </label>
  );
}

/** Phones: a sheet from below with camera and gallery. Computers: a window to drop a photo in. */
export default function PhotoSearchDialog() {
  const navigate = useNavigate();
  const open = usePhotoSearchStore((s) => s.dialogOpen);
  const close = usePhotoSearchStore((s) => s.closeDialog);
  const setFile = usePhotoSearchStore((s) => s.setFile);
  const ref = React.useRef(null);

  React.useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    dialog.showModal();
    void preparePhotoReader();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog ref={ref} className="photo-dialog" aria-labelledby="photo-dialog-title" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === ref.current && close()}>
      <div className="p-5 pb-8 sm:pb-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="photo-dialog-title" className="store-section-title">{PHOTO_SEARCH.title}</h2>
          <button type="button" onClick={close} aria-label="Close" className="-mr-2 p-2.5"><XMarkIcon className="h-6 w-6" /></button>
        </div>

        <div className="sm:hidden">
          <p className="mb-4" style={{ color: "var(--text-secondary)" }}>{PHOTO_SEARCH.tip}</p>
          <div className="overflow-hidden rounded-xl" style={{ background: "var(--bg-elevated)" }}>
            <PickPhoto camera className="flex min-h-14 items-center gap-3 px-4">
              <CameraIcon className="h-6 w-6" aria-hidden /><span className="flex-1">{PHOTO_SEARCH.take}</span><ChevronRightIcon className="h-5 w-5" aria-hidden />
            </PickPhoto>
            <PickPhoto className="flex min-h-14 items-center gap-3 border-t px-4 photo-pick--line">
              <PhotoIcon className="h-6 w-6" aria-hidden /><span className="flex-1">{PHOTO_SEARCH.choose}</span><ChevronRightIcon className="h-5 w-5" aria-hidden />
            </PickPhoto>
          </div>
        </div>

        <div className="hidden sm:block">
          <div
            className="mt-3 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-12"
            style={{ borderColor: "var(--border-strong)" }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              setFile(file);
              navigate("/photo-search");
            }}
          >
            <PhotoIcon className="h-8 w-8" aria-hidden />
            <p className="font-semibold">Drag a photo here</p>
            <PickPhoto className="btn-outline">Choose a photo</PickPhoto>
          </div>
          <p className="mt-3 text-sm" style={{ color: "var(--text-secondary)" }}>{PHOTO_SEARCH.tip}</p>
        </div>

        <p className="mt-4 flex gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          <LockClosedIcon className="h-5 w-5 shrink-0" aria-hidden />{PHOTO_SEARCH.private}
        </p>
      </div>
    </dialog>
  );
}
