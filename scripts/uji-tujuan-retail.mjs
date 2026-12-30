import assert from "node:assert/strict";
import { emptyRetailDestination, readRetailShippingDestination } from "../lib/retailShippingDestination.ts";

const valid = { recipientName: " Pembeli ", phone: "+628123456789", address: "Jalan Mawar nomor 1",
  province: "Jawa Barat", city: "Bandung", district: "Coblong", postalCode: "01234",
  latitude: "-6.89123", longitude: "107.61000" };
const parsed = readRetailShippingDestination(valid);
assert.equal(parsed.ok, true);
assert.equal(parsed.value.recipientName, "Pembeli");
assert.equal(parsed.value.postalCode, "01234");
assert.equal(parsed.value.longitude, 107.61);
const regularOnly = readRetailShippingDestination({ ...valid, latitude: "", longitude: "" });
assert.equal(regularOnly.ok, true);
assert.equal(regularOnly.value.latitude, null);
assert.equal(regularOnly.value.longitude, null);
const invalid = patch => {
  const result = readRetailShippingDestination({ ...valid, ...patch });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
};
invalid(emptyRetailDestination);
invalid({ recipientName: "X".repeat(121) });
invalid({ address: " " });
invalid({ phone: "08-123" });
invalid({ postalCode: "1234" });
invalid({ postalCode: "123456" });
invalid({ latitude: "", longitude: "107" });
invalid({ latitude: "-91" });
invalid({ longitude: "Infinity" });
invalid({ longitude: "181" });
invalid({ province: "X".repeat(121) });
invalid({ province: "Tidak Ada" });
invalid({ country: "Singapura" });
invalid({ apartment: "X".repeat(121) });
invalid({ unexpected: "data" });
assert.equal(readRetailShippingDestination(null).ok, false);
assert.equal(readRetailShippingDestination({ ...valid, latitude: "0", longitude: "0" }).ok, true);
console.log("Validasi tujuan retail lulus.");
