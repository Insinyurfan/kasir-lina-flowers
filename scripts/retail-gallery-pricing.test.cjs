/* eslint-disable @typescript-eslint/no-require-imports -- Uji Node CommonJS. */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { retailPcsPrice, productPriceOptions } = require("./retail-gallery-pricing.cjs");

test("konversi gross ke harga pcs memakai Math.round", () => {
  assert.equal(retailPcsPrice(144000, "gross").amount, 1000);
  assert.equal(retailPcsPrice(145, "gross").amount, 1);
  assert.equal(retailPcsPrice(216, "gross").amount, 2);
});

test("varian memakai harga absolut walau induk nol", () => {
  const product = { harga: 0, satuanHarga: "gross", variants: [{ id: 2, priceModifier: 288000 }] };
  assert.deepEqual(productPriceOptions(product).map((row) => row.amount), [2000]);
  assert.match(productPriceOptions(product)[0].source, /absolut/);
});

test("angka ekstrem dan sumber tak sah diblokir", () => {
  assert.equal(retailPcsPrice(0, "gross").amount, null);
  assert.equal(retailPcsPrice(2147483647, "pcs").amount, 2147483647);
  assert.equal(retailPcsPrice(2147483648, "gross").amount, null);
  assert.equal(retailPcsPrice(-1, "gross").amount, null);
  assert.equal(retailPcsPrice(100, "unknown").amount, null);
});

test("konversi murni, hasil rerun sama", () => {
  const product = { harga: 100000, satuanHarga: "gross", variants: [] };
  assert.deepEqual(productPriceOptions(product), productPriceOptions(product));
});
