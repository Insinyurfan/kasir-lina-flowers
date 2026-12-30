import assert from "node:assert/strict";
import { planRetailPackageProfiles } from "../lib/retailPackageProfile.ts";

const empty = { weightGrams: null, lengthMm: null, widthMm: null, heightMm: null };
const row = (quantity, name = "Bando", variantId = null) => ({
  name, categoryId: null, line: { productId: 44, variantId, quantity, measurements: empty },
});
const standard = { id: 1, scope: "STANDARD", categoryId: null, productId: null, variantId: null,
  maxPieces: 3, weightGrams: 1000, lengthMm: 300, widthMm: 200, heightMm: 100,
  active: true, version: 2, approvedById: 1, approvedAt: new Date() };
const noProfile = planRetailPackageProfiles([row(1)], [], []);
assert.equal(noProfile.status, "NOT_READY");
const packed = planRetailPackageProfiles([row(5)], [standard], []);
assert.equal(packed.status, "READY");
assert.deepEqual(packed.estimate.parcels.map((p) => p.physicalGrams), [1000, 1000]);
assert.deepEqual(packed.estimate.parcels.map((p) => p.contentGrams), [null, null]);
assert.deepEqual(packed.drafts.map((p) => p.allocations[0].quantity), [3, 2]);
assert(packed.drafts.every((p) => p.sourceVersion === "profile-1-v2"));
assert.equal(planRetailPackageProfiles([row(37)], [standard], []).status, "NOT_READY");
assert.equal(planRetailPackageProfiles([row(1, "Bunga Tulip")], [standard], []).status, "NOT_READY");
const special = { ...standard, id: 2, scope: "PRODUCT", productId: 44 };
assert.equal(planRetailPackageProfiles([row(1, "Bunga Tulip")], [standard, special], []).status, "READY");
const variant = { ...special, id: 3, scope: "VARIANT", variantId: 9, weightGrams: 1500 };
const selected = planRetailPackageProfiles([row(1, "Bando", 9)], [standard, special, variant], []);
assert.equal(selected.status, "READY");
assert.equal(selected.estimate.parcels[0].physicalGrams, 1500);
assert.equal(planRetailPackageProfiles([row(1)], [{ ...standard, active: false }], []).status, "NOT_READY");
assert.equal(planRetailPackageProfiles([row(1)], [standard, { ...standard, id: 4 }], []).status, "NOT_READY");
const measured = { ...row(2), line: { ...row(2).line,
  measurements: { weightGrams: 600, lengthMm: 100, widthMm: 100, heightMm: 50 } } };
assert.equal(planRetailPackageProfiles([measured], [standard], []).status, "NOT_READY");
console.log("Profil paket: kapasitas, alokasi, versi, tulip, prioritas dan batas berat lulus.");
