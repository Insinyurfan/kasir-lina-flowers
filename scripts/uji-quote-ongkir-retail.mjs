import assert from "node:assert/strict";
import { quoteRetailShipping } from "../lib/retailShippingQuote.ts";

const line = { productId: 1, variantId: null, quantity: 2,
  measurements: { weightGrams: 100, lengthMm: 100, widthMm: 80, heightMm: 40 } };
const draft = { source: "OWNER_MEASURED", sourceVersion: "ukur-1", tareGrams: 30,
  lengthMm: 250, widthMm: 180, heightMm: 100,
  allocations: [{ productId: 1, variantId: null, quantity: 2 }] };
const input = { lines: [line], drafts: [draft], declaredValue: 50000,
  origin: { active: true, postalCode: "12345", latitude: -6.2, longitude: 106.8 },
  destination: { postalCode: "54321", latitude: -6.3, longitude: 106.9 } };
const key = "biteship_test.fake";
let calls = 0;
const never = async () => { calls++; throw Error("Provider tidak boleh dipanggil"); };
const badInputs = [
  { ...input, drafts: null },
  { ...input, lines: [{ ...line, measurements: { ...line.measurements, weightGrams: null } }] },
  { ...input, drafts: [{ ...draft, allocations: [] }] },
  { ...input, drafts: [{ ...draft, allocations: [{ ...draft.allocations[0], quantity: 1 }] }] },
  { ...input, drafts: [draft, draft] },
  { ...input, destination: { ...input.destination, postalCode: "" } },
  { ...input, destination: { ...input.destination, longitude: null } },
  { ...input, declaredValue: 0 },
];
for (const bad of badInputs) {
  const result = await quoteRetailShipping(bad, key, never);
  assert.equal(result.status, "NOT_READY");
  assert.ok(result.reasons.length > 0);
  assert.ok(!JSON.stringify(result).includes('"price"'));
}
assert.equal(calls, 0);

const option = (courier, code, price) => ({ courier_code: courier, courier_name: courier,
  courier_service_code: code, courier_service_name: code, available_collection_method: ["pickup"],
  currency: "IDR", duration: "1 hari", price });
const fetcher = async (_url, init) => {
  calls++;
  assert.equal(init.headers.Authorization, key);
  const body = JSON.parse(init.body);
  assert.deepEqual(body.items, [{ name: "Paket Lina Flowers", value: 50000,
    weight: 230, length: 25, width: 18, height: 10, quantity: 1 }]);
  return { ok: true, json: async () => ({ success: true, pricing: [
    option("sicepat", "reg", 15000), option("gojek", "instant", 18000),
    option("grab", "instant", 19000), option("jne", "reg", 8000),
  ] }) };
};
const quote = await quoteRetailShipping(input, key, fetcher);
assert.equal(calls, 2);
assert.equal(quote.status, "EVALUATED");
assert.equal(quote.packageVersion, "ukur-1");
assert.equal(quote.requiresRecheckBeforeBilling, true);
assert.ok(!Number.isNaN(Date.parse(quote.checkedAt)));
assert.deepEqual(quote.regular.options.map(item => item.courierCode), ["sicepat"]);
assert.deepEqual(quote.instant.options.map(item => item.courierCode), ["gojek", "grab"]);
const serialized = JSON.stringify(quote);
for (const secret of [key, "12345", "54321", "106.8", "106.9", "Authorization", "pricing"]) {
  assert.ok(!serialized.includes(secret), `Keluaran memuat data sensitif: ${secret}`);
}

const noPin = { ...input, origin: { ...input.origin, latitude: null, longitude: null } };
const regularOnly = await quoteRetailShipping(noPin, key, fetcher);
assert.equal(calls, 3);
assert.equal(regularOnly.regular.status, "READY");
assert.equal(regularOnly.instant.status, "NOT_READY");
assert.ok(regularOnly.checkedAt);

const noKey = await quoteRetailShipping(input, undefined, never);
assert.equal(noKey.regular.status, "UNAVAILABLE");
assert.equal(noKey.instant.status, "UNAVAILABLE");
assert.equal(noKey.checkedAt, null);
assert.equal(calls, 3);

const partial = await quoteRetailShipping(input, key, async (_url, init) => {
  const body = JSON.parse(init.body);
  if (body.couriers === "sicepat") return { ok: true, json: async () => ({ success: true, pricing: [] }) };
  return { ok: false, json: async () => ({}) };
});
assert.equal(partial.regular.status, "NO_SERVICE");
assert.equal(partial.instant.status, "UNAVAILABLE");
assert.ok(partial.checkedAt);
assert.ok(!JSON.stringify(partial).includes('"price":0'));

console.log("Penghubung quote retail: kesiapan paket/rute, dua mode, privasi, dan kegagalan parsial lulus tanpa jaringan.");
