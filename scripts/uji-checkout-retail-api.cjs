/* eslint-disable @typescript-eslint/no-require-imports -- Suite pada PostgreSQL sementara. */
module.exports = async ({ db, request, call, assert }) => {
  const { randomUUID } = require("node:crypto");
  const catalog = await request("katalog-retail", "GET", 0);
  const product = catalog[0];
  const option = product.options[0];
  assert(product && option);
  const rows = [{ productId: product.id, variantId: option.id, quantity: 2 }];
  const destination = { recipientName: "Pembeli Uji", phone: "081234567890", address: "Jalan Uji nomor 1",
    province: "DKI Jakarta", city: "Jakarta", district: "Gambir", postalCode: "10110",
    latitude: "-6.17", longitude: "106.83" };
  const path = "checkout-retail/pratinjau";
  const orderPath = "checkout-retail/pesanan";
  const originalFlag = process.env.RETAIL_CHECKOUT_ENABLED;
  const originalKey = process.env.BITESHIP_API_KEY;
  const originalIpLimit = process.env.RETAIL_QUOTE_IP_PER_MINUTE;
  const originalFetch = global.fetch;
  const countBefore = await db.transaction.count();
  try {
    delete process.env.RETAIL_CHECKOUT_ENABLED;
    assert.equal((await request("checkout-retail/status", "GET", 0)).enabled, false);
    await request(path, "POST", 0, { rows, destination }, 503);
    await request(orderPath, "POST", 0, {}, 503);
    assert.equal(await db.onlineOrder.count(), 0);
    process.env.RETAIL_CHECKOUT_ENABLED = "true";
    assert.equal((await request("checkout-retail/status", "GET", 0)).enabled, true);
    process.env.RETAIL_QUOTE_IP_PER_MINUTE = "100";
    await request(path, "POST", 0, { rows, destination, price: 1 }, 400);
    await request(path, "POST", 0, { rows, destination }, 200);
    await db.retailPackingRule.updateMany({ where: { productId: product.id }, data: { active: true } });
    await db.retailPackingFeePolicy.update({ where: { id: 1 }, data: { active: true } });
    const noProvider = await request(path, "POST", 0, { rows, destination });
    assert.equal(noProvider.status, "NOT_READY");
    process.env.BITESHIP_API_KEY = "biteship_test.fake";
    let providerCalls = 0;
    global.fetch = async () => ({ ok: false });
    assert.equal((await request(path, "POST", 0, { rows, destination })).status, "NOT_READY");
    global.fetch = async (_url, init) => {
      providerCalls++;
      const body = JSON.parse(init.body);
      assert.equal(body.couriers, "sicepat");
      return { ok: true, json: async () => ({ success: true, pricing: [{
        courier_code: "sicepat", courier_name: "SiCepat", courier_service_code: "reg",
        courier_service_name: "REG", available_collection_method: ["pickup"], currency: "IDR", price: 15000,
      }] }) };
    };
    const preview = await request(path, "POST", 0, { rows, destination });
    assert.equal(preview.status, "READY");
    assert.equal(preview.parcelCount, 2);
    assert.equal(preview.packingFee, 2000);
    assert.equal(preview.regular.options[0].price, 30000);
    assert(!JSON.stringify(preview).includes("081234567890"));
    const accepted = { itemSubtotal: preview.itemSubtotal, discountGoods: 0, packingFee: preview.packingFee,
      shippingFee: 30000, discountShipping: 0, total: preview.itemSubtotal + preview.packingFee + 30000 };
    const body = { rows, destination, buyerEmail: "buyer@example.com",
      selection: { mode: "REGULAR", courierCode: "sicepat", serviceCode: "reg" }, accepted,
      idempotencyKey: randomUUID() };
    await request(orderPath, "POST", 0, { ...body, accepted: { ...accepted, total: 1 } }, 400);
    await request(orderPath, "POST", 0, { ...body, accepted: { ...accepted, shippingFee: 1, total: accepted.total - 29999 } }, 409);
    assert.equal(await db.onlineOrder.count(), 0);
    const created = await request(orderPath, "POST", 0, body, 201);
    assert.match(created.code, /^LF-[0-9A-F]{12}$/);
    assert.equal(created.status, "WAITING_PAYMENT");
    assert.equal(created.guestToken.length, 64);
    assert(!JSON.stringify(created).includes("081234567890"));
    const retried = await request(orderPath, "POST", 0, body);
    assert.deepEqual(retried, created);
    await request(orderPath, "POST", 0, { ...body, buyerEmail: "other@example.com" }, 409);
    assert.equal(await db.onlineOrder.count(), 1);
    const stored = await db.onlineOrder.findUniqueOrThrow({ where: { code: created.code }, include: { items: true, history: true } });
    assert.equal(stored.items.length, 1);
    assert.equal(stored.items[0].quantity, 2);
    assert.equal(stored.total, accepted.total);
    assert.equal(stored.history[0].toStatus, "WAITING_PAYMENT");
    assert.notEqual(stored.idempotencyHash, body.idempotencyKey);
    assert.notEqual(stored.guestAccessHash, created.guestToken);
    const firstMail = await db.retailEmailOutbox.findFirstOrThrow({ where: {
      onlineOrderId: stored.id, kind: "ORDER_CREATED" } });
    assert.equal(firstMail.status, "PENDING");
    assert.equal(firstMail.proofHash, stored.guestAccessHash);
    assert(!firstMail.ciphertext.includes(created.guestToken));
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: stored.id } }), 1);
    assert.equal(await db.transaction.count(), countBefore);
    const duplicateBody = { ...body, idempotencyKey: randomUUID() };
    const parallel = await Promise.all([call(orderPath, "POST", 0, duplicateBody),
      call(orderPath, "POST", 0, duplicateBody)]);
    assert(parallel.every(response => [200, 201].includes(response.status)));
    const parallelOrders = await Promise.all(parallel.map(response => response.json()));
    assert.equal(parallelOrders[0].code, parallelOrders[1].code);
    assert.equal(await db.onlineOrder.count(), 2);
    assert.equal(await db.retailEmailOutbox.count({ where: { kind: "ORDER_CREATED" } }), 2);
    const variantPrice = await db.productPrice.findFirstOrThrow({ where: { productId: product.id,
      channel: "RETAIL", variantId: option.id } });
    const price = variantPrice.mode === "INHERIT" ? await db.productPrice.findFirstOrThrow({ where: {
      productId: product.id, channel: "RETAIL", variantId: null } }) : variantPrice;
    await db.productPrice.update({ where: { id: price.id }, data: { amount: price.amount + 100 } });
    const changed = await request(orderPath, "POST", 0, { ...body, idempotencyKey: randomUUID() }, 409);
    assert(changed.current.itemSubtotal > accepted.itemSubtotal);
    await db.productPrice.update({ where: { id: price.id }, data: { amount: price.amount } });
    assert.equal(await db.onlineOrder.count(), 2);
    const oldName = (await db.product.findUniqueOrThrow({ where: { id: product.id } })).nama_produk;
    await db.product.update({ where: { id: product.id }, data: { nama_produk: "Nama berubah" } });
    assert.equal((await db.onlineOrderItem.findFirstOrThrow({ where: { onlineOrderId: stored.id } })).productName, oldName);
    await db.product.update({ where: { id: product.id }, data: { nama_produk: oldName } });
    await db.product.update({ where: { id: product.id }, data: { isArchived: true } });
    assert.equal((await db.onlineOrderItem.findFirstOrThrow({ where: { onlineOrderId: stored.id } })).productName, oldName);
    assert.equal((await request(orderPath, "POST", 0, body)).code, created.code);
    await db.product.update({ where: { id: product.id }, data: { isArchived: false } });
    process.env.RETAIL_QUOTE_IP_PER_MINUTE = "1";
    await request(path, "POST", 0, { rows, destination }, 429);
    assert(providerCalls >= 4);
    console.log("Checkout retail: gate, pratinjau, tarif server, idempotensi, snapshot dan POS terpisah OK");
    return { code: created.code, guestToken: created.guestToken, checkoutBody: body,
      paymentOrder: parallelOrders[0] };
  } finally {
    await db.retailPackingFeePolicy.update({ where: { id: 1 }, data: { active: false } });
    if (originalFlag === undefined) delete process.env.RETAIL_CHECKOUT_ENABLED;
    else process.env.RETAIL_CHECKOUT_ENABLED = originalFlag;
    if (originalKey === undefined) delete process.env.BITESHIP_API_KEY;
    else process.env.BITESHIP_API_KEY = originalKey;
    if (originalIpLimit === undefined) delete process.env.RETAIL_QUOTE_IP_PER_MINUTE;
    else process.env.RETAIL_QUOTE_IP_PER_MINUTE = originalIpLimit;
    global.fetch = originalFetch;
  }
};
