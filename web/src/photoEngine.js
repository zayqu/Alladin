/* A page without anything to see. The app opens it hidden, to read a photo on the phone itself. */
import { loadImage, preparePhotoReader, readPhoto } from "@shared/photo/browser.js";

const tell = (message) => window.ReactNativeWebView?.postMessage(JSON.stringify(message));

window.readAppPhoto = async (id, dataUrl, box) => {
  try {
    tell({ id, code: Array.from(await readPhoto(await loadImage(dataUrl), box)) });
  } catch (error) {
    tell({ id, error: String(error?.message ?? error) });
  }
};

void preparePhotoReader();
tell({ ready: true });
