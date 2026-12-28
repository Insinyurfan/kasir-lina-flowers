/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const root = path.resolve(__dirname, "..");
const modules = new Map();
let scenario;
let slug = "mawar-uji";
let cartRows = [];
let cartLoaded = true;
const mocks = {
  "@/lib/useRetailCatalog": { useRetailCatalog: () => scenario },
  "@/lib/RetailCartProvider": { useRetailCart: () => ({
    rows: cartRows, loaded: cartLoaded, count: cartRows.reduce((sum, row) => sum + row.quantity, 0),
    add: async () => ({ ok: true, message: "Produk ditambahkan ke keranjang retail." }),
    setQuantity: () => ({ ok: true, message: "Jumlah diperbarui." }), remove: () => {}, clear: () => {}, acknowledge: () => {},
  }) },
  "next/navigation": { useParams: () => ({ slug }) },
  "next/image": { __esModule: true, default: ({ src, alt, ...rest }) => React.createElement("img", { src, alt, className: rest.className }) },
  "@/components/PenampilFoto": { PenampilFoto: () => null },
};

function load(name) {
  if (mocks[name]) return mocks[name];
  if (!name.startsWith("@/")) return require(name);
  if (modules.has(name)) return modules.get(name);
  const base = path.join(root, name.slice(2));
  const file = [base + ".tsx", base + ".ts"].find(fs.existsSync);
  assert(file, `Module tidak ditemukan: ${name}`);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const out = {};
  modules.set(name, out);
  new Function("require", "exports", js)(load, out);
  return out;
}

const { parseRetailCatalog } = load("@/lib/retailStorefront");
const { daftarFoto } = load("@/lib/fotoProduk");
const { retailGallery } = load("@/lib/retailStorefront");
const store = load("@/app/toko/page").default;
const detail = load("@/app/toko/p/[slug]/page").default;
const cartPage = load("@/app/toko/keranjang/page").default;
const products = parseRetailCatalog([{
  id: 5, slug: "mawar-uji", name: "Mawar Uji", description: "Buket khusus", category: { name: "Buket", slug: "buket" },
  photo: "/icons/lina-apple-touch-icon.png", photos: ["/icons/lina-apple-touch-icon.png"],
  options: [
    { id: 10, name: "Merah", photo: null, price: 12000, available: true, status: "AVAILABLE", estimate: { min: 2, max: 4 } },
    { id: 11, name: "Biru", photo: "/icons/lina-apple-touch-icon.png", price: 8000, available: false, status: "UNAVAILABLE", estimate: { min: 3, max: 5 } },
  ],
}, {
  id: 4, slug: "pita-uji", name: "Pita Uji", description: "Pita sederhana", category: { name: "Aksesori", slug: "aksesori" },
  photo: "/icons/lina-apple-touch-icon.png", photos: [],
  options: [{ id: null, name: "Pita Uji", photo: null, price: 5000, available: true, status: "PRE_ORDER", estimate: { min: 2, max: 3 } }],
}, {
  id: 3, slug: "melati-uji", name: "Melati Uji", description: "Belum tersedia", category: { name: "Buket", slug: "buket" },
  photo: "/icons/lina-apple-touch-icon.png", photos: [],
  options: [{ id: null, name: "Melati Uji", photo: null, price: 9000, available: false, status: "UNAVAILABLE", estimate: { min: 4, max: 6 } }],
}]);
assert.deepEqual(daftarFoto(retailGallery(products[0]), { gambar: "/varian-biru.jpg" }), ["/varian-biru.jpg", "/icons/lina-apple-touch-icon.png"]);
assert.deepEqual(daftarFoto({ gambar: null, gambarTambahan: [] }), []);

const ready = rows => { scenario = { products: rows, state: "ready", reload: () => {} }; };
ready(products);
let html = renderToStaticMarkup(React.createElement(store)).replaceAll("\u00a0", "");
for (const word of ["Mawar Uji", "Pita Uji", "Buket", "Mulai dari", "Rp8.000", "Sementara tidak tersedia", "Katalog permintaan manual/grosir"]) assert(html.includes(word), word);
assert(html.includes("Pilihan yang dapat dipesan mulai") && html.includes("Rp12.000"));
assert(!html.includes("stok numerik"));
assert(!html.includes("Tambah ke keranjang"));
ready([]);
html = renderToStaticMarkup(React.createElement(store));
assert(html.includes("Belum ada produk retail"));
scenario = { products: null, state: "error", reload: () => {} };
html = renderToStaticMarkup(React.createElement(store));
assert(html.includes("Coba lagi") && html.includes("Buka katalog manual"));

ready(products);
html = renderToStaticMarkup(React.createElement(detail)).replaceAll("\u00a0", "");
for (const word of ["Mawar Uji", "Buket khusus", "Merah", "Biru", "Rp12.000", "Produksi 2–4 hari kalender", "Checkout retail"]) assert(html.includes(word), word);
assert(html.includes("Tambah ke keranjang") && html.includes("Keranjang"));
assert(!html.includes("Beli Sekarang") && !html.includes("Bayar sekarang"));
assert(!html.includes("Rp8.000"));
slug = "pita-uji";
html = renderToStaticMarkup(React.createElement(detail)).replaceAll("\u00a0", "");
assert(html.includes("Pre-order") && html.includes("Rp5.000"));
assert(!html.includes("Pilih variasi"));
slug = "ditarik";
html = renderToStaticMarkup(React.createElement(detail));
assert(html.includes("Produk tidak ditemukan") && !html.includes("Buket khusus"));
ready(products);
cartRows = [];
html = renderToStaticMarkup(React.createElement(cartPage));
assert(html.includes("Keranjang retail masih kosong") && html.includes("Jelajahi etalase"));
cartRows = [{ productId: 5, variantId: 10, quantity: 2, seen: { price: 11000, available: true, status: "AVAILABLE", estimate: { min: 2, max: 4 } } },
  { productId: 5, variantId: 11, quantity: 1, seen: { price: 4000, available: true, status: "PRE_ORDER", estimate: { min: 3, max: 5 } } },
  { productId: 99, variantId: null, quantity: 1, seen: { price: 6000, available: true, status: "AVAILABLE", estimate: null } }];
html = renderToStaticMarkup(React.createElement(cartPage)).replaceAll("\u00a0", "");
for (const word of ["Mawar Uji", "Merah", "Biru", "Rp12.000", "Rp24.000", "Jumlah pcs tersedia", "Keranjang (4)", "Saya sudah meninjau", "Pilihan tidak lagi ditampilkan", "Ongkir belum termasuk"]) assert(html.includes(word), word);
assert(!html.includes("Rp11.000") && !html.includes("Rp6.000") && !html.includes("Bayar sekarang"));
assert(html.includes("Hapus") && html.includes("Kosongkan keranjang"));
ready([{ ...products[0], options: [products[0].options[0]] }]);
cartRows = [cartRows[1]];
html = renderToStaticMarkup(React.createElement(cartPage));
assert(html.includes("Pilihan tidak lagi ditampilkan") && !html.includes("Mawar Uji") && !html.includes("Biru"));
scenario = { products: null, state: "error", reload: () => {} };
html = renderToStaticMarkup(React.createElement(cartPage));
assert(html.includes("Coba lagi") && !html.includes("Subtotal sementara") && !html.includes("Rp11.000"));
cartLoaded = false;
html = renderToStaticMarkup(React.createElement(cartPage));
assert(html.includes("Memuat keranjang") && !html.includes("Keranjang retail masih kosong"));
console.log("Render etalase dan detail retail lulus.");
