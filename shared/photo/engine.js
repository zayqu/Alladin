/**
 * Turns a photo into 1,280 numbers that describe how it looks, so two photos can be compared.
 * Everything runs on the phone or computer that has the photo: nothing is sent anywhere.
 *
 * photo-model.bin is MobileNetV2 from the ONNX Model Zoo (Apache-2.0) without its last layer,
 * weights stored in 8 bits. Layout: header length, header (JSON list of layers), then per
 * convolution: scale and bias per output channel (float32), weights (int8, padded to 4 bytes).
 */
export const PHOTO_SIZE = 224;
/** Written in front of every stored code. Change it when the model changes: admin then reads all photos again. */
export const PHOTO_CODE_VERSION = "1";
/** Unrelated pictures stay below 0.60; the same kind of chair on a real floor scores 0.68 or more. */
export const PHOTO_MATCH_LIMIT = 0.63;

export function readPhotoModel(buffer) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const layers = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  let at = 4 + headerLength;
  return layers.map((l) => {
    if (l.length === 2) return { add: l };
    const [out, inputs, kernel, stride, depthwise, relu, from] = l;
    const scale = new Float32Array(buffer, at, out);
    const bias = new Float32Array(buffer, at + out * 4, out);
    const size = out * inputs * kernel * kernel;
    const stored = new Int8Array(buffer, at + out * 8, size);
    at += out * 8 + Math.ceil(size / 4) * 4;
    const weights = new Float32Array(size);
    const perOut = size / out;
    for (let i = 0; i < size; i++) weights[i] = stored[i] * scale[(i / perOut) | 0];
    return { out, inputs, kernel, stride, depthwise, relu, from, weights, bias };
  });
}

/** 1×1 convolution, four input channels at a time. */
function pointwise(layer, x, area, y) {
  const { out, inputs, weights, bias } = layer;
  for (let o = 0; o < out; o++) {
    const yo = o * area;
    const end = yo + area;
    y.fill(bias[o], yo, end);
    let i = 0;
    for (; i + 3 < inputs; i += 4) {
      const w = o * inputs + i;
      const a = weights[w], b = weights[w + 1], c = weights[w + 2], d = weights[w + 3];
      let p = i * area, q = p + area, r = q + area, s = r + area;
      for (let k = yo; k < end; k++) y[k] += a * x[p++] + b * x[q++] + c * x[r++] + d * x[s++];
    }
    for (; i < inputs; i++) {
      const a = weights[o * inputs + i];
      let p = i * area;
      for (let k = yo; k < end; k++) y[k] += a * x[p++];
    }
  }
}

/** 3×3 convolution with a border of one zero pixel. */
function spatial(layer, x, side, y, newSide) {
  const { out, inputs, stride, depthwise, weights, bias } = layer;
  const area = side * side;
  const newArea = newSide * newSide;
  for (let o = 0; o < out; o++) {
    const yo = o * newArea;
    y.fill(bias[o], yo, yo + newArea);
    for (let i = 0; i < inputs; i++) {
      const xi = (depthwise ? o : i) * area;
      const wi = (o * inputs + i) * 9;
      for (let ky = 0; ky < 3; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          const w = weights[wi + ky * 3 + kx];
          for (let r = 0; r < newSide; r++) {
            const row = r * stride + ky - 1;
            if (row < 0 || row >= side) continue;
            const from = xi + row * side + kx - 1;
            for (let c = 0; c < newSide; c++) {
              const col = c * stride + kx - 1;
              if (col >= 0 && col < side) y[yo + r * newSide + c] += w * x[from + c * stride];
            }
          }
        }
      }
    }
  }
}

/** @param {Uint8ClampedArray} rgba PHOTO_SIZE × PHOTO_SIZE pixels. @returns {Float32Array} length 1 */
export function describePhoto(model, rgba) {
  const area = PHOTO_SIZE * PHOTO_SIZE;
  const input = new Float32Array(area * 3);
  const mean = [0.485, 0.456, 0.406];
  const spread = [0.229, 0.224, 0.225];
  for (let c = 0; c < 3; c++) for (let p = 0; p < area; p++) input[c * area + p] = (rgba[p * 4 + c] / 255 - mean[c]) / spread[c];

  const lastUse = new Map();
  model.forEach((l, i) => (l.add ?? [l.from]).forEach((k) => lastUse.set(k, i)));
  const results = new Map([[-1, { data: input, side: PHOTO_SIZE }]]);
  model.forEach((layer, index) => {
    if (layer.add) {
      const a = results.get(layer.add[0]);
      const b = results.get(layer.add[1]).data;
      const sum = new Float32Array(a.data.length);
      for (let k = 0; k < sum.length; k++) sum[k] = a.data[k] + b[k];
      results.set(index, { data: sum, side: a.side });
    } else {
      const { data, side } = results.get(layer.from);
      const newSide = Math.ceil(side / layer.stride);
      const y = new Float32Array(layer.out * newSide * newSide);
      if (layer.kernel === 1) pointwise(layer, data, side * side, y);
      else spatial(layer, data, side, y, newSide);
      if (layer.relu) for (let k = 0; k < y.length; k++) y[k] = y[k] < 0 ? 0 : y[k] > 6 ? 6 : y[k];
      results.set(index, { data: y, side: newSide });
    }
    for (const [key, last] of lastUse) if (last <= index) results.delete(key);
  });

  const { data, side } = results.get(model.length - 1);
  const size = side * side;
  const code = new Float32Array(data.length / size);
  for (let c = 0; c < code.length; c++) for (let p = 0; p < size; p++) code[c] += data[c * size + p];
  return toLengthOne(code);
}

export function toLengthOne(code) {
  const length = Math.hypot(...code) || 1;
  return code.map((v) => v / length);
}

/** Stored as text: version, colon, one byte per number in base64. */
export function packPhotoCode(code) {
  const top = Math.max(...code) || 1;
  let bytes = "";
  for (const v of code) bytes += String.fromCharCode(Math.round((Math.max(v, 0) / top) * 255));
  return `${PHOTO_CODE_VERSION}:${btoa(bytes)}`;
}

export function unpackPhotoCode(text) {
  const [version, bytes] = String(text ?? "").split(":");
  if (version !== PHOTO_CODE_VERSION || !bytes) return null;
  return toLengthOne(Float32Array.from(atob(bytes), (ch) => ch.charCodeAt(0)));
}

/** Lets the screen draw and buttons work in between, so a long comparison never freezes the phone. */
const breathe = () => new Promise((resolve) => { setTimeout(resolve, 0); });
const WORK_MS = 12;

/**
 * The products that look most like the photo, best first. Null when `stopped` says nobody waits for it any more.
 * @param {Float32Array} code of the customer's photo
 * @param {{product_id:number, code:string}[]} photos one line per product photo
 * @returns {Promise<{id:number, score:number}[]|null>}
 */
export async function rankProducts(code, photos, { limit = 24, stopped = () => false } = {}) {
  const best = new Map();
  let since = Date.now();
  for (const photo of photos) {
    if (Date.now() - since > WORK_MS) {
      await breathe();
      if (stopped()) return null;
      since = Date.now();
    }
    const other = unpackPhotoCode(photo.code);
    if (!other || other.length !== code.length) continue;
    let score = 0;
    for (let i = 0; i < code.length; i++) score += code[i] * other[i];
    if (score > (best.get(photo.product_id) ?? 0)) best.set(photo.product_id, score);
  }
  return [...best].map(([id, score]) => ({ id, score }))
    .filter((r) => r.score >= PHOTO_MATCH_LIMIT)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
