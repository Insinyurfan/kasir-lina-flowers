import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fetchRetailCatalog, filterRetailProducts, optionStatus, parseRetailCatalog, preferredOption, productionText, retailCriteriaKey, retailGallery, startingPrice } from "../lib/retailStorefront.ts";

const option = (id, price, available = true) => ({ id, name: `Pilihan ${id}`, photo: null, price, available, status: available ? "AVAILABLE" : "UNAVAILABLE", estimate: { min: 2, max: 4 } });
const product = (id, slug, name, category, options) => ({ id, slug, name, description: `Deskripsi ${name}`, category: { name: category, slug: category.toLowerCase() }, photo: null, photos: [], options });
const rows = parseRetailCatalog([
  product(5, "mawar", "Mawar", "Bunga", [option(11, 12000), option(12, 8000)]),
  product(4, "melati", "Melati", "Bunga", [option(13, 8000, false)]),
  product(3, "pita", "Pita", "Aksesori", [option(null, 5000)]),
]);
assert.equal(startingPrice(rows[0]), 8000);
assert.deepEqual(filterRetailProducts(rows, "deskripsi mawar", "bunga", "available", "low").map(p => p.slug), ["mawar"]);
assert.deepEqual(filterRetailProducts(rows, "", "", "all", "low").map(p => p.slug), ["pita", "mawar", "melati"]);
assert.deepEqual(filterRetailProducts(rows, "", "", "unavailable", "newest").map(p => p.slug), ["melati"]);
assert.notEqual(retailCriteriaKey("ma", "", "all", "newest"), retailCriteriaKey("me", "", "all", "newest"));
assert.equal(preferredOption(rows[0]).id, 11);
assert.equal(preferredOption(rows[1]).id, 13);
assert.deepEqual(retailGallery(rows[0]), { nama_produk: "Mawar", gambar: null, gambarTambahan: [] });
assert.equal(optionStatus(rows[1].options[0]), "Sementara tidak tersedia");
assert.equal(productionText(rows[0].options[0]), "Produksi 2–4 hari kalender");
assert.equal(optionStatus({ ...rows[0].options[0], status: "PRE_ORDER" }), "Pre-order");
assert.throws(() => parseRetailCatalog([product(1, "rahasia", "Rahasia", "Bunga", [{ ...option(1, 10000), status: "HIDDEN" }])]));
assert.throws(() => parseRetailCatalog({ error: "Tidak tersedia" }));
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "/api/katalog-retail");
    assert.equal(init.cache, "no-store");
    return { ok: true, json: async () => rows };
  };
  assert.equal((await fetchRetailCatalog()).length, 3);
  globalThis.fetch = async () => ({ ok: true, json: async () => [] });
  assert.deepEqual(await fetchRetailCatalog(), []);
  globalThis.fetch = async () => ({ ok: false });
  await assert.rejects(fetchRetailCatalog());
} finally {
  globalThis.fetch = originalFetch;
}
const handlers = new Map();
runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
  self: { addEventListener: (name, handler) => handlers.set(name, handler) },
});
for (const path of ["/api/katalog-retail", "/toko", "/toko/p/mawar"]) {
  let intercepted = false;
  handlers.get("fetch")({ request: { method: "GET", url: `https://uji.invalid${path}`, destination: "document", mode: "navigate" }, respondWith: () => { intercepted = true; } });
  assert.equal(intercepted, false, `${path} tidak boleh disajikan dari cache halaman`);
}
console.log("Logika etalase retail lulus.");
