import assert from "node:assert/strict";
import { readVoucherCode, readVoucherInput, voucherEligible, voucherDiscount } from "../lib/retailVoucher.ts";
import { calculateCheckoutComponents } from "../lib/retailCheckout.ts";

const input = { expectedVersion: null, code: "hemat_10k", name: "Diskon nominal",
  kind: "GOODS", amount: 10000, quota: 1, active: true, startsAt: null, endsAt: null };
const voucher = { id: 1, version: 0, ...readVoucherInput(input) };
assert.equal(voucher.code, "HEMAT_10K");
assert.equal(readVoucherCode(null), null);
assert.throws(() => readVoucherCode("x"));
assert.throws(() => readVoucherInput({ ...input, kind: "PERCENT" }));
assert.throws(() => readVoucherInput({ ...input, amount: 0 }));
assert.throws(() => readVoucherInput({ ...input, quota: 0 }));
assert.throws(() => readVoucherInput({ ...input, startsAt: "2026-02-30T00:00:00Z" }));
assert(voucherEligible(voucher, 0));
assert(!voucherEligible(voucher, 1));
assert(voucherEligible({ ...voucher, quota: null }, 100000));
assert(!voucherEligible({ ...voucher, active: false }, 0));
assert(!voucherEligible({ ...voucher, endsAt: new Date(0) }, 0));
assert.deepEqual(voucherDiscount(voucher, 3000, 10000), { discountGoods: 3000, discountShipping: 0 });
assert.deepEqual(voucherDiscount({ ...voucher, kind: "SHIPPING", amount: 15000 }, 3000, 10000),
  { discountGoods: 0, discountShipping: 10000 });
assert.equal(calculateCheckoutComponents(3000, 2000, 10000, 3000, 0).total, 12000);
assert.equal(calculateCheckoutComponents(3000, 2000, 10000, 0, 10000).total, 5000);
assert.throws(() => calculateCheckoutComponents(3000, 2000, 10000, 3001, 0));
console.log("Voucher retail: kode, nominal, periode, kuota dan potongan terbatas OK");
