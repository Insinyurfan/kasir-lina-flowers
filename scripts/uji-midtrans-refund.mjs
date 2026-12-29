import assert from "node:assert/strict";
import { refundGateOpen, refundMethodSupported, requestMidtransRefund } from "../lib/midtransRefund.ts";

const config = { environment: "sandbox", serverKey: "SB-Mid-server-test", merchantId: "G123456789" };
const key = "RF-" + "a".repeat(32);
assert.equal(refundMethodSupported("qris", 5000, 10000), true);
assert.equal(refundMethodSupported("bank_transfer", 10000, 10000), false);
assert.equal(refundMethodSupported("ovo", 5000, 10000), false);
assert.equal(refundMethodSupported("ovo", 10000, 10000), true);
const previous = process.env.RETAIL_REFUNDS_ENABLED;
delete process.env.RETAIL_REFUNDS_ENABLED;
assert.equal(refundGateOpen(config), false);
process.env.RETAIL_REFUNDS_ENABLED = "true";
assert.equal(refundGateOpen(config), true);
if (previous === undefined) delete process.env.RETAIL_REFUNDS_ENABLED;
else process.env.RETAIL_REFUNDS_ENABLED = previous;
const fetchBefore = global.fetch;
try {
  global.fetch = async (url, init) => {
    assert.equal(new URL(url).hostname, "api.sandbox.midtrans.com");
    assert.equal(init.method, "POST");
    const input = JSON.parse(init.body);
    assert.deepEqual([input.refund_key, input.amount], [key, 5000]);
    return { ok: true, json: async () => ({ status_code: "200", refund_key: key,
      transaction_status: "partial_refund" }) };
  };
  assert.equal((await requestMidtransRefund(config, "tx-123", key, 5000, "Refund uji")).accepted, true);
  global.fetch = async () => { throw Error("timeout"); };
  await assert.rejects(requestMidtransRefund(config, "tx-123", key, 5000, "Refund uji"));
  global.fetch = async () => ({ ok: true, json: async () => ({ status_code: "200",
    refund_key: "key-lain", transaction_status: "refund" }) });
  await assert.rejects(requestMidtransRefund(config, "tx-123", key, 5000, "Refund uji"));
} finally { global.fetch = fetchBefore; }
console.log("Midtrans refund: metode, gate, kunci unik, respons dan timeout OK");
