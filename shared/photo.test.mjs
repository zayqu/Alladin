import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PHOTO_SIZE, describePhoto, packPhotoCode, rankProducts, readPhotoModel, unpackPhotoCode } from "./photo/engine.js";
import { FIRST_BOX, dragBox } from "./photo/cropBox.js";

const file = fs.readFileSync(new URL("./photo/photo-model.bin", import.meta.url));
const model = readPhotoModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));

/** A simple drawing: `paint(x, y)` gives [r, g, b] for a pixel. */
function drawing(paint) {
  const pixels = new Uint8ClampedArray(PHOTO_SIZE * PHOTO_SIZE * 4);
  for (let y = 0; y < PHOTO_SIZE; y++) for (let x = 0; x < PHOTO_SIZE; x++) pixels.set([...paint(x, y), 255], (y * PHOTO_SIZE + x) * 4);
  return describePhoto(model, pixels);
}
const ring = (cx) => (x, y) => { const d = Math.hypot(x - cx, y - 112); return d > 40 && d < 60 ? [200, 160, 40] : [255, 255, 255]; };
const stripes = (x) => (x % 16 < 8 ? [20, 20, 120] : [230, 230, 230]);

test("the same thing a little moved ranks before something else, and codes survive storage", async () => {
  const photos = [{ product_id: 1, code: packPhotoCode(drawing(stripes)) }, { product_id: 2, code: packPhotoCode(drawing(ring(112))) }, { product_id: 3, code: "0:AAAA" }];
  const found = await rankProducts(drawing(ring(122)), photos);
  assert.equal(found[0].id, 2);
  assert.ok(found[0].score > 0.85);
  assert.ok(!found.some((r) => r.id === 3));
  assert.equal(unpackPhotoCode(photos[0].code).length, 1280);
});

test("the frame stays inside the photo and never gets too small", () => {
  assert.deepEqual(dragBox({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, "move", 9, -9), { x: 0.5, y: 0, w: 0.5, h: 0.5 });
  const small = dragBox(FIRST_BOX, "br", -5, -5);
  assert.ok(small.w >= 0.149 && small.h >= 0.149);
  const wide = dragBox(FIRST_BOX, "tl", -5, -5);
  assert.ok(wide.x === 0 && wide.y === 0 && Math.abs(wide.w - 0.94) < 1e-9);
});

test("a long comparison can be stopped and leaves room for the screen", async () => {
  const code = drawing(stripes);
  const photos = Array.from({ length: 5000 }, (_, i) => ({ product_id: i, code: packPhotoCode(code) }));
  let turns = 0;
  const clock = setInterval(() => { turns += 1; }, 1);
  assert.equal((await rankProducts(code, photos)).length, 24);
  clearInterval(clock);
  assert.ok(turns > 3);
  const start = Date.now();
  assert.equal(await rankProducts(code, photos, { stopped: () => true }), null);
  assert.ok(Date.now() - start < 100);
});
