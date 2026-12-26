import React from "react";
import { useLocation } from "react-router-dom";
import api from "@/api/http.js";
import { usePermissions } from "@/hooks/permission.js";
import { loadImage, readPhoto } from "@shared/photo/browser.js";
import { PHOTO_CODE_VERSION, packPhotoCode } from "@shared/photo/engine.js";

const PAUSE = 60_000;

/**
 * Gets new product photos ready for search by photo, quietly, on this computer. The server never does it.
 * Looks for new photos when the admin opens and, at most once a minute, when moving between pages.
 */
export function usePhotoReader() {
  const { pathname } = useLocation();
  const allowed = usePermissions().canAction("cat-products", "edit");
  const state = React.useRef({ busy: false, last: 0, skipped: new Set() });

  React.useEffect(() => {
    const s = state.current;
    if (!allowed || s.busy || Date.now() - s.last < PAUSE) return;
    s.busy = true;
    void (async () => {
      let after = 0;
      for (;;) {
        const { data } = await api.get("/api/v1/admin/getPhotosToRead", { params: { version: PHOTO_CODE_VERSION, after } });
        if (data.photos.length === 0) break;
        for (const photo of data.photos) {
          after = photo.id;
          if (s.skipped.has(photo.id)) continue;
          try {
            // A fresh copy: one saved earlier by the page itself may not be allowed to be read.
            const image = await loadImage(`${photo.url}${photo.url.includes("?") ? "&" : "?"}for=search`);
            await api.post("/api/v1/admin/savePhotoCode", { id: photo.id, code: packPhotoCode(await readPhoto(image)) });
          } catch {
            // Missing file, or a photo on a website that does not share it: not again until the admin reopens.
            s.skipped.add(photo.id);
          }
        }
      }
    })().catch(() => {}).finally(() => {
      s.busy = false;
      s.last = Date.now();
    });
  }, [allowed, pathname]);
}
