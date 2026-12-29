/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi PostgreSQL sementara. */
module.exports = async ({ db, request, call, assert, paymentOrder, voucherOrder }) => {
  const path = "pembayaran-retail/mulai";
  const saved = Object.fromEntries(["RETAIL_PAYMENTS_ENABLED", "MIDTRANS_ENVIRONMENT", "MIDTRANS_SERVER_KEY",
    "MIDTRANS_MERCHANT_ID", "MIDTRANS_PRODUCTION_ENABLED"].map(key => [key, process.env[key]]));
  const originalFetch = global.fetch;
  const { clearRateLimit } = require("./uji-akses.cjs").load("@/lib/rateLimit");
  const transactions = await db.transaction.count();
  const proof = { code: paymentOrder.code, guestToken: paymentOrder.guestToken };
  try {
    delete process.env.RETAIL_PAYMENTS_ENABLED;
    await request(path, "POST", 0, proof, 503);
    assert.equal(await db.retailPaymentAttempt.count(), 0);
    process.env.RETAIL_PAYMENTS_ENABLED = "true";
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    delete process.env.MIDTRANS_SERVER_KEY;
    await request(path, "POST", 0, proof, 503);
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-test-key";
    process.env.MIDTRANS_MERCHANT_ID = "G123456789";
    process.env.MIDTRANS_ENVIRONMENT = "production";
    delete process.env.MIDTRANS_PRODUCTION_ENABLED;
    await request(path, "POST", 0, proof, 503);
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    await request(path, "POST", 0, { ...proof, guestToken: "a".repeat(64) }, 404);
    await request(path, "POST", 0, { ...proof, code: voucherOrder.code }, 404);
    let providerCalls = 0;
    const redirectUrl = "https://app.sandbox.midtrans.com/snap/v2/vtweb/uji";
    global.fetch = async (target, init) => {
      providerCalls++;
      assert.equal(new URL(target).hostname, "app.sandbox.midtrans.com");
      const input = JSON.parse(init.body);
      assert.equal(input.transaction_details.order_id, paymentOrder.code + "-P1");
      return { status: 201, json: async () => ({ redirect_url: redirectUrl }) };
    };
    const parallel = await Promise.all([call(path, "POST", 0, proof), call(path, "POST", 0, proof)]);
    assert(parallel.every(response => [200, 201].includes(response.status)));
    assert.equal(providerCalls, 1);
    const results = await Promise.all(parallel.map(response => response.json()));
    assert(results.some(result => result.redirectUrl === redirectUrl));
    assert.equal(await db.retailPaymentAttempt.count(), 1);
    assert.equal((await request(path, "POST", 0, proof)).redirectUrl, redirectUrl);
    assert.equal(providerCalls, 1);
    const stored = await db.retailPaymentAttempt.findUniqueOrThrow({ where: { providerOrderId: paymentOrder.code + "-P1" } });
    assert.equal(stored.status, "READY");
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: stored.onlineOrderId,
      kind: "PAYMENT_READY" } }), 1);
    assert.equal(stored.currency, "IDR");
    assert(stored.snapExpiresAt > new Date());
    await db.retailPaymentAttempt.update({ where: { id: stored.id }, data: { snapExpiresAt: new Date(0) } });
    assert.deepEqual(await request(path, "POST", 0, proof), { status: "REVIEW", redirectUrl: null });
    clearRateLimit("retail-payment-start:unknown");
    global.fetch = async () => { providerCalls++; throw Error("koneksi putus"); };
    const voucherProof = { code: voucherOrder.code, guestToken: voucherOrder.guestToken };
    await request(path, "POST", 0, voucherProof, 502);
    assert.equal((await db.retailPaymentAttempt.findUniqueOrThrow({ where: { providerOrderId: voucherOrder.code + "-P1" } })).status, "UNKNOWN");
    assert.deepEqual(await request(path, "POST", 0, voucherProof), { status: "REVIEW", redirectUrl: null });
    assert.equal(providerCalls, 2);
    assert.equal(await db.transaction.count(), transactions);
    console.log("Pembayaran retail: gate, bukti tamu, satu tagihan, retry dan jaringan ambigu OK");
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    global.fetch = originalFetch;
  }
};
