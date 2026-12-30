/* eslint-disable @typescript-eslint/no-require-imports -- Uji kontrak snapshot dan label. */
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const file = name => pathToFileURL(path.join(__dirname, "../lib", name)).href;

(async () => {
  const { readRetailParcels, summarizeRetailFulfillment } = await import(file("retailFulfillment.ts"));
  const { buatHtmlLabelPaketRetail } = await import(file("retailParcelLabel.ts"));
  const items = [{ id: 1, productId: 2, variantId: null, productName: "Bunga <img>",
    variantName: null, quantity: 3, fulfillment: "MTO", work: { preparedQty: 2, qcQty: 1, version: 0 } }];
  const parcels = [{ allocations: [{ productId: 2, variantId: null, quantity: 2 }] },
    { allocations: [{ productId: 2, variantId: null, quantity: 1 }] }];
  assert.equal(readRetailParcels(parcels, items)?.length, 2);
  assert.equal(readRetailParcels([parcels[0]], items), null);
  assert.equal(readRetailParcels([{ allocations: [{ productId: 2, variantId: null, quantity: 4 }] }], items), null);
  const partial = summarizeRetailFulfillment({ status: "PAID", paymentHold: false,
    items, parcelCount: 2, parcelWorks: [] });
  assert.deepEqual([partial.totalPieces, partial.preparedPieces, partial.qcPieces,
    partial.qcReady, partial.packedReady, partial.fulfillmentStatus], [3, 2, 1, false, false, "PRODUCTION"]);
  const readyItems = [{ ...items[0], work: { preparedQty: 3, qcQty: 3, version: 1 } }];
  assert.equal(summarizeRetailFulfillment({ status: "PAID", paymentHold: false,
    items: readyItems, parcelCount: 2, parcelWorks: [{ parcelIndex: 0, status: "PACKED", version: 0 }] }).packedReady, false);
  assert.equal(summarizeRetailFulfillment({ status: "PAID", paymentHold: false,
    items: readyItems, parcelCount: 2, parcelWorks: [
      { parcelIndex: 0, status: "PACKED", version: 0 }, { parcelIndex: 1, status: "PACKED", version: 0 }] }).packedReady, true);
  assert.equal(summarizeRetailFulfillment({ status: "WAITING_PAYMENT", paymentHold: false,
    items: readyItems, parcelCount: 2, parcelWorks: [] }).fulfillmentStatus, "NOT_STARTED");
  const html = buatHtmlLabelPaketRetail({ code: "LF-ABCDEF123456", parcelIndex: 0, parcelCount: 2,
    destination: { recipientName: "Pembeli <script>", phone: "0812345678", address: "Jalan & Baru",
      district: "Kecamatan", city: "Kota", province: "Provinsi", postalCode: "12345" },
    allocations: parcels[0].allocations, items });
  assert(html.includes("Bunga &lt;img&gt;"));
  assert(html.includes("Pembeli &lt;script&gt;"));
  assert(html.includes("Jalan &amp; Baru"));
  assert(!html.includes("guestToken"));
  assert(!html.includes("<script>"));
  console.log("Snapshot, jumlah fisik, QC, paket dan label aman OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
