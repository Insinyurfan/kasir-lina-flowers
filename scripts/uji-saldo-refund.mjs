import assert from "node:assert/strict";
import { checkRefundAllocation, refundBalance } from "../lib/retailRefundBalance.ts";

const order = { itemSubtotal: 100000, discountGoods: 10000, packingFee: 4000,
  shippingFee: 20000, discountShipping: 0, total: 114000 };
const full = refundBalance(order, []);
assert.deepEqual(full, { amountGoods: 90000, amountPacking: 4000, amountShipping: 20000, total: 114000 });
assert.equal(checkRefundAllocation(full, { amountGoods: 0, amountPacking: 0, amountShipping: 20000 }), 20000);
assert.throws(() => checkRefundAllocation(full, { amountGoods: 0, amountPacking: 0, amountShipping: 20001 }));
assert.throws(() => checkRefundAllocation(full, { amountGoods: 0, amountPacking: 0, amountShipping: 0 }));
const after = refundBalance(order, [{ status: "APPROVED", amountGoods: 0, amountPacking: 0, amountShipping: 20000 },
  { status: "REQUESTED", amountGoods: 90000, amountPacking: 0, amountShipping: 0 }]);
assert.equal(after.total, 94000);
assert.equal(after.amountShipping, 0);
assert.throws(() => checkRefundAllocation(after, { amountGoods: 0, amountPacking: 0, amountShipping: 1 }));
assert.throws(() => refundBalance({ ...order, total: 115000 }, []));
assert.throws(() => refundBalance(order, [{ status: "UNKNOWN", amountGoods: 90001,
  amountPacking: 0, amountShipping: 0 }]));
console.log("Saldo refund: komponen neto, reservasi, voucher, batas dan snapshot OK");
