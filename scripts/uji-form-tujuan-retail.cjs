/* eslint-disable @typescript-eslint/no-require-imports -- Pemeriksaan komponen tanpa browser. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const values = [];
let index = 0;
const reactMock = { ...React,
  useState(initial) {
    const current = index++;
    if (!(current in values)) values[current] = typeof initial === "function" ? initial() : initial;
    return [values[current], next => { values[current] = typeof next === "function" ? next(values[current]) : next; }];
  },
  useRef: initial => ({ current: initial }),
  useEffect: () => {},
};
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
const rows = [{ productId: 1, variantId: null, quantity: 2 }];
const render = () => { index = 0; return Form({ rows }); };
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
global.fetch = async (_url, init) => {
  calls++;
  const body = JSON.parse(init.body);
  assert.deepEqual(body.rows, rows);
  assert.equal(body.destination.postalCode, "40132");
  return { ok: true, json: async () => ({ status: "EVALUATED", packageVersion: "rule-1-v1",
    parcelCount: 1, subtotal: 7000, checkedAt: "2026-12-29T12:00:00.000Z", requiresRecheckBeforeBilling: true,
    regular: { status: "READY", mode: "REGULAR", options: [{ courierCode: "sicepat", courierName: "SiCepat",
      serviceCode: "reg", serviceName: "REG", duration: "1 hari", price: 15000, currency: "IDR" }] },
    instant: { status: "NO_SERVICE", mode: "INSTANT" },
  }) };
};
(async () => {
  try {
    let tree = render();
    let html = renderToStaticMarkup(tree);
    assert(html.includes("Siapkan alamat pengiriman") && html.includes("Cek ongkir"));
    assert(html.includes("Nama penerima") && html.includes("Kode pos") && html.includes("Pilih pin di peta"));
    assert(!html.includes("Bayar sekarang") && !html.includes("Rp0"));
    await find(tree, node => node.type === "form").props.onSubmit({ preventDefault() {} });
    html = renderToStaticMarkup(render());
    assert(html.includes("Perbaiki data tujuan") && html.includes("Titik tujuan"));
    assert.equal(calls, 0);
    values[0] = { recipientName: "Pembeli", phone: "081234567890", address: "Jalan Melati nomor 1",
      province: "Jawa Barat", city: "Bandung", district: "Coblong", postalCode: "40132",
      latitude: "-6.89", longitude: "107.61" };
    tree = render();
    await find(tree, node => node.type === "form").props.onSubmit({ preventDefault() {} });
    assert.equal(calls, 1);
    html = renderToStaticMarkup(render());
    assert(html.includes("SiCepat reguler") && html.includes("15.000") && html.includes("perlu diperiksa ulang"), html.slice(-1500));
    const pin = find(render(), node => node.type === PinMock);
    assert.equal(pin.props.purpose, "destination");
    pin.props.onChange(-6.9, 107.62);
    assert.deepEqual([values[0].latitude, values[0].longitude], ["-6.9", "107.62"]);
    assert.equal(values[1], false);
    assert.equal(values[2], null);
    const latitudeInput = find(render(), node => node.type === "input" && node.props.value === "-6.9");
    latitudeInput.props.onChange({ target: { value: "-6.95" } });
    assert.equal(values[0].latitude, "-6.95");
    assert.equal(calls, 1);
    console.log("Form tujuan retail: validasi, quote, layanan, dan invalidasi saat pin berubah lulus.");
  } finally { global.fetch = originalFetch; }
})().catch(error => { console.error(error); process.exitCode = 1; });
