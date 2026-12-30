import assert from "node:assert/strict";
import { prepareBiteshipRateRequest, quoteBiteshipRates } from "../lib/biteshipRateQuote.ts";
import { estimateShippingPackages } from "../lib/shippingPackage.ts";

const measurements = { weightGrams: 100, lengthMm: 100, widthMm: 80, heightMm: 40 };
const packages = estimateShippingPackages(
  [{ productId: 1, variantId: null, quantity: 2, measurements }],
  [{ source: "OWNER_MEASURED", sourceVersion: "ukur-1", tareGrams: 30,
    lengthMm: 250, widthMm: 180, heightMm: 100,
    allocations: [{ productId: 1, variantId: null, quantity: 2 }] }],
);
assert.equal(packages.status, "READY");
const input = { origin: { postalCode: "12345", latitude: -6.2, longitude: 106.8, active: true },
  destination: { postalCode: "54321", latitude: -6.3, longitude: 106.9 }, packages, declaredValue: 50000 };
const regular = prepareBiteshipRateRequest(input, "REGULAR");
assert.equal(regular.status, "READY");
assert.deepEqual(regular.body, { couriers: "sicepat", origin_postal_code: 12345, destination_postal_code: 54321,
  items: [{ name: "Paket Lina Flowers", value: 50000, weight: 230, length: 25, width: 18, height: 10, quantity: 1 }] });
const instant = prepareBiteshipRateRequest(input, "INSTANT");
assert.equal(instant.status, "READY");
assert.equal(instant.body.couriers, "gojek,grab");
assert.equal(instant.body.origin_latitude, -6.2);
assert.equal(instant.body.destination_longitude, 106.9);
assert.ok(!("origin_postal_code" in instant.body));
const originWithoutPin = { ...input, origin: { ...input.origin, latitude: null, longitude: null } };
assert.equal(prepareBiteshipRateRequest(originWithoutPin, "REGULAR").status, "READY");
assert.equal(prepareBiteshipRateRequest(originWithoutPin, "INSTANT").status, "NOT_READY");
const destinationWithoutPin = { ...input, destination: { ...input.destination, latitude: null, longitude: null } };
assert.equal(prepareBiteshipRateRequest(destinationWithoutPin, "REGULAR").status, "READY");
assert.equal(prepareBiteshipRateRequest(destinationWithoutPin, "INSTANT").status, "NOT_READY");
assert.equal(prepareBiteshipRateRequest({ ...input, origin: { ...input.origin, latitude: null } }, "REGULAR").status, "NOT_READY");

let calls = 0;
const never = () => { calls++; throw Error("fetch seharusnya tidak dipanggil"); };
const incomplete = [
  { ...input, origin: { ...input.origin, active: false } },
  { ...input, destination: { ...input.destination, postalCode: "" } },
  { ...input, destination: { ...input.destination, longitude: 200 } },
  { ...input, declaredValue: 0 },
  { ...input, packages: { status: "NOT_READY", reasons: ["Belum diukur"] } },
  { ...input, packages: { ...packages, parcels: [packages.parcels[0], packages.parcels[0]] } },
  { ...input, packages: { ...packages, parcels: [{ ...packages.parcels[0], physicalGrams: 0 }] } },
];
for (const invalid of incomplete) {
  assert.equal((await quoteBiteshipRates(invalid, "REGULAR", "biteship_test.fake", never)).status, "NOT_READY");
}
assert.equal((await quoteBiteshipRates(originWithoutPin, "INSTANT", "biteship_test.fake", never)).status, "NOT_READY");
assert.equal(calls, 0);
assert.equal((await quoteBiteshipRates(input, "REGULAR", undefined, never)).status, "UNAVAILABLE");
assert.equal(calls, 0);

const option = (courier, code, price, extra = {}) => ({ courier_code: courier, courier_name: courier,
  courier_service_code: code, courier_service_name: code, available_collection_method: ["pickup"],
  currency: "IDR", duration: "1 hari", price, ...extra });
const pricing = [option("sicepat", "reg", 15000), option("sicepat", "reg", 15000),
  option("sicepat", "best", 22000), option("sicepat", "reg", undefined), option("sicepat", "reg", 11000, { available_collection_method: ["drop_off"] }),
  option("jne", "reg", 7000), option("gojek", "instant", 18000), option("grab", "instant", 19000),
  option("grab", "same_day", 12000), option("grab", "instant_car", 32000, { currency: "USD" })];
const mock = (body, ok = true) => async (url, init) => {
  calls++;
  assert.equal(url, "https://api.biteship.com/v1/rates/couriers");
  assert.equal(init.method, "POST");
  assert.equal(init.cache, "no-store");
  assert.equal(init.headers.Authorization, "biteship_test.fake");
  return { ok, json: async () => body };
};
const regularResult = await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", mock({ success: true, pricing }));
assert.deepEqual(regularResult, { status: "READY", mode: "REGULAR", options: [
  { courierCode: "sicepat", courierName: "sicepat", serviceCode: "reg", serviceName: "reg", duration: "1 hari", price: 15000, currency: "IDR" }] });
assert.ok(!JSON.stringify(regularResult).includes("12345"));
assert.ok(!JSON.stringify(regularResult).includes("biteship_test.fake"));
const instantResult = await quoteBiteshipRates(input, "INSTANT", "biteship_test.fake", mock({ success: true, pricing }));
assert.deepEqual(instantResult.options.map(item => item.courierCode), ["gojek", "grab"]);
assert.equal(calls, 2);

assert.deepEqual(await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", mock({ success: true, pricing: [] })),
  { status: "NO_SERVICE", mode: "REGULAR" });
assert.deepEqual(await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", mock({}, false)),
  { status: "UNAVAILABLE", mode: "REGULAR" });
assert.equal((await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", mock({ success: true }))).status, "UNAVAILABLE");
assert.equal((await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", async () => { throw Error("secret"); })).status, "UNAVAILABLE");
assert.equal((await quoteBiteshipRates(input, "REGULAR", "biteship_test.fake", async () =>
  ({ ok: true, json: async () => { throw Error("invalid json"); } }))).status, "UNAVAILABLE");
console.log("Adapter tarif Biteship: validasi, payload, filter, privasi dan kegagalan lulus tanpa request jaringan.");
