import assert from "node:assert/strict";
import { readRefundDetails, getMidtransRefundDetails } from "../lib/midtransRefundStatus.ts";

const config = { environment: "sandbox", serverKey: "SB-Mid-server-test", merchantId: "G123456789" };
const status = { order_id: "LF-ABCDEF123456-P1", merchant_id: config.merchantId,
  gross_amount: "15000.00", currency: "IDR", status_code: "200", transaction_status: "partial_refund",
  transaction_id: "tx-123", payment_type: "qris", refunds: [{ refund_key: "RF-" + "a".repeat(32),
    refund_amount: "5000.00", bank_confirmed_at: "2026-12-29 10:00:00" }] };
const parsed = readRefundDetails(status);
assert.equal(parsed.payment.amount, 15000);
assert.equal(parsed.refunds[0].amount, 5000);
assert.equal(parsed.refunds[0].bankConfirmedAt.toISOString(), "2026-12-29T03:00:00.000Z");
assert.equal(readRefundDetails({ ...status, refunds: [{ ...status.refunds[0], bank_confirmed_at: undefined }] })
  .refunds[0].bankConfirmedAt, null);
assert.throws(() => readRefundDetails({ ...status, refunds: [{ ...status.refunds[0], refund_amount: "5000.50" }] }));
const old = global.fetch;
try {
  global.fetch = async target => { assert.equal(new URL(target).hostname, "api.sandbox.midtrans.com");
    return { ok: true, status: 200, json: async () => status }; };
  assert.equal((await getMidtransRefundDetails(config, "tx-123")).refunds.length, 1);
  global.fetch = async () => ({ status: 404 });
  assert.equal(await getMidtransRefundDetails(config, "tx-123"), null);
} finally { global.fetch = old; }
console.log("Status refund Midtrans: nominal, key, konfirmasi bank dan 404 OK");
