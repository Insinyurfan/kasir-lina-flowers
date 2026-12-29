/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi PostgreSQL sementara. */
module.exports = async ({ db, request, call, assert, paymentOrder, voucherOrder, goodsOrder }) => {
  const { createHash, randomBytes, randomUUID } = require("node:crypto");
  const webhook = "pembayaran-retail/webhook";
  const reconcile = "pembayaran-retail/rekonsiliasi";
  const key = "SB-Mid-server-test-key";
  const saved = Object.fromEntries(["RETAIL_PAYMENTS_ENABLED", "MIDTRANS_ENVIRONMENT", "MIDTRANS_SERVER_KEY",
    "MIDTRANS_MERCHANT_ID"].map(name => [name, process.env[name]]));
  const originalFetch = global.fetch;
  const transactions = await db.transaction.count();
  const statusFor = (code, amount, state, statusCode = "200") => ({ order_id: code + "-P1",
    merchant_id: "G123456789", gross_amount: amount + ".00", currency: "IDR",
    transaction_status: state, status_code: statusCode, fraud_status: "accept",
    transaction_id: "tx-" + code, payment_type: "qris" });
  const signed = status => ({ ...status, signature_key: createHash("sha512").update(status.order_id +
    status.status_code + status.gross_amount + key).digest("hex") });
  let providerStatus;
  try {
    delete process.env.RETAIL_PAYMENTS_ENABLED;
    process.env.MIDTRANS_ENVIRONMENT = "sandbox";
    process.env.MIDTRANS_SERVER_KEY = key;
    process.env.MIDTRANS_MERCHANT_ID = "G123456789";
    const paidOrder = await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } });
    const paidItems = await db.onlineOrderItem.findMany({ where: { onlineOrderId: paidOrder.id }, orderBy: { id: "asc" } });
    const customerCount = await db.customer.count();
    const stockBefore = await db.product.findMany({ where: { id: { in: paidItems.map(item => item.productId) } },
      select: { id: true, stok: true }, orderBy: { id: "asc" } });
    const voucherStored = await db.onlineOrder.findUniqueOrThrow({ where: { code: voucherOrder.code } });
    const goodsStored = await db.onlineOrder.findUniqueOrThrow({ where: { code: goodsOrder.code } });
    await request(reconcile, "GET", 0, undefined, 401);
    await request(reconcile, "GET", 3, undefined, 403);
    assert.equal((await request(reconcile, "GET", 1)).length, 2);
    await request(reconcile, "POST", 0, { providerOrderId: paymentOrder.code + "-P1" }, 401);
    const paid = statusFor(paymentOrder.code, paidOrder.total, "settlement");
    await request(webhook, "POST", 0, { ...signed(paid), signature_key: "0".repeat(128) }, 401);
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } })).status, "WAITING_PAYMENT");
    global.fetch = async () => ({ status: 404 });
    assert.equal((await request(reconcile, "POST", 1, { providerOrderId: paid.order_id })).status, "UNCONFIRMED");
    assert.equal((await db.retailPaymentAttempt.findUniqueOrThrow({ where: { providerOrderId: paid.order_id } })).status, "READY");
    global.fetch = async () => ({ status: 200, ok: true, json: async () => providerStatus });
    providerStatus = paid;
    await request(webhook, "POST", 0, signed(paid));
    await request(webhook, "POST", 0, signed(paid));
    const firstSale = await db.transaction.findUniqueOrThrow({ where: { sourceOrderId: paidOrder.id },
      include: { items: true, payments: true } });
    assert.equal(firstSale.channel,"RETAIL");
    assert.equal(firstSale.retailCode,paymentOrder.code);
    assert.equal(firstSale.total_harga,paidOrder.total);
    assert.equal(firstSale.customerId,null);
    assert.equal(firstSale.payments.length,1);
    assert.equal(firstSale.payments[0].nominal,paidOrder.total);
    assert.equal(firstSale.items.reduce((sum,item)=>sum+item.subtotal,0),paidOrder.itemSubtotal);
    assert.deepEqual(firstSale.items.map(item=>[item.productName,item.variantName,item.jumlah,item.basePrice]),
      paidItems.map(item=>[item.productName,item.variantName,item.quantity,item.unitPrice]));
    assert.deepEqual(firstSale.items.map(item=>[item.mto.fulfillment,item.mto.status,item.mto.min,item.mto.max]),
      paidItems.map(item=>[item.fulfillment,item.mtoStatus,item.mtoMin,item.mtoMax]));
    assert.equal(firstSale.retailBreakdown.goodsGross,paidOrder.itemSubtotal);
    assert.equal(firstSale.retailBreakdown.total,paidOrder.total);
    const saleRows=require("./uji-akses.cjs").load("@/lib/retailSaleDisplay").retailSaleRows(firstSale.retailBreakdown);
    assert(saleRows.some(row=>row.label==="Barang"));
    assert(saleRows.some(row=>row.label==="Ongkir"));
    assert.deepEqual(require("./uji-akses.cjs").load("@/lib/retailSaleDisplay").retailSaleRows({total:1}),[]);
    assert.equal(await db.customer.count(),customerCount);
    assert.deepEqual(await db.product.findMany({ where: { id: { in: paidItems.map(item => item.productId) } },
      select: { id: true, stok: true }, orderBy: { id: "asc" } }),stockBefore);
    await assert.rejects(db.transaction.update({where:{id:firstSale.id},data:{total_harga:1}}));
    await assert.rejects(db.payment.delete({where:{id:firstSale.payments[0].id}}));
    await assert.rejects(db.transactionItem.update({where:{id:firstSale.items[0].id},data:{subtotal:1}}));
    await assert.rejects(db.payment.create({data:{transactionId:firstSale.id,nominal:1,metode:"Tunai"}}));
    await request("transaksi","PATCH",1,{id:firstSale.id,status_pengiriman:"Dikirim"},409);
    await request("transaksi","DELETE",1,{id:firstSale.id},409);
    await request("transaksi/bulk-delete","POST",1,{ids:[firstSale.id]},409);
    await request("pembayaran","POST",1,{transactionId:firstSale.id,nominal:1,metode:"Tunai"},409);
    await request("pembayaran/[id]","DELETE",1,undefined,409,{id:String(firstSale.payments[0].id)});
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } })).status, "PAID");
    assert.equal(await db.onlineOrderStatusHistory.count({ where: { onlineOrderId: paidOrder.id, toStatus: "PAID" } }), 1);
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: paidOrder.id,
      kind: "PAYMENT_PAID" } }), 1);
    assert.equal(await db.retailPaymentEvent.count({ where: { attempt: { providerOrderId: paid.order_id } } }), 1);
    providerStatus = statusFor(paymentOrder.code, paidOrder.total, "pending", "201");
    await request(webhook, "POST", 0, signed(providerStatus));
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } })).status, "PAID");
    providerStatus = statusFor(paymentOrder.code, paidOrder.total, "deny", "202");
    await request(webhook, "POST", 0, signed(providerStatus));
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: paymentOrder.code } })).paymentHold, true);
    const shipment = { code: paymentOrder.code, parcelIndex: 0, courierName: "SiCepat",
      trackingNumber: "SCP123", trackingUrl: "https://sicepat.com/track/SCP123", expectedVersion: null };
    await request("pesanan-online/pengiriman", "PUT", 1, shipment, 409);
    assert.equal(await db.retailPaymentAnomaly.count({ where: { reason: "PAYMENT_REVERSAL" } }), 1);
    providerStatus = statusFor(voucherOrder.code, voucherStored.total, "capture");
    delete providerStatus.fraud_status;
    assert.equal((await request(reconcile, "POST", 2, { providerOrderId: providerStatus.order_id })).status, "PAID");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: voucherOrder.code } })).status, "PAID");
    assert.equal((await db.retailVoucherClaim.findUniqueOrThrow({ where: { onlineOrderId: voucherStored.id } })).status, "REDEEMED");
    await db.retailPaymentAttempt.create({ data: { id: randomUUID(), onlineOrderId: goodsStored.id,
      providerOrderId: goodsOrder.code + "-P1", environment: "sandbox", amount: goodsStored.total, status: "READY" } });
    providerStatus = statusFor(goodsOrder.code, goodsStored.total, "expire", "202");
    assert.equal((await request(reconcile, "POST", 1, { providerOrderId: providerStatus.order_id })).status, "EXPIRED");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: goodsOrder.code } })).status, "EXPIRED");
    assert.equal(await db.retailEmailOutbox.count({ where: { onlineOrderId: goodsStored.id,
      kind: "PAYMENT_EXPIRED" } }), 1);
    assert.equal((await db.retailVoucherClaim.findUniqueOrThrow({ where: { onlineOrderId: goodsStored.id } })).status, "RELEASED");
    providerStatus = statusFor(goodsOrder.code, goodsStored.total, "settlement");
    await request(webhook, "POST", 0, signed(providerStatus));
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { code: goodsOrder.code } })).status, "EXPIRED");
    assert.equal((await db.retailVoucherClaim.findUniqueOrThrow({ where: { onlineOrderId: goodsStored.id } })).status, "RELEASED");
    assert.equal(await db.retailPaymentAnomaly.count({ where: { reason: "LATE_OR_CONFLICTING_PAYMENT" } }), 1);
    const copyCode = "LF-" + randomBytes(6).toString("hex").toUpperCase();
    const copy = await db.onlineOrder.create({ data: { ...paidOrder, id: randomUUID(), code: copyCode,
      idempotencyHash: randomBytes(32).toString("hex"), guestAccessHash: randomBytes(32).toString("hex"),
      status: "WAITING_PAYMENT", paymentHold: false } });
    await db.retailPaymentAttempt.create({ data: { id: randomUUID(), onlineOrderId: copy.id,
      providerOrderId: copyCode + "-P1", environment: "sandbox", amount: copy.total, status: "READY" } });
    providerStatus = statusFor(copyCode, copy.total + 100, "settlement");
    assert.equal((await request(reconcile, "POST", 1, { providerOrderId: providerStatus.order_id })).status, "REVIEW");
    assert.equal((await db.onlineOrder.findUniqueOrThrow({ where: { id: copy.id } })).status, "WAITING_PAYMENT");
    assert.equal(await db.retailPaymentAnomaly.count({ where: { reason: "AMOUNT_MISMATCH" } }), 1);
    const raceCode = "LF-" + randomBytes(6).toString("hex").toUpperCase();
    const raceOrder = await db.onlineOrder.create({ data: { ...paidOrder, id: randomUUID(), code: raceCode,
      idempotencyHash: randomBytes(32).toString("hex"), guestAccessHash: randomBytes(32).toString("hex"),
      status: "WAITING_PAYMENT", paymentHold: false } });
    const sourceItems = await db.onlineOrderItem.findMany({ where: { onlineOrderId: paidOrder.id } });
    await db.onlineOrderItem.createMany({ data: sourceItems.map(item => ({ onlineOrderId: raceOrder.id,
      productId: item.productId, variantId: item.variantId, productName: item.productName,
      variantName: item.variantName, quantity: item.quantity, unitPrice: item.unitPrice,
      subtotal: item.subtotal, fulfillment: item.fulfillment, mtoStatus: item.mtoStatus, mtoMin: item.mtoMin,
      mtoMax: item.mtoMax, measurements: item.measurements })) });
    await db.retailPaymentAttempt.create({ data: { id: randomUUID(), onlineOrderId: raceOrder.id,
      providerOrderId: raceCode + "-P1", environment: "sandbox", amount: raceOrder.total, status: "READY" } });
    providerStatus = statusFor(raceCode, raceOrder.total, "settlement");
    const race = await Promise.all([call(webhook, "POST", 0, signed(providerStatus)),
      call(webhook, "POST", 0, signed(providerStatus))]);
    assert(race.every(response => [200, 503].includes(response.status)));
    assert(race.some(response => response.status === 200));
    await request(webhook, "POST", 0, signed(providerStatus));
    assert.equal(await db.onlineOrderStatusHistory.count({ where: { onlineOrderId: raceOrder.id, toStatus: "PAID" } }), 1);
    assert.equal(await db.transaction.count(), transactions+3);
    console.log("Status Midtrans: autentikasi, 404, duplikat, voucher, expire, reversal dan nominal salah OK");
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
    global.fetch = originalFetch;
  }
};
