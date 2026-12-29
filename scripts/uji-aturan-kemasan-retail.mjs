import assert from "node:assert/strict";
import { PackingRuleInputError, planRetailPacking, readRetailPackingRuleInput } from "../lib/retailPackingRule.ts";

const measurements = { weightGrams: 100, lengthMm: 100, widthMm: 80, heightMm: 40 };
const rule = { id: 1, productId: 11, variantId: null, maxPieces: 2, tareGrams: 30,
  lengthMm: 250, widthMm: 180, heightMm: 100, active: true, version: 3 };
const input = { productId: 11, variantId: null, maxPieces: 2, tareGrams: 30,
  lengthMm: 250, widthMm: 180, heightMm: 100, active: true };
assert.deepEqual(readRetailPackingRuleInput(input, "create"), input);
assert.deepEqual(readRetailPackingRuleInput({ ...input, id: 1, version: 3 }, "update"), { ...input, id: 1, version: 3 });
for (const bad of [{ ...input, maxPieces: 0 }, { ...input, lengthMm: 1.5 },
  { ...input, tareGrams: -1 }, { ...input, active: "true" }, { ...input, extra: 1 },
  { ...input, variantId: 0 }, { ...input, productId: -1 }]) {
  assert.throws(() => readRetailPackingRuleInput(bad, "create"), PackingRuleInputError);
}
assert.throws(() => readRetailPackingRuleInput({ ...input, id: 1 }, "create"), PackingRuleInputError);
assert.throws(() => readRetailPackingRuleInput(input, "update"), PackingRuleInputError);

const lines = [{ productId: 11, variantId: null, quantity: 5, measurements }];
const plan = planRetailPacking(lines, [rule]);
assert.equal(plan.status, "READY");
assert.equal(plan.drafts.length, 3);
assert.deepEqual(plan.drafts.map(item => item.allocations[0].quantity), [2, 2, 1]);
assert.deepEqual(plan.estimate.parcels.map(item => item.physicalGrams), [230, 230, 130]);
assert(plan.drafts.every(item => item.sourceVersion === "rule-1-v3"));
const variant = { ...rule, id: 2, variantId: 12, maxPieces: 1, tareGrams: 50, version: 1 };
const mixed = planRetailPacking([{ productId: 11, variantId: 12, quantity: 1, measurements },
  { productId: 11, variantId: 13, quantity: 1, measurements }], [rule, variant]);
assert.equal(mixed.status, "READY");
assert.deepEqual(mixed.estimate.parcels.map(item => item.sourceVersion), ["rule-2-v1", "rule-1-v3"]);
assert.deepEqual(mixed.estimate.parcels.map(item => item.physicalGrams), [150, 130]);
const notReady = [
  planRetailPacking(lines, []),
  planRetailPacking(lines, [{ ...rule, active: false }]),
  planRetailPacking(lines, [{ ...rule, lengthMm: 50, widthMm: 70, heightMm: 30 }]),
  planRetailPacking([{ ...lines[0], quantity: 25 }], [rule]),
  planRetailPacking([{ ...lines[0], quantity: 0 }], [rule]),
  planRetailPacking([lines[0], lines[0]], [rule]),
];
assert(notReady.every(item => item.status === "NOT_READY"));
console.log("Aturan kemasan: validasi, varian, seluruh pcs, batas paket, dan ukuran lulus.");
