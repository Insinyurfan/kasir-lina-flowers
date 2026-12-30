/* eslint-disable @typescript-eslint/no-require-imports -- Uji Node atas agregasi laporan. */
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

(async () => {
  const { buildLaporanKanal } = await import(pathToFileURL(path.join(__dirname, "../lib/laporanKanal.ts")).href);
  const at = value => new Date(value);
  const order = { code: "LF-ABCDEF123456", itemSubtotal: 100000, discountGoods: 10000,
    packingFee: 5000, shippingFee: 20000, discountShipping: 5000, total: 110000,
    status: "PAID", paymentHold: true, parcels: [{}, {}], items: [
      { quantity: 2, work: { preparedQty: 2, qcQty: 1 } }],
    parcelWorks: [{ status: "PACKED" }], shippingCosts: [{ actualFee: 12000 }],
    paymentAttempt: { anomalies: [{ id: 1 }], refunds: [{ status: "APPROVED" }] } };
  const retail = { id: 1, tanggal: at("2026-12-29T17:30:00Z"), channel: "RETAIL",
    total_harga: 110000, status: "Paid", retailCode: order.code, sourceOrderId: "uuid",
    retailBreakdown: { goodsGross: 100000, discountGoods: 10000, packingFee: 5000,
      shippingFee: 20000, discountShipping: 5000, total: 110000 },
    items: [{ productId: 3, productName: "Bunga", jumlah: 2, satuanHarga: "pcs", subtotal: 100000 }],
    sourceOrder: order };
  const manual = { ...retail, id: 2, channel: "MANUAL", retailCode: null,
    sourceOrderId: null, retailBreakdown: null, sourceOrder: null,
    total_harga: 60000, items: [{ productId: 4, productName: "Pita", jumlah: 1,
      satuanHarga: "lusin", subtotal: 60000 }] };
  const receipts = [ { transactionId: 1, nominal: 55000, tanggal: at("2027-01-01T17:00:00Z"),
    transaction: { channel: "RETAIL" } },
  { transactionId: 1, nominal: 55000, tanggal: at("2027-01-01T17:00:00Z"),
    transaction: { channel: "RETAIL" } } ];
  const refunds = [{ amount: 20000, bankConfirmedAt: at("2027-01-02T17:00:00Z") }];
  const result = buildLaporanKanal({ sales: [retail, retail, manual], receipts: [], refunds: [],
    channel: "ALL", mulai: at("2026-12-29T17:00:00Z"), selesai: at("2026-12-30T16:59:59Z") });
  assert.equal(result.totals.sales, 170000);
  assert.equal(result.totals.saleCount, 2);
  assert.equal(result.days[0].date, "2026-12-30");
  assert.equal(result.totals.retail.total, 110000);
  assert.equal(result.totals.retail.actualCourierCost, 12000);
  assert.equal(result.totals.retailCourierDifference, 3000);
  assert.equal(result.totals.production.needed, 2);
  assert.equal(result.totals.production.qc, 1);
  assert(result.exceptions.some(row => row.kind === "COST_INCOMPLETE"));
  assert(result.exceptions.some(row => row.kind === "PAYMENT_ANOMALY"));
  assert(result.exceptions.some(row => row.kind === "REFUND_PENDING"));
  const nextMonth = buildLaporanKanal({ sales: [], receipts, refunds, channel: "RETAIL",
    mulai: at("2027-01-01T17:00:00Z"), selesai: at("2027-01-31T16:59:59Z") });
  assert.equal(nextMonth.totals.sales, 0);
  assert.equal(nextMonth.totals.receipts, 110000);
  assert.equal(nextMonth.totals.refunds, 20000);
  assert.equal(nextMonth.totals.cashAfterRefund, 90000);
  const mismatch = buildLaporanKanal({ sales: [{ ...retail, retailBreakdown: { total: 42 } }],
    receipts: [], refunds: [], channel: "ALL", mulai: retail.tanggal, selesai: retail.tanggal });
  assert(mismatch.exceptions.some(row => row.kind === "SALE_SOURCE_MISMATCH"));
  assert.equal(mismatch.totals.sales, 110000);
  assert.equal(mismatch.totals.retail.total, 0);
  const unknown = buildLaporanKanal({ sales: [{ ...manual, channel: "WHATEVER" }],
    receipts: [], refunds: [], channel: "ALL", mulai: manual.tanggal, selesai: manual.tanggal });
  assert.equal(unknown.channels.find(row => row.channel === "LEGACY").sales, 0);
  assert(unknown.exceptions.some(row => row.kind === "UNKNOWN_CHANNEL"));
  console.log("Laporan kanal WIB, sumber tunggal, cicilan, refund, QC, biaya dan anomali OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
