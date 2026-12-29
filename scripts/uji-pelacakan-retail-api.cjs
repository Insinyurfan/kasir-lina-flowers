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
  const oldFlag = process.env.RETAIL_CHECKOUT_ENABLED;
  try {
    process.env.RETAIL_CHECKOUT_ENABLED = "true";
    const retry = await request("checkout-retail/pesanan", "POST", 0, checkoutBody);
    assert.equal(retry.code, code);
    assert.equal(retry.guestToken, undefined);
  } finally {
    if (oldFlag === undefined) delete process.env.RETAIL_CHECKOUT_ENABLED;
    else process.env.RETAIL_CHECKOUT_ENABLED = oldFlag;
  }
  await request(lacak, "POST", 0, { code, guestToken }, 404);
  assert.equal((await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken })).total, order.total);
  const shipment = { code, parcelIndex: 0, courierName: "SiCepat", trackingNumber: "SCP123456",
    trackingUrl: "https://sicepat.com/track/SCP123456", expectedVersion: null };
  await request(kirim, "PUT", 1, shipment, 409);
  await db.onlineOrder.update({ where: { code }, data: { status: "PAID" } });
  await request(kirim, "PUT", 1, { ...shipment, trackingUrl: "http://localhost/track" }, 400);
  await request(kirim, "PUT", 1, { ...shipment, parcelIndex: 20 }, 400);
  const created = await request(kirim, "PUT", 1, shipment, 201);
  assert.equal(created.version, 0);
  assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: order.id,
    kind: "SHIPMENT_RECORDED" } }), 1);
  assert.equal((await request(kirim + "?code=" + code, "GET", 1)).shipments.length, 1);
  await request(kirim, "PUT", 1, shipment, 409);
  const edited = await request(kirim, "PUT", 1, { ...shipment, trackingNumber: "SCP654321", expectedVersion: 0 });
  assert.equal(edited.version, 1);
  assert.equal((await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken })).shipments[0].trackingNumber, "SCP654321");
  await request(lacak, "POST", 0, { code, guestToken: rotated.guestToken }, 429);
  assert.equal(await db.transaction.count(), countBefore);
  console.log("Pelacakan retail: bukti, kedaluwarsa, rotasi, resi manual dan hak Owner OK");
};
