import test from "node:test";
import assert from "node:assert/strict";
import { photoSources, sizedPhoto } from "./mediaUrl.js";

test("our own photos come in the size that fits, others untouched", () => {
  const own = "https://api.test/api/v1/media/products/a.png";
  assert.equal(sizedPhoto(own, 100), `${own}?w=180`);
  assert.equal(sizedPhoto(own, 361), `${own}?w=540`);
  assert.equal(sizedPhoto(own, 5000), `${own}?w=1000`);
  for (const other of ["https://cdn.test/a.jpg", "https://api.test/api/v1/media/logo.svg", "", undefined]) assert.equal(sizedPhoto(other, 100), other);
  assert.match(photoSources(own, "50vw").srcSet, /\?w=180 180w, .*\?w=1000 1000w$/);
  assert.deepEqual(photoSources("https://cdn.test/a.jpg", "50vw"), { src: "https://cdn.test/a.jpg" });
});
