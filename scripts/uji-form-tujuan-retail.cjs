/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const values = [];
let index = 0;
const reactMock = { ...React, useState(initial) {
  const current = index++;
  if (!(current in values)) values[current] = typeof initial === "function" ? initial() : initial;
  return [values[current], next => { values[current] = typeof next === "function" ? next(values[current]) : next; }];
} };
const PinMock = () => React.createElement("button", { type: "button" }, "Pilih pin di peta");
const cache = new Map();
function load(name) {
  if (name === "react") return reactMock;
  if (name === "@/components/LocationPinPicker") return { __esModule: true, default: PinMock };
  if (!name.startsWith("@/")) return require(name);
  if (cache.has(name)) return cache.get(name);
  const base = path.join(__dirname, "..", name.slice(2));
  const file = [base + ".tsx", base + ".ts"].find(fs.existsSync);
  assert(file, name);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText;
  const exports = {};
  cache.set(name, exports);
  new Function("require", "exports", js)(load, exports);
  return exports;
}
const Form = load("@/components/RetailShippingDestinationForm").default;
const render = () => { index = 0; return Form(); };
const find = (node, match) => {
  if (!node || typeof node !== "object") return null;
  if (match(node)) return node;
  for (const child of Array.isArray(node.props?.children) ? node.props.children : [node.props?.children]) {
    const found = find(child, match); if (found) return found;
  }
  return null;
};
const originalFetch = global.fetch;
let calls = 0;
global.fetch = () => { calls++; throw new Error("Form tidak boleh meminta API"); };
try {
  let tree = render();
  let html = renderToStaticMarkup(tree);
  assert(html.includes("Siapkan alamat pengiriman") && html.includes("Periksa kelengkapan alamat"));
  assert(html.includes("Nama penerima") && html.includes("Kode pos") && html.includes("Pilih pin di peta"));
  assert(!html.includes("Bayar sekarang") && !html.includes("Rp0"));
  find(tree, node => node.type === "form").props.onSubmit({ preventDefault() {} });
  html = renderToStaticMarkup(render());
  assert(html.includes("Perbaiki data tujuan") && html.includes("Titik tujuan"));
  values[0] = { recipientName: "Pembeli", phone: "081234567890", address: "Jalan Melati nomor 1",
    province: "Jawa Barat", city: "Bandung", district: "Coblong", postalCode: "40132",
    latitude: "-6.89", longitude: "107.61" };
  values[1] = true;
  tree = render();
  html = renderToStaticMarkup(tree);
  assert(html.includes("Alamat dan titik tujuan lengkap") && html.includes("Belum ada tarif"));
  const pin = find(tree, node => node.type === PinMock);
  assert.equal(pin.props.purpose, "destination");
  pin.props.onChange(-6.9, 107.62);
  assert.deepEqual([values[0].latitude, values[0].longitude], ["-6.9", "107.62"]);
  assert.equal(values[1], false);
  tree = render();
  const latitudeInput = find(tree, node => node.type === "input" && node.props.value === "-6.9");
  latitudeInput.props.onChange({ target: { value: "-6.95" } });
  assert.equal(values[0].latitude, "-6.95");
  assert.equal(calls, 0);
  console.log("Form tujuan retail: SSR, validasi, pin dan tanpa permintaan API lulus.");
} finally { global.fetch = originalFetch; }
