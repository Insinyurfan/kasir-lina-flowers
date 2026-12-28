import assert from "node:assert/strict";
import { effectiveShippingMeasurements, estimateShippingPackages } from "../lib/shippingPackage.ts";

const base = { productId: 5, variantId: null, quantity: 2,
  measurements: { weightGrams: 25, lengthMm: 100, widthMm: 50, heightMm: 20 } };
const variant = { productId: 5, variantId: 9, quantity: 1,
  measurements: { weightGrams: 35, lengthMm: 140, widthMm: 80, heightMm: 35 } };
assert.deepEqual(effectiveShippingMeasurements(base.measurements, null), base.measurements);
assert.deepEqual(effectiveShippingMeasurements(base.measurements, variant.measurements), variant.measurements);
assert.equal(effectiveShippingMeasurements(base.measurements, { ...variant.measurements, widthMm: null }).widthMm, null);
const single = { source: "OWNER_MEASURED", sourceVersion: "ukur-1", tareGrams: 50,
  lengthMm: 300, widthMm: 200, heightMm: 100,
  allocations: [{ productId: 5, variantId: null, quantity: 2 }, { productId: 5, variantId: 9, quantity: 1 }] };
const ready = estimateShippingPackages([base, variant], [single]);
assert.equal(ready.status, "READY");
assert.equal(ready.totalPieces, 3);
assert.equal(ready.totalPhysicalGrams, 135);
assert.deepEqual([ready.parcels[0].contentGrams, ready.parcels[0].tareGrams, ready.parcels[0].physicalGrams, ready.parcels[0].outerVolumeCm3], [85, 50, 135, 6000]);
assert.equal(ready.parcels[0].sourceVersion, "ukur-1");
assert(!("shippingRate" in ready) && !("packingFee" in ready) && !("billableWeight" in ready));

const two = estimateShippingPackages([base, variant], [
  { ...single, allocations: [single.allocations[0]], tareGrams: 20 },
  { ...single, source: "RULE", sourceVersion: "aturan-2", allocations: [single.allocations[1]], tareGrams: 10, lengthMm: 250 },
]);
assert.equal(two.status, "READY");
assert.deepEqual(two.parcels.map(parcel => parcel.physicalGrams), [70, 45]);
assert.equal(two.totalPhysicalGrams, 115);
const three = estimateShippingPackages([base, variant], [
  { ...single, allocations: [{ productId: 5, variantId: null, quantity: 1 }], tareGrams: 10 },
  { ...single, allocations: [{ productId: 5, variantId: null, quantity: 1 }], tareGrams: 10 },
  { ...single, allocations: [single.allocations[1]], tareGrams: 10 },
]);
assert.equal(three.status, "READY");
assert.deepEqual(three.parcels.map(parcel => parcel.physicalGrams), [35, 35, 45]);

const rejected = (lines, plans, match) => {
  const result = estimateShippingPackages(lines, plans);
  assert.equal(result.status, "NOT_READY");
  assert(result.reasons.some(reason => reason.includes(match)), JSON.stringify(result.reasons));
  assert(!("parcels" in result) && !("totalPhysicalGrams" in result));
};
rejected([], [single], "Keranjang");
rejected([{ ...base, measurements: { ...base.measurements, widthMm: null } }], [single], "5:base");
rejected([base], null, "belum tersedia");
rejected([{ ...base, quantity: 0 }], [single], "tidak sah");
rejected([{ ...base, quantity: 1.5 }], [single], "tidak sah");
rejected([base, { ...base }], [single], "ganda");
rejected([base, { ...variant, measurements: { ...variant.measurements, weightGrams: -1 } }], [single], "5:9");
rejected([base, variant], [{ ...single, sourceVersion: "" }], "versi");
rejected([base, variant], [{ ...single, lengthMm: -1 }], "ukuran luar");
rejected([base, variant], [{ ...single, tareGrams: 1.5 }], "berat kemasan");
rejected([base, variant], [{ ...single, allocations: [single.allocations[0]] }], "5:9");
rejected([base, variant], [{ ...single, allocations: [...single.allocations, single.allocations[0]] }], "ganda");
rejected([base, variant], [{ ...single, allocations: [{ ...single.allocations[0], quantity: 3 }, single.allocations[1]] }], "melebihi");
rejected([base, variant], [{ ...single, allocations: [...single.allocations, { productId: 99, variantId: null, quantity: 1 }] }], "asing");
rejected([base, variant], [{ ...single, allocations: [{ ...single.allocations[0], quantity: 0 }, single.allocations[1]] }], "tidak sah");
rejected([{ ...base, quantity: 2_147_483_647, measurements: { ...base.measurements, weightGrams: 10_000_000 } }],
  [{ ...single, allocations: [{ productId: 5, variantId: null, quantity: 2_147_483_647 }] }], "batas");
rejected([base, variant], [{ ...single, tareGrams: 2_147_483_647 }], "batas");

const large = estimateShippingPackages([{ ...base, quantity: 7200 }], [{ ...single, allocations: [{ productId: 5, variantId: null, quantity: 7200 }] }]);
assert.equal(large.status, "READY");
assert.equal(large.totalPhysicalGrams, 180050);
console.log("Estimasi dasar paket retail lulus.");
