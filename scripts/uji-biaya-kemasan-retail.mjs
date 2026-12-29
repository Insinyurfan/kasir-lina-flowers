import assert from "node:assert/strict";
import { readRetailPackingFeeInput, calculateRetailPackingFee } from "../lib/retailPackingFee.ts";

const tiers = [{ upToPieces: 12, fee: 2000 }, { upToPieces: 24, fee: 3000 },
  { upToPieces: null, fee: 10000 }];
const input = { expectedVersion: null, active: true, basis: "ORDER", maxOrderFee: 10000, tiers };
assert.deepEqual(readRetailPackingFeeInput(input), input);
const policy = { id: 1, version: 4, active: true, basis: "ORDER", maxOrderFee: 10000, tiers };
assert.deepEqual(calculateRetailPackingFee(policy, [5, 8]),
  { status: "READY", amount: 3000, policyVersion: 4, basis: "ORDER" });
assert.equal(calculateRetailPackingFee({ ...policy, basis: "PARCEL", maxOrderFee: 4000 }, [12, 13]).amount, 4000);
assert.equal(calculateRetailPackingFee({ ...policy, active: false }, [1]).status, "NOT_READY");
assert.equal(calculateRetailPackingFee(null, [1]).status, "NOT_READY");
assert.equal(calculateRetailPackingFee(policy, [0]).status, "NOT_READY");
assert.equal(calculateRetailPackingFee(policy, [10001]).status, "NOT_READY");
assert.equal(calculateRetailPackingFee(policy, Array(13).fill(1)).status, "NOT_READY");
for (const bad of [
  { ...input, expectedVersion: -1 }, { ...input, maxOrderFee: 10001 },
  { ...input, tiers: [] }, { ...input, tiers: [{ upToPieces: 12, fee: 2000 }] },
  { ...input, tiers: [{ upToPieces: 24, fee: 2000 }, { upToPieces: 12, fee: 3000 }, { upToPieces: null, fee: 4000 }] },
  { ...input, tiers: [{ upToPieces: null, fee: 2000 }, { upToPieces: null, fee: 3000 }] },
  { ...input, tiers: [{ upToPieces: null, fee: 0 }] }, { ...input, arbitrary: 1 },
]) assert.throws(() => readRetailPackingFeeInput(bad));
console.log("Kebijakan dan kalkulator biaya packing retail OK");
