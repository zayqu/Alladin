/* Describes photos away from the page, so buttons keep working meanwhile. */
import { describePhoto, readPhotoModel } from "./engine.js";

let model;

self.onmessage = async ({ data }) => {
  try {
    model ??= fetch(data.modelUrl).then((r) => {
      if (!r.ok) throw new Error(`Model ${r.status}`);
      return r.arrayBuffer();
    }).then(readPhotoModel);
    const ready = await model;
    self.postMessage({ id: data.id, code: data.pixels ? describePhoto(ready, data.pixels) : null });
  } catch (error) {
    model = undefined;
    self.postMessage({ id: data.id, error: String(error?.message ?? error) });
  }
};
