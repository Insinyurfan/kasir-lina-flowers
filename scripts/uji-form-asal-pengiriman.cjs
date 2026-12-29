/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

let values = [];
let index = 0;
const states = [];
const reactMock = { ...React,
  useState(initial) { const n = index++; const value = n in values ? values[n] : typeof initial === "function" ? initial() : initial;
    return [value, next => states.push([n, typeof next === "function" ? next(value) : next])]; },
  useSyncExternalStore: () => true,
  useEffect: () => {},
  useCallback: fn => fn,
};
const PinMock = () => React.createElement("button", { type: "button" }, "Pilih pin di peta");
const cache = new Map();
function load(name) {
  if (name === "react") return reactMock;
  if (name === "@/lib/userSession") return { getSavedUserSession: () => ({ role: "Owner" }) };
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
const Page = load("@/app/(frontend)/asal-pengiriman-retail/page").default;
const { saringKelompok } = load("@/lib/menuNavigasi");
const originsInMenu = role => saringKelompok(role).flatMap(group => group.menu).some(item => item.href === "/asal-pengiriman-retail");
assert(originsInMenu("Owner"));
assert(!originsInMenu("Admin") && !originsInMenu("Tamu"));
const render = overrides => { values = overrides; index = 0; return Page(); };
const findForm = node => {
  if (!node || typeof node !== "object") return null;
  if (node.type === "form") return node;
  const children = node.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const found = findForm(child); if (found) return found;
  }
  return null;
};
const findPin = node => {
  if (!node || typeof node !== "object") return null;
  if (node.type === PinMock) return node;
  const children = node.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const found = findPin(child); if (found) return found;
  }
  return null;
};
const blank = render([]);
let html = renderToStaticMarkup(blank);
assert(html.includes("Tambah lokasi") && html.includes("Latitude") && html.includes("Memuat lokasi"));
assert(html.includes("Pilih pin di peta"));
assert(!html.includes("Jl. Contoh") && !html.includes("Alamat privat"));
html = renderToStaticMarkup(render([[], "ready"]));
assert(html.includes("Belum ada lokasi"));
html = renderToStaticMarkup(render([[], "error"]));
assert(html.includes("Coba lagi"));

const form = { name: "Rumah Uji", contactName: "Kontak Uji", phone: "081234567890", address: "Alamat uji",
  province: "DKI Jakarta", city: "Jakarta Pusat", district: "Gambir", postalCode: "10110",
  latitude: "-6.1", longitude: "106.8", pickupNotes: null, active: true, isDefault: true };
const originalFetch = global.fetch;
const calls = [];
global.fetch = async (_url, options) => { calls.push(options?.method ?? "GET"); return { ok: true,
  json: async () => options?.method ? { id: 1 } : [] }; };
(async () => {
  const tree = render([[], "ready", null, form]);
  const pin = findPin(tree);
  assert(pin);
  assert.equal(pin.props.latitude, -6.1);
  pin.props.onChange(-6.11, 106.82);
  assert(states.some(([n, value]) => n === 3 && value.latitude === "-6.11" && value.longitude === "106.82"));
  await findForm(tree).props.onSubmit({ preventDefault() {} });
  assert.deepEqual(calls, ["POST", "GET"]);
  assert(states.some(([n, value]) => n === 5 && value === "Lokasi asal berhasil disimpan."));
  console.log("Form asal retail: keadaan kosong/galat, koordinat, dan simpan lulus.");
})().finally(() => { global.fetch = originalFetch; });
