/* eslint-disable @typescript-eslint/no-require-imports -- Uji kalkulasi murni Node. */
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

(async () => {
  const { summarizeShippingCosts } = await import(pathToFileURL(path.join(__dirname,
    "../lib/retailShippingReconciliation.ts")).href);
  const base = { shippingFee: 10000, discountShipping: 2000, parcelCount: 2,
    revision: 2, costs: [{ parcelIndex: 0, actualFee: 6000, version: 0 }], approval: null };
  const incomplete = summarizeShippingCosts(base);
  assert.equal(incomplete.ready, false);
  assert.equal(incomplete.actualTotal, null);
  const discounted = summarizeShippingCosts({ ...base,
    costs: [...base.costs, { parcelIndex: 1, actualFee: 4000, version: 0 }] });
  assert.equal(discounted.ready, true);
  assert.deepEqual([discounted.quotedGross, discounted.promoShipping, discounted.customerNet,
    discounted.actualTotal, discounted.differenceFromQuote, discounted.businessContribution],
    [10000, 2000, 8000, 10000, 0, -2000]);
  const high = { ...base, costs: [...base.costs, { parcelIndex: 1, actualFee: 5000, version: 0 }] };
  assert.equal(summarizeShippingCosts(high).ready, false);
  assert.equal(summarizeShippingCosts(high).excess, 1000);
  assert.equal(summarizeShippingCosts({ ...high, approval: { orderRevision: 2, actualTotal: 11000 } }).ready, true);
  assert.equal(summarizeShippingCosts({ ...high, revision: 3,
    approval: { orderRevision: 2, actualTotal: 11000 } }).ready, false);
  const surcharge = summarizeShippingCosts({ ...high, shippingFee: 20000,
    shippingBaseFee: 10000, shippingSurcharge: 10000, surchargePolicyVersion: 1,
    discountShipping: 0 });
  assert.equal(surcharge.customerNet, 20000);
  assert.equal(surcharge.excess, 1000);
  assert.equal(surcharge.ready, false);
  assert.equal(surcharge.businessContribution, 9000);
  console.log("Kalkulasi ongkir, promo, selisih dan versi persetujuan OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
