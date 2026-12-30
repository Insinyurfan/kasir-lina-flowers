import assert from "node:assert/strict";
import { quoteWithBuyerShippingFee, surchargeAmount } from "../lib/retailShippingSurcharge.ts";

const base = { status: "EVALUATED", packageVersion: "profile-1-v1", parcelCount: 1,
  checkedAt: "2026-12-30T00:00:00.000Z", requiresRecheckBeforeBilling: true,
  regular: { status: "READY", mode: "REGULAR", options: [{ courierCode: "sicepat", courierName: "SiCepat",
    serviceCode: "reg", serviceName: "REG", duration: null, price: 10000, currency: "IDR" }] },
  instant: { status: "UNAVAILABLE", mode: "INSTANT" } };
const policy = { active: true, version: 1, percentage: 100 };
const charged = quoteWithBuyerShippingFee(base, policy);
assert.equal(charged.status, "EVALUATED");
assert.equal(charged.regular.options[0].price, 20000);
assert.equal(base.regular.options[0].price, 10000);
assert.equal(surchargeAmount(10000, 100), 10000);
assert.equal(surchargeAmount(2147483647, 100), null);
assert.equal(quoteWithBuyerShippingFee(base, { ...policy, active: false }).status, "NOT_READY");
assert.equal(quoteWithBuyerShippingFee({ status: "NOT_READY", reasons: ["provider gagal"] }, policy).status, "NOT_READY");
console.log("Tambahan ongkir 100%: 10.000 menjadi 20.000 tanpa menggandakan tarif dasar.");
