module.exports = async ({ db, request, assert, retailOrder }) => {
  const { code, guestToken, checkoutBody } = retailOrder;
  const lacak = "pesanan-online/lacak";
  const akses = "pesanan-online/akses";
  const kirim = "pesanan-online/pengiriman";
  const order = await db.onlineOrder.findUniqueOrThrow({ where: { code } });
  const countBefore = await db.transaction.count();
  const other = await db.onlineOrder.findFirstOrThrow({ where: { code: { not: code } } });
  const valid = await request(lacak, "POST", 0, { code, guestToken });
  assert.equal(valid.total, order.total);
  assert.equal(valid.items.length, 1);
  assert.equal(valid.shipments.length, 0);
  assert(!JSON.stringify(valid).includes(guestToken));
  await request(lacak, "POST", 0, { code }, 404);
  await request(lacak, "POST", 0, { code, guestToken: "a".repeat(64) }, 404);
  await request(lacak, "POST", 0, { code: other.code, guestToken }, 404);
  await db.onlineOrder.update({ where: { code }, data: { guestAccessExpiresAt: new Date(0) } });
  await request(lacak, "POST", 0, { code, guestToken }, 404);
  await db.onlineOrder.update({ where: { code }, data: { guestAccessExpiresAt: new Date(Date.now() + 86400000) } });
  await request(akses, "POST", 0, { code }, 401);
  await request(akses, "POST", 2, { code }, 403);
  const rotated = await request(akses, "POST", 1, { code });
  assert.equal(rotated.guestToken.length, 64);
  assert.notEqual(rotated.guestToken, guestToken);
  assert(!JSON.stringify(await db.activityLog.findFirstOrThrow({ where: { entity: "Akses Pesanan Online" } })).includes(rotated.guestToken));
  const mails = await db.retailEmailOutbox.findMany({ where: { onlineOrderId: order.id } });
  assert.equal(mails.length, 2);
  assert.equal(mails.find(mail => mail.kind === "ORDER_CREATED").proofHash, order.guestAccessHash);
  assert.equal(mails.find(mail => mail.kind === "ACCESS_ROTATED").proofHash,
    (await db.onlineOrder.findUniqueOrThrow({ where: { id: order.id } })).guestAccessHash);
  assert(!JSON.stringify(mails).includes(rotated.guestToken));
  const oldFlags = Object.fromEntries(["RETAIL_CHECKOUT_ENABLED", "RETAIL_PAYMENTS_ENABLED",
    "MIDTRANS_ENVIRONMENT", "MIDTRANS_SERVER_KEY", "MIDTRANS_MERCHANT_ID"]
    .map(key => [key, process.env[key]]));
  try {
    process.env.RETAIL_CHECKOUT_ENABLED = "true";
    process.env.RETAIL_PAYMENTS_ENABLED = "true";
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-test-secret-only";
    process.env.MIDTRANS_MERCHANT_ID = "merchant_uji";
    const retry = await request("checkout-retail/pesanan", "POST", 0, checkoutBody);
    assert.equal(retry.code, code);
    assert.equal(retry.guestToken, undefined);
  } finally {
    for (const [key, value] of Object.entries(oldFlags)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  await request(lacak, "POST", 0, { code, guestToken }, 404);
  assert.equal((await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken })).total, order.total);
  const shipment = { code, parcelIndex: 0, courierName: "SiCepat", trackingNumber: "SCP123456",
    trackingUrl: "https://sicepat.com/track/SCP123456", expectedVersion: null };
  await request(kirim, "PUT", 1, shipment, 409);
  await db.onlineOrder.update({ where: { code }, data: { status: "PAID" } });
  await request(kirim, "PUT", 1, { ...shipment, trackingUrl: "http://localhost/track" }, 400);
  await request(kirim, "PUT", 1, { ...shipment, parcelIndex: 20 }, 400);
  await request(kirim, "PUT", 1, shipment, 409);
  const biaya = "pesanan-online/rekonsiliasi";
  const cost = { code, parcelIndex: 0, actualFee: order.shippingBaseFee + 100,
    reference: "tagihan-kurir-uji", expectedVersion: null };
  const recorded = await request(biaya, "PUT", 1, cost);
  assert.equal(recorded.version, 0);
  assert.equal(await db.retailShippingCostEvent.count({ where: { costId: recorded.id } }), 1);
  for (let parcelIndex = 1; parcelIndex < order.parcels.length; parcelIndex++)
    await request(biaya, "PUT", 1, { code, parcelIndex, actualFee: 0,
      reference: `tagihan-kurir-uji-${parcelIndex}`, expectedVersion: null });
  await request(biaya, "PUT", 1, cost, 409);
  const corrected = await request(biaya, "PUT", 1, { ...cost,
    actualFee: order.shippingBaseFee + 150, expectedVersion: 0 });
  assert.equal(corrected.version, 1);
  assert.equal(await db.retailShippingCostEvent.count({ where: { costId: recorded.id } }), 2);
  await request(biaya, "PUT", 1, { ...cost, actualFee: 1, expectedVersion: 0 }, 409);
  await request(kirim, "PUT", 1, shipment, 409);
  const revision = (await db.onlineOrder.findUniqueOrThrow({ where: { code } })).shippingCostRevision;
  await request(biaya, "POST", 1, { code, expectedRevision: revision - 1, reason: "selisih disetujui" }, 409);
  await request(biaya, "POST", 1, { code, expectedRevision: revision, reason: "selisih disetujui" });
  const workPath = "produksi-retail";
  const lines = await db.onlineOrderItem.findMany({ where: { onlineOrderId: order.id }, orderBy: { id: "asc" } });
  const firstLine = lines[0];
  await request(workPath, "PUT", 2, { code, itemId: firstLine.id,
    preparedQty: firstLine.quantity, qcQty: 0, note: "", expectedVersion: null });
  await request(workPath, "POST", 2, { code, parcelIndex: 0, action: "PACK",
    expectedVersion: null, actualWeightGrams: 1000, lengthMm: 100,
    widthMm: 100, heightMm: 100, note: "" }, 409);
  await request(workPath, "PUT", 2, { code, itemId: firstLine.id,
    preparedQty: firstLine.quantity, qcQty: firstLine.quantity,
    note: "QC lengkap", expectedVersion: 0 });
  await request(workPath, "PUT", 2, { code, itemId: firstLine.id,
    preparedQty: firstLine.quantity, qcQty: 0, note: "", expectedVersion: 1 }, 400);
  await request(workPath, "PUT", 2, { code, itemId: firstLine.id,
    preparedQty: firstLine.quantity, qcQty: 0, note: "Perlu perbaikan", expectedVersion: 1 });
  await request(workPath, "PUT", 2, { code, itemId: firstLine.id,
    preparedQty: firstLine.quantity, qcQty: firstLine.quantity,
    note: "Perbaikan selesai", expectedVersion: 2 });
  for (const item of lines.slice(1)) await request(workPath, "PUT", 2, { code, itemId: item.id,
    preparedQty: item.quantity, qcQty: item.quantity, note: "QC lengkap", expectedVersion: null });
  for (let parcelIndex = 0; parcelIndex < order.parcels.length; parcelIndex++) {
    await request(workPath, "POST", 2, { code, parcelIndex, action: "PACK",
      expectedVersion: null, actualWeightGrams: 1000, lengthMm: 100,
      widthMm: 100, heightMm: 100, note: "" });
    if (parcelIndex < order.parcels.length - 1) await request(kirim, "PUT", 1, shipment, 409);
  }
  const created = await request(kirim, "PUT", 1, shipment, 201);
  assert.equal(created.version, 0);
  await request(biaya, "PUT", 1, { ...cost, actualFee: cost.actualFee + 1, expectedVersion: 0 }, 409);
  assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: order.id,
    kind: "SHIPMENT_RECORDED" } }), 1);
  assert.equal((await request(kirim + "?code=" + code, "GET", 1)).shipments.length, 1);
  await request(kirim, "PUT", 1, shipment, 409);
  const edited = await request(kirim, "PUT", 1, { ...shipment, trackingNumber: "SCP654321", expectedVersion: 0 });
  assert.equal(edited.version, 1);
  for (let parcelIndex = 1; parcelIndex < order.parcels.length; parcelIndex++)
    await request(kirim, "PUT", 1, { ...shipment, parcelIndex,
      trackingNumber: `SCP${parcelIndex}12345`, expectedVersion: null }, 201);
  const pickup = { code, parcelIndex: 0, note: "", expectedVersion: 0 };
  await request(workPath, "POST", 1, { ...pickup, action: "DELIVERED", note: "bukti" }, 409);
  await request(workPath, "POST", 2, { ...pickup, action: "BOOK",
    pickupPlannedAt: new Date().toISOString(), pickupReference: "pickup uji" }, 403);
  await request(workPath, "POST", 1, { ...pickup, action: "BOOK",
    pickupPlannedAt: new Date().toISOString(), pickupReference: "pickup uji" });
  await request(workPath, "POST", 1, { ...pickup, action: "PICKUP_FAILED",
    expectedVersion: 1, note: "Kurir tidak datang" });
  await request(workPath, "POST", 1, { ...pickup, action: "BOOK", expectedVersion: 2,
    pickupPlannedAt: new Date().toISOString(), pickupReference: "pickup ulang" });
  await request(workPath, "POST", 1, { ...pickup, action: "PICKED_UP", expectedVersion: 3 });
  await request(workPath, "POST", 1, { ...pickup, action: "DELIVERED", expectedVersion: 4,
    note: "Konfirmasi resi kurir" });
  await request(workPath, "POST", 1, { ...pickup, action: "DELIVERED", expectedVersion: 4,
    note: "Konfirmasi resi kurir" }, 409);
  assert.equal(await db.retailParcelWorkEvent.count({ where: { work: { onlineOrderId: order.id, parcelIndex: 0 } } }), 6);
  const guestDetail = await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken });
  assert.equal(guestDetail.shipments[0].trackingNumber, "SCP654321");
  assert.equal(guestDetail.fulfillment.parcels.find(item => item.parcelIndex === 0).status, "DELIVERED");
  const guestView = JSON.stringify(guestDetail);
  assert(!guestView.includes("tagihan-kurir-uji"));
  assert(!guestView.includes("actualFee"));
  assert(!guestView.includes("shippingCostApproval"));
  assert(!guestView.includes("Kurir tidak datang"));
  assert(!guestView.includes("pickup ulang"));
  await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken }, 429);
  assert.equal(await db.transaction.count(), countBefore);
  console.log("Pelacakan retail: bukti, kedaluwarsa, rotasi, resi manual dan hak Owner OK");
};
