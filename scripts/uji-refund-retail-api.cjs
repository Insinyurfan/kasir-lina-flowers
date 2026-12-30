/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi PostgreSQL sementara. */
module.exports = async ({ db, request, call, assert, paymentOrder }) => {
  const { createHash, randomBytes, randomUUID } = require("node:crypto");
  const path = "refund-retail";
  const source = await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } });
  const code = "LF-" + randomBytes(6).toString("hex").toUpperCase();
  const guestToken = "a".repeat(64);
  const order = await db.onlineOrder.create({ data: { ...source, id: randomUUID(), code,
    idempotencyHash: randomBytes(32).toString("hex"),
    guestAccessHash: createHash("sha256").update(guestToken).digest("hex"),
    guestAccessExpiresAt: new Date(Date.now() + 86400000),
    status: "PAID", paymentHold: false } });
  await db.retailPaymentAttempt.create({ data: { id: randomUUID(), onlineOrderId: order.id,
    providerOrderId: code + "-P1", environment: "sandbox", amount: order.total, status: "PAID" } });
  const transactions = await db.transaction.count();
  await request(path, "GET", 0, undefined, 401);
  await request(path, "GET", 3, undefined, 403);
  await request(path, "POST", 0, { id: randomUUID(), code, reason: "Permintaan pelanggan" }, 401);
  const firstId = randomUUID();
  const secondId = randomUUID();
  const first = { id: firstId, code, reason: "Permintaan pelanggan via WhatsApp" };
  assert.equal((await request(path, "POST", 2, first, 201)).status, "REQUESTED");
  assert.equal((await request(path, "POST", 2, first, 201)).id, firstId);
  await request(path, "POST", 2, { ...first, reason: "Alasan berbeda" }, 409);
  await request(path, "POST", 1, { id: secondId, code, reason: "Permintaan kedua" }, 201);
  assert((await request(path, "GET", 2)).some(item => item.id === firstId));
  const goods = order.itemSubtotal - order.discountGoods;
  const portion = Math.floor(goods / 2) + 1;
  const decision = id => ({ id, expectedVersion: 0, decision: "APPROVE",
    decisionReason: "Disetujui setelah pemeriksaan", amountGoods: portion,
    amountPacking: 0, amountShipping: 0, shipmentReviewed: false });
  await request(path, "PATCH", 2, decision(firstId), 403);
  const concurrent = await Promise.all([call(path, "PATCH", 1, decision(firstId)),
    call(path, "PATCH", 1, decision(secondId))]);
  assert.deepEqual(concurrent.map(response => response.status).sort(), [200, 409]);
  const approved = await db.retailRefundRequest.findMany({ where: { paymentAttempt: { onlineOrderId: order.id },
    status: "APPROVED" } });
  assert.equal(approved.length, 1);
  assert.equal(approved[0].amountGoods, portion);
  assert.match(approved[0].refundKey, /^RF-[0-9a-f]{32}$/);
  const loser = approved[0].id === firstId ? secondId : firstId;
  await request(path, "PATCH", 1, decision(loser), 409);
  assert.equal((await request(path, "PATCH", 1, { ...decision(loser), decision: "REJECT",
    amountGoods: 0 }, 200)).status, "REJECTED");
  assert.equal(await db.retailRefundEvent.count({ where: { refundId: approved[0].id } }), 2);
  assert.equal(await db.transaction.count(), transactions);
  const keys = ["RETAIL_REFUNDS_ENABLED", "MIDTRANS_ENVIRONMENT", "MIDTRANS_SERVER_KEY",
    "MIDTRANS_MERCHANT_ID"].map(name => [name, process.env[name]]);
  const fetchBefore = global.fetch;
  try {
    delete process.env.RETAIL_REFUNDS_ENABLED;
    await request(path + "/eksekusi", "POST", 1, { id: approved[0].id, expectedVersion: 1 }, 503);
    process.env.RETAIL_REFUNDS_ENABLED = "true";
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-test-key";
    process.env.MIDTRANS_MERCHANT_ID = "G123456789";
    const transactionId = "tx-" + code;
    await db.retailPaymentAttempt.update({ where: { onlineOrderId: order.id },
      data: { providerTransactionId: transactionId, paymentType: "qris" } });
    const official = (refunds = [], transaction_status = "settlement") => ({
      order_id: code + "-P1", merchant_id: "G123456789", gross_amount: order.total + ".00",
      currency: "IDR", status_code: "200", transaction_status, fraud_status: "accept",
      transaction_id: transactionId, payment_type: "qris", refunds });
    let provider = official();
    let postCount = 0;
    let sendingKey = approved[0].refundKey;
    global.fetch = async (_url, init) => {
      if (init?.method === "POST") {
        postCount++;
        assert.equal(JSON.parse(init.body).refund_key, sendingKey);
        return { ok: true, json: async () => ({ status_code: "200",
          refund_key: sendingKey, transaction_status: "partial_refund" }) };
      }
      return { ok: true, status: 200, json: async () => provider };
    };
    await request(path + "/eksekusi", "POST", 2, { id: approved[0].id, expectedVersion: 1 }, 403);
    const sent = await Promise.all([call(path + "/eksekusi", "POST", 1, { id: approved[0].id, expectedVersion: 1 }),
      call(path + "/eksekusi", "POST", 1, { id: approved[0].id, expectedVersion: 1 })]);
    assert.deepEqual(sent.map(response => response.status).sort(), [200, 409]);
    assert.equal(postCount, 1);
    const refundEntry = { refund_key: approved[0].refundKey, refund_amount: portion + ".00" };
    provider = official([refundEntry], "partial_refund");
    assert.equal((await request(path + "/rekonsiliasi", "POST", 2, { id: approved[0].id })).status, "ACCEPTED");
    assert.equal((await db.retailRefundRequest.findUniqueOrThrow({ where: { id: approved[0].id } })).bankConfirmedAt, null);
    provider = official([{ ...refundEntry, bank_confirmed_at: "2026-12-29 12:00:00" }], "partial_refund");
    assert.equal((await request(path + "/rekonsiliasi", "POST", 1, { id: approved[0].id })).status, "CONFIRMED");
    assert.equal((await request(path + "/rekonsiliasi", "POST", 1, { id: approved[0].id })).status, "CONFIRMED");
    assert.equal(await db.retailRefundEvent.count({ where: { refundId: approved[0].id, action: "CONFIRMED" } }), 1);
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: order.id,
      kind: "REFUND_CONFIRMED" } }), 1);
    const callback = { order_id: code + "-P1", status_code: "200", gross_amount: order.total + ".00",
      transaction_id: transactionId, transaction_status: "partial_refund" };
    callback.signature_key = createHash("sha512").update(callback.order_id + callback.status_code +
      callback.gross_amount + process.env.MIDTRANS_SERVER_KEY).digest("hex");
    await request("pembayaran-retail/webhook", "POST", 0, callback);
    await request("pembayaran-retail/webhook", "POST", 0, callback);
    assert.equal(await db.retailRefundEvent.count({ where: { refundId: approved[0].id, action: "CONFIRMED" } }), 1);
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: order.id,
      kind: "REFUND_CONFIRMED" } }), 1);
    assert.equal(await db.retailPaymentAnomaly.count({ where: { attempt: { onlineOrderId: order.id } } }), 0);
    require("./uji-akses.cjs").load("@/lib/rateLimit").clearRateLimit("retail-tracking:unknown");
    await request("pesanan-online/lacak", "POST", 0, { code, guestToken: "b".repeat(64) }, 404);
    const guest = await request("pesanan-online/lacak", "POST", 0, { code, guestToken });
    assert.equal(guest.refunds.find(item => item.status === "CONFIRMED").amount, portion);
    await request("pesanan-online/pengiriman", "PUT", 1, { code, parcelIndex: 0,
      courierName: "SiCepat", trackingNumber: "TEST123", trackingUrl: "https://sicepat.com/",
      expectedVersion: null }, 409);
    const thirdId = randomUUID();
    await request(path, "POST", 1, { id: thirdId, code, reason: "Refund ongkir susulan" }, 201);
    await request(path, "PATCH", 1, { ...decision(thirdId), amountGoods: 1000 });
    sendingKey = (await db.retailRefundRequest.findUniqueOrThrow({ where: { id: thirdId } })).refundKey;
    assert.equal((await request(path + "/eksekusi", "POST", 1,
      { id: thirdId, expectedVersion: 1 })).status, "ACCEPTED");
    assert.equal(postCount, 2);
    const op = path + "/operasional";
    await request(op, "POST", 0, { id: approved[0].id, expectedVersion: 4,
      action: "RELEASE", reason: "Tinjau order" }, 401);
    await request(op, "POST", 2, { id: approved[0].id, expectedVersion: 4,
      action: "RELEASE", reason: "Tinjau order" }, 403);
    const currentFirst = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: approved[0].id } });
    await request(op, "POST", 1, { id: approved[0].id, expectedVersion: currentFirst.version,
      action: "RELEASE", reason: "Belum dapat dilanjutkan" }, 409);
    const secondRefund = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: thirdId } });
    provider = official([{ ...refundEntry, bank_confirmed_at: "2026-12-29 12:00:00" },
      { refund_key: sendingKey, refund_amount: secondRefund.amount + ".00",
        bank_confirmed_at: "2026-12-29 12:05:00" }], "partial_refund");
    await request(path + "/rekonsiliasi", "POST", 1, { id: thirdId });
    const latestFirst = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: approved[0].id } });
    await request(op, "POST", 1, { id: approved[0].id, expectedVersion: latestFirst.version,
      action: "CLOSE", reason: "Belum refund penuh" }, 409);
    assert.equal((await request(op, "POST", 1, { id: approved[0].id,
      expectedVersion: latestFirst.version, action: "RELEASE", reason: "Refund parsial selesai" })).action, "RELEASE");
    const latestThird = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: thirdId } });
    assert.equal((await request(op, "POST", 1, { id: thirdId,
      expectedVersion: latestThird.version, action: "RELEASE", reason: "Refund susulan selesai" })).action, "RELEASE");
    assert.equal((await request(path, "GET", 1)).filter(item => item.orderCode === code &&
      item.fulfillmentReleasedAt).length, 2);
    const fullId = randomUUID();
    await request(path, "POST", 1, { id: fullId, code, reason: "Sisa refund penuh" }, 201);
    const fullGoods = goods - portion - secondRefund.amount;
    await request(path, "PATCH", 1, { ...decision(fullId), amountGoods: fullGoods,
      amountPacking: order.packingFee, amountShipping: order.shippingFee - order.discountShipping });
    const fullRefund = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: fullId } });
    sendingKey = fullRefund.refundKey;
    await request(path + "/eksekusi", "POST", 1, { id: fullId, expectedVersion: 1 });
    provider = official([...provider.refunds, { refund_key: sendingKey,
      refund_amount: fullRefund.amount + ".00", bank_confirmed_at: "2026-12-29 12:10:00" }], "refund");
    await request(path + "/rekonsiliasi", "POST", 1, { id: fullId });
    const finalRefund = await db.retailRefundRequest.findUniqueOrThrow({ where: { id: fullId } });
    await request(op, "POST", 1, { id: fullId, expectedVersion: finalRefund.version,
      action: "RELEASE", reason: "Salah keputusan" }, 409);
    assert.equal((await request(op, "POST", 1, { id: fullId, expectedVersion: finalRefund.version,
      action: "CLOSE", reason: "Refund penuh selesai" })).action, "CLOSE");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { id: order.id } })).status, "CANCELLED");
    assert.equal(await db.onlineOrderStatusHistory.count({ where: { onlineOrderId: order.id,
      toStatus: "CANCELLED" } }), 1);
    assert.equal((await request("pembayaran-retail/rekonsiliasi", "POST", 2,
      { providerOrderId: code + "-P1" })).status, "REFUND_RECONCILED");
    provider = official([...provider.refunds, { refund_key: "RF-unknown", refund_amount: "100.00" }], "refund");
    assert.equal((await request("pembayaran-retail/rekonsiliasi", "POST", 2,
      { providerOrderId: code + "-P1" })).status, "REVIEW");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { id: order.id } })).paymentHold, true);
    assert.equal(await db.retailPaymentAnomaly.count({ where: { attempt: { onlineOrderId: order.id },
      reason: "UNMATCHED_REFUND" } }), 1);
    await request("pesanan-online/pengiriman", "PUT", 1, { code, parcelIndex: 0,
      courierName: "SiCepat", trackingNumber: "TEST123", trackingUrl: "https://sicepat.com/",
      expectedVersion: null }, 409);
    const shippedCode = "LF-" + randomBytes(6).toString("hex").toUpperCase();
    const shipped = await db.onlineOrder.create({ data: { ...source, id: randomUUID(), code: shippedCode,
      idempotencyHash: randomBytes(32).toString("hex"), guestAccessHash: randomBytes(32).toString("hex"),
      status: "PAID", paymentHold: false } });
    await db.retailPaymentAttempt.create({ data: { id: randomUUID(), onlineOrderId: shipped.id,
      providerOrderId: shippedCode + "-P1", environment: "sandbox", amount: shipped.total,
      status: "PAID", paymentType: "qris", providerTransactionId: "tx-" + shippedCode } });
    const sourceItems = await db.onlineOrderItem.findMany({ where: { onlineOrderId: source.id } });
    for (const sourceItem of sourceItems) {
      const createdItem = await db.onlineOrderItem.create({ data: { ...sourceItem,
        id: undefined, onlineOrderId: shipped.id } });
      await db.retailItemWork.create({ data: { onlineOrderItemId: createdItem.id,
        preparedQty: createdItem.quantity, qcQty: createdItem.quantity,
        updatedById: 1, updatedByName: "Owner" } });
    }
    for (let parcelIndex = 0; parcelIndex < shipped.parcels.length; parcelIndex++)
      await db.retailParcelWork.create({ data: { onlineOrderId: shipped.id, parcelIndex,
        actualWeightGrams: 1000, lengthMm: 100, widthMm: 100, heightMm: 100,
        updatedById: 1, updatedByName: "Owner" } });
    for (let parcelIndex = 0; parcelIndex < shipped.parcels.length; parcelIndex++)
      await db.retailShippingCost.create({ data: { onlineOrderId: shipped.id, parcelIndex,
        actualFee: parcelIndex === 0 ? (shipped.shippingBaseFee ?? shipped.shippingFee) : 0, reference: "tagihan refund uji",
        updatedById: 1, updatedByName: "Owner" } });
    for (let parcelIndex = 0; parcelIndex < shipped.parcels.length; parcelIndex++)
      await db.onlineOrderShipment.create({ data: { onlineOrderId: shipped.id, parcelIndex,
        courierName: "SiCepat", trackingNumber: `ALREADY${parcelIndex}123`, trackingUrl: "https://sicepat.com/" } });
    await request("produksi-retail", "POST", 1, { code: shippedCode, parcelIndex: 0,
      action: "BOOK", expectedVersion: 0, note: "", pickupPlannedAt: new Date().toISOString(),
      pickupReference: "pickup retur uji" });
    await request("produksi-retail", "POST", 1, { code: shippedCode, parcelIndex: 0,
      action: "PICKED_UP", expectedVersion: 1, note: "" });
    await request("produksi-retail", "POST", 1, { code: shippedCode, parcelIndex: 0,
      action: "RETURNED", expectedVersion: 2, note: "Dikembalikan kurir" });
    const shippedRefundId = randomUUID();
    await request(path, "POST", 2, { id: shippedRefundId, code: shippedCode,
      reason: "Paket sudah dikirim, perlu tinjauan" }, 201);
    await request(path, "PATCH", 1, { ...decision(shippedRefundId), amountGoods: 1000,
      shipmentReviewed: false }, 409);
    assert.equal((await request(path, "PATCH", 1, { ...decision(shippedRefundId),
      amountGoods: 1000, shipmentReviewed: true })).status, "APPROVED");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { id: shipped.id } })).status, "PAID");
    assert.equal(await db.transaction.count(), transactions);
  } finally {
    for (const [name, value] of keys) { if (value === undefined) delete process.env[name]; else process.env[name] = value; }
    global.fetch = fetchBefore;
  }
  console.log("Refund retail: izin, idempotensi permintaan, audit dan dua persetujuan berebut saldo OK");
};
