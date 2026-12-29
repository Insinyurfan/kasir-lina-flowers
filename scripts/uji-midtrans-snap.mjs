import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createSnapTransaction, getMidtransStatus, readMidtransAmount, readMidtransStatus,
  readSnapUrl, validMidtransSignature } from "../lib/midtransSnap.ts";

const config = { environment: "sandbox", serverKey: "SB-Mid-server-test", merchantId: "G123456789" };
const status = { order_id: "LF-ABCDEF123456-P1", merchant_id: config.merchantId,
  gross_amount: "15000.00", currency: "IDR", status_code: "200", transaction_status: "settlement",
  fraud_status: "accept", transaction_id: "test-123", payment_type: "qris" };
assert.equal(readMidtransAmount("15000.00"), 15000);
assert.throws(() => readMidtransAmount("15000.50"));
assert.throws(() => readMidtransAmount("2147483648.00"));
assert.equal(readMidtransStatus(status).phase, "PAID");
const statusWithoutFraud = { ...status };
delete statusWithoutFraud.fraud_status;
assert.equal(readMidtransStatus(statusWithoutFraud).phase, "PAID");
assert.equal(readMidtransStatus({ ...status, transaction_status: "capture" }).phase, "PAID");
assert.equal(readMidtransStatus({ ...status, transaction_status: "pending", status_code: "201" }).phase, "PENDING");
assert.equal(readMidtransStatus({ ...status, transaction_status: "expire", status_code: "202" }).phase, "EXPIRED");
assert.equal(readMidtransStatus({ ...status, transaction_status: "deny", status_code: "202" }).phase, "FAILED");
assert.equal(readMidtransStatus({ ...status, fraud_status: "challenge" }).phase, "REVIEW");
assert.throws(() => readMidtransStatus({ ...status, currency: "USD" }));
assert.throws(() => readSnapUrl("https://evil.example/snap/v2/abc", "sandbox"));
assert.throws(() => readSnapUrl("http://app.sandbox.midtrans.com/snap/v2/abc", "sandbox"));
const url = "https://app.sandbox.midtrans.com/snap/v2/vtweb/test";
assert.equal(readSnapUrl(url, "sandbox"), url);
const notification = { ...status, signature_key: createHash("sha512").update(status.order_id +
  status.status_code + status.gross_amount + config.serverKey).digest("hex") };
assert.equal(validMidtransSignature(notification, config.serverKey), true);
assert.equal(validMidtransSignature({ ...notification, gross_amount: "1.00" }, config.serverKey), false);

const before = global.fetch;
try {
  global.fetch = async (target, init) => {
    assert.equal(new URL(target).hostname, "app.sandbox.midtrans.com");
    assert.equal(init.method, "POST");
    assert.equal(JSON.parse(init.body).transaction_details.gross_amount, 15000);
    assert.equal(init.headers.Authorization, `Basic ${Buffer.from(config.serverKey + ":").toString("base64")}`);
    return { status: 201, json: async () => ({ redirect_url: url }) };
  };
  assert.equal((await createSnapTransaction(config, status.order_id, 15000)).redirectUrl, url);
  global.fetch = async () => ({ status: 404 });
  assert.equal(await getMidtransStatus(config, status.order_id), null);
  global.fetch = async target => { assert.equal(new URL(target).hostname, "api.sandbox.midtrans.com");
    return { status: 200, ok: true, json: async () => status }; };
  assert.equal((await getMidtransStatus(config, status.order_id)).phase, "PAID");
  global.fetch = async () => ({ status: 201, json: async () => ({ redirect_url: "https://evil.example/snap/a" }) });
  await assert.rejects(createSnapTransaction(config, status.order_id, 15000));
  global.fetch = async () => { throw Error("timeout"); };
  await assert.rejects(getMidtransStatus(config, status.order_id));
} finally { global.fetch = before; }
console.log("Midtrans Snap: host, auth, nominal, status, 404, tanda tangan dan respons rusak OK");
