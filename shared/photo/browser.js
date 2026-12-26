/* Reading photos in a browser: the shop, the admin and the hidden page inside the app. */
import modelUrl from "./photo-model.bin?url";
import { PHOTO_SIZE } from "./engine.js";

let worker;
let lastId = 0;
const waiting = new Map();

function ask(pixels) {
  if (!worker) {
    worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) job?.reject(new Error(data.error));
      else job?.resolve(data.code);
    };
    worker.onerror = () => {
      waiting.forEach((job) => job.reject(new Error("Photo reader stopped")));
      waiting.clear();
      worker = undefined;
    };
  }
  const id = ++lastId;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, pixels, modelUrl: new URL(modelUrl, window.location.href).href });
  });
}

/** Downloads the model early, while the customer is still choosing a photo. */
export const preparePhotoReader = () => ask(null).catch(() => {});

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This photo can’t be opened"));
    image.src = src;
  });
}

/**
 * @param {HTMLImageElement} image
 * @param {{x:number,y:number,w:number,h:number}} box the part to look at, as fractions of the photo
 * @returns {Promise<Float32Array>}
 */
export function readPhoto(image, box = { x: 0, y: 0, w: 1, h: 1 }) {
  const width = image.naturalWidth * box.w;
  const height = image.naturalHeight * box.h;
  // Halve step by step: one big jump loses thin parts such as chair legs.
  let size = PHOTO_SIZE * 2 ** Math.max(0, Math.min(3, Math.floor(Math.log2(Math.max(width, height) / PHOTO_SIZE))));
  let canvas = square(size);
  const scale = size / Math.max(width, height);
  canvas.draw(image, image.naturalWidth * box.x, image.naturalHeight * box.y, width, height, (size - width * scale) / 2, (size - height * scale) / 2, width * scale, height * scale);
  while (size > PHOTO_SIZE) {
    const smaller = square(size / 2);
    smaller.draw(canvas.element, 0, 0, size, size, 0, 0, size / 2, size / 2);
    canvas = smaller;
    size /= 2;
  }
  return ask(canvas.pixels());
}

function square(size) {
  const element = document.createElement("canvas");
  element.width = element.height = size;
  const context = element.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, size, size);
  context.imageSmoothingQuality = "high";
  return { element, draw: (...args) => context.drawImage(...args), pixels: () => context.getImageData(0, 0, size, size).data };
}
