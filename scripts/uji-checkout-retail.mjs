import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readCheckoutRequest, readCheckoutSelection, chooseCheckoutRate,
  calculateCheckoutComponents, sameCheckoutComponents } from "../lib/retailCheckout.ts";

const choice = { productId: 7, variantId: null, quantity: 1 };
const destination = { recipientName: "Pembeli Uji", phone: "081234567890", address: "Jalan Uji nomor 1",
  province: "Jawa Barat", city: "Bandung", district: "Coblong", postalCode: "40132",
  latitude: "-6.89", longitude: "107.61" };
const selection = { mode: "REGULAR", courierCode: "sicepat", serviceCode: "reg" };
const accepted = calculateCheckoutComponents(3000, 2000, 15000);
assert.deepEqual(accepted, { itemSubtotal: 3000, discountGoods: 0, packingFee: 2000,
  shippingFee: 15000, discountShipping: 0, total: 20000 });
assert.deepEqual(calculateCheckoutComponents(3000, 2000, 15000, 3000, 15000).total, 2000);
assert.throws(() => calculateCheckoutComponents(2147483647, 10000, 1));
assert.throws(() => calculateCheckoutComponents(3000, 0, 1));
assert.throws(() => calculateCheckoutComponents(3000, 2000, 1, 4000));
assert.equal(sameCheckoutComponents(accepted, { ...accepted, shippingFee: 14000 }), false);
const request = { rows: [choice], destination, buyerEmail: "UJI@EXAMPLE.COM",
  buyerFirstName: "Pembeli", buyerLastName: "Uji", billing: { mode: "SAME" }, selection, accepted,
  idempotencyKey: randomUUID() };
assert.equal(readCheckoutRequest(request).buyerEmail, "uji@example.com");
assert.equal(readCheckoutRequest(request).billing.mode, "SAME");
const different = { ...request, billing: { mode: "DIFFERENT", firstName: "Pemilik", lastName: "Tagihan",
  address: { ...destination, recipientName: "Pemilik Tagihan", address: "Jalan Tagihan nomor 2" } } };
assert.equal(readCheckoutRequest(different).billing.address.address, "Jalan Tagihan nomor 2");
for (const invalid of [
  { ...request, rows: [{ ...choice, price: 1 }] },
  { ...request, rows: [choice, choice] },
  { ...request, accepted: { ...accepted, total: 1 } },
  { ...request, accepted: { ...accepted, shippingFee: 0 } },
  { ...request, selection: { ...selection, arbitrary: 1 } },
  { ...request, idempotencyKey: "not-a-uuid" },
  { ...request, buyerEmail: "no-email" },
  { ...request, buyerFirstName: "" },
  { ...request, billing: { mode: "DIFFERENT", firstName: "Pemilik", lastName: "Tagihan",
    address: { ...destination, recipientName: "Pemilik Tagihan", province: "Salah" } } },
]) assert.throws(() => readCheckoutRequest(invalid));
assert.deepEqual(readCheckoutSelection(selection), selection);
const quote = { status: "EVALUATED", packageVersion: "v1", parcelCount: 1, checkedAt: new Date().toISOString(),
  regular: { status: "READY", mode: "REGULAR", options: [{ ...selection, courierName: "SiCepat",
    serviceName: "REG", price: 15000, currency: "IDR", duration: null }] },
  instant: { status: "NO_SERVICE", mode: "INSTANT" }, requiresRecheckBeforeBilling: true };
assert.equal(chooseCheckoutRate(quote, selection).price, 15000);
assert.throws(() => chooseCheckoutRate(quote, { ...selection, serviceCode: "best" }));
assert.throws(() => chooseCheckoutRate(quote, { ...selection, mode: "INSTANT" }));
console.log("Checkout retail: input, layanan, total, persetujuan dan overflow OK");
