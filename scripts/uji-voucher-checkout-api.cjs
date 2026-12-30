/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi PostgreSQL sementara. */
module.exports = async ({ db, request, call, assert, checkoutBody, vouchers }) => {
  const { randomUUID } = require("node:crypto");
  const originalFlag = process.env.RETAIL_CHECKOUT_ENABLED;
  const originalPaymentEnv = Object.fromEntries(["RETAIL_PAYMENTS_ENABLED", "MIDTRANS_ENVIRONMENT",
    "MIDTRANS_SERVER_KEY", "MIDTRANS_MERCHANT_ID"].map(key => [key, process.env[key]]));
  const originalKey = process.env.BITESHIP_API_KEY;
  const originalIpLimit = process.env.RETAIL_QUOTE_IP_PER_MINUTE;
  const originalFetch = global.fetch;
  const { clearRateLimit } = require("./uji-akses.cjs").load("@/lib/rateLimit");
  const transactions = await db.transaction.count();
  const previewPath = "checkout-retail/pratinjau";
  const orderPath = "checkout-retail/pesanan";
  try {
    clearRateLimit("checkout-preview:unknown");
    clearRateLimit("checkout-order:unknown");
    process.env.RETAIL_CHECKOUT_ENABLED = "true";
    process.env.RETAIL_PAYMENTS_ENABLED = "true";
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    process.env.MIDTRANS_SERVER_KEY = "SB-Mid-test-secret-only";
    process.env.MIDTRANS_MERCHANT_ID = "merchant_uji";
    process.env.BITESHIP_API_KEY = "biteship_test.fake";
    process.env.RETAIL_QUOTE_IP_PER_MINUTE = "100";
    await db.retailPackingFeePolicy.update({ where: { id: 1 }, data: { active: true } });
    global.fetch = async () => ({ ok: true, json: async () => ({ success: true, pricing: [{
      courier_code: "sicepat", courier_name: "SiCepat", courier_service_code: "reg",
      courier_service_name: "REG", available_collection_method: ["pickup"], currency: "IDR", price: 15000,
    }] }) });
    const { rows, destination, accepted } = checkoutBody;
    const previewBody = { rows, destination, buyerEmail: checkoutBody.buyerEmail,
      buyerFirstName: checkoutBody.buyerFirstName, buyerLastName: checkoutBody.buyerLastName };
    const noCode = await request(previewPath, "POST", 0, previewBody);
    assert.equal(noCode.voucher, null);
    await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "TIDAK_ADA" }, 409);
    const goods = await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "uji_barang" });
    assert.deepEqual(goods.voucher, { code: "UJI_BARANG", kind: "GOODS", amount: 12000 });
    const shipping = await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "uji_ongkir" });
    assert.equal(shipping.voucher.kind, "SHIPPING");
    clearRateLimit("checkout-preview:unknown");
    const goodsDiscount = Math.min(12000, accepted.itemSubtotal);
    const goodsAccepted = { ...accepted, discountGoods: goodsDiscount, total: accepted.total - goodsDiscount };
    const goodsBody = { ...checkoutBody, voucherCode: "uji_barang", accepted: goodsAccepted };
    const wrong = await request(orderPath, "POST", 0, { ...goodsBody, idempotencyKey: randomUUID(),
      accepted, voucherCode: "uji_barang" }, 409);
    assert.equal(wrong.current.discountGoods, goodsDiscount);
    const competitors = await Promise.all([call(orderPath, "POST", 0, { ...goodsBody, idempotencyKey: randomUUID() }),
      call(orderPath, "POST", 0, { ...goodsBody, idempotencyKey: randomUUID() })]);
    assert.equal(competitors.filter(result => result.status === 201).length, 1);
    assert.equal(competitors.filter(result => result.status === 409).length, 1);
    const winner = await competitors.find(result => result.status === 201).json();
    const winnerOrder = await db.onlineOrder.findUniqueOrThrow({ where: { code: winner.code },
      include: { voucherClaim: true } });
    assert.equal(winnerOrder.voucherCode, "UJI_BARANG");
    assert.equal(winnerOrder.voucherKind, "GOODS");
    assert.equal(winnerOrder.voucherAmount, 12000);
    assert.equal(winnerOrder.discountGoods, goodsDiscount);
    assert.equal(winnerOrder.voucherClaim.status, "RESERVED");
    assert.equal(winnerOrder.voucherClaim.discount, goodsDiscount);
    assert.equal(await db.retailVoucherClaim.count({ where: { voucherId: vouchers.goods.id } }), 1);
    clearRateLimit("checkout-preview:unknown");
    await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "UJI_BARANG" }, 409);
    const shippingAccepted = { ...accepted, discountShipping: 50000,
      total: accepted.total - 50000 };
    const shippingBody = { ...checkoutBody, idempotencyKey: randomUUID(), voucherCode: "UJI_ONGKIR",
      accepted: shippingAccepted };
    const sameIntent = await Promise.all([call(orderPath, "POST", 0, shippingBody),
      call(orderPath, "POST", 0, shippingBody)]);
    assert(sameIntent.every(response => [200, 201].includes(response.status)));
    const sameOrders = await Promise.all(sameIntent.map(response => response.json()));
    assert.equal(sameOrders[0].code, sameOrders[1].code);
    const shippingOrder = sameOrders[0];
    const shippingStored = await db.onlineOrder.findUniqueOrThrow({ where: { code: shippingOrder.code } });
    assert.equal(shippingStored.discountShipping, 50000);
    assert.equal(shippingStored.packingFee, 2000);
    assert.equal((await request(orderPath, "POST", 0, shippingBody)).code, shippingOrder.code);
    assert.equal(await db.retailVoucherClaim.count({ where: { voucherId: vouchers.shipping.id } }), 1);
    clearRateLimit("checkout-order:unknown");
    const updated = await request("voucher-retail", "PATCH", 1, {
      id: vouchers.shipping.id, expectedVersion: 0, code: "ONGKIR_BARU", name: "Ongkir uji",
      kind: "SHIPPING", amount: 50000, quota: null, active: true, startsAt: null, endsAt: null }, 200);
    assert.equal(updated.version, 1);
    assert.equal((await request(orderPath, "POST", 0, shippingBody)).code, shippingOrder.code);
    await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "UJI_ONGKIR" }, 409);
    assert.equal(shippingStored.voucherCode, "UJI_ONGKIR");
    clearRateLimit("checkout-preview:unknown");
    await request("voucher-retail", "PATCH", 1, { id: vouchers.shipping.id, expectedVersion: 1,
      code: "ONGKIR_BARU", name: "Ongkir uji", kind: "SHIPPING", amount: 50000, quota: null,
      active: false, startsAt: null, endsAt: null }, 200);
    await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "ONGKIR_BARU" }, 409);
    await db.retailVoucher.create({ data: { code: "MASA_DEPAN", name: "Belum mulai", kind: "GOODS",
      amount: 5000, quota: null, active: true, startsAt: new Date("2090-01-01T00:00:00Z") } });
    await request(previewPath, "POST", 0, { ...previewBody, voucherCode: "MASA_DEPAN" }, 409);
    assert.equal(await db.transaction.count(), transactions);
    console.log("Voucher checkout: preview, diskon terbatas, kuota paralel, snapshot, retry, POS terpisah OK");
    return { shippingOrder, goodsOrder: winner };
  } finally {
    await db.retailPackingFeePolicy.update({ where: { id: 1 }, data: { active: false } });
    if (originalFlag === undefined) delete process.env.RETAIL_CHECKOUT_ENABLED;
    else process.env.RETAIL_CHECKOUT_ENABLED = originalFlag;
    for (const [key, value] of Object.entries(originalPaymentEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (originalKey === undefined) delete process.env.BITESHIP_API_KEY;
    else process.env.BITESHIP_API_KEY = originalKey;
    if (originalIpLimit === undefined) delete process.env.RETAIL_QUOTE_IP_PER_MINUTE;
    else process.env.RETAIL_QUOTE_IP_PER_MINUTE = originalIpLimit;
    global.fetch = originalFetch;
  }
};
