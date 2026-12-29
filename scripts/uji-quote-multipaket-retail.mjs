import assert from "node:assert/strict";
import { quoteRetailShipping } from "../lib/retailShippingQuote.ts";
import { planRetailPacking } from "../lib/retailPackingRule.ts";

const line = { productId: 1, variantId: null, quantity: 2,
  measurements: { weightGrams: 100, lengthMm: 100, widthMm: 80, heightMm: 40 } };
const rule = { id: 1, productId: 1, variantId: null, maxPieces: 1, tareGrams: 30,
  lengthMm: 250, widthMm: 180, heightMm: 100, active: true, version: 2 };
const plan = planRetailPacking([line], [rule]);
assert.equal(plan.status, "READY");
const input = { lines: [line], drafts: plan.drafts, declaredValue: 20000, declaredValues: [10000, 10000],
  origin: { active: true, postalCode: "12345", latitude: -6.2, longitude: 106.8 },
  destination: { postalCode: "54321", latitude: -6.3, longitude: 106.9 } };
const key = "biteship_test.fake";
let calls = 0;
const never = async () => { calls++; throw Error("Tidak boleh dipanggil"); };
assert.equal((await quoteRetailShipping({ ...input, declaredValues: undefined }, key, never)).status, "NOT_READY");
assert.equal((await quoteRetailShipping({ ...input, declaredValues: [10000, 9999] }, key, never)).status, "NOT_READY");
assert.equal(calls, 0);
const option = (courier, service, price) => ({ courier_code: courier, courier_name: courier,
  courier_service_code: service, courier_service_name: service, available_collection_method: ["pickup"],
  currency: "IDR", duration: "1 hari", price });
const fetcher = async (_url, init) => {
  calls++;
  const body = JSON.parse(init.body);
  assert.equal(body.items[0].value, 10000);
  assert.equal(body.items[0].weight, 130);
  assert.equal(init.headers.Authorization, key);
  const regular = body.couriers === "sicepat";
  const index = calls;
  return { ok: true, json: async () => ({ success: true,
    pricing: regular ? [option("sicepat", "reg", index === 1 ? 14000 : 16000)] :
      [option("gojek", "instant", 20000), ...(index === 3 ? [option("grab", "instant", 21000)] : [])] }) };
};
const quote = await quoteRetailShipping(input, key, fetcher);
assert.equal(calls, 4);
assert.equal(quote.status, "EVALUATED");
assert.equal(quote.parcelCount, 2);
assert.equal(quote.packageVersion, "rule-1-v2|rule-1-v2");
assert.equal(quote.regular.status, "READY");
assert.equal(quote.regular.options[0].price, 30000);
assert.equal(quote.instant.status, "READY");
assert.deepEqual(quote.instant.options.map(item => item.courierCode), ["gojek"]);
assert.equal(quote.instant.options[0].price, 40000);
assert.equal(quote.instant.options[0].duration, null);
assert.equal(quote.requiresRecheckBeforeBilling, true);
assert(!JSON.stringify(quote).includes(key));
assert(!JSON.stringify(quote).includes("12345"));
const partial = await quoteRetailShipping(input, key, async (_url, init) => {
  const body = JSON.parse(init.body);
  if (body.couriers === "sicepat") return { ok: true, json: async () => ({ success: true, pricing: [] }) };
  return { ok: false, json: async () => ({}) };
});
assert.equal(partial.regular.status, "NO_SERVICE");
assert.equal(partial.instant.status, "UNAVAILABLE");
assert(!JSON.stringify(partial).includes('"price":0'));
const overflow = await quoteRetailShipping(input, key, async (_url, init) => {
  const mode = JSON.parse(init.body).couriers;
  return { ok: true, json: async () => ({ success: true, pricing: mode === "sicepat" ?
    [option("sicepat", "reg", 2000000000)] : [] }) };
});
assert.equal(overflow.regular.status, "UNAVAILABLE");
assert.ok(overflow.checkedAt);
console.log("Tarif multi paket: nilai per paket, agregasi layanan bersama, kegagalan parsial, dan privasi lulus.");
