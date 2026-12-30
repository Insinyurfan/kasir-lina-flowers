/* eslint-disable @typescript-eslint/no-require-imports -- Uji integrasi PostgreSQL lokal. */
const assert = require("node:assert/strict");
const { PrismaClient } = require("../lib/generated/prisma");
const harness = require("./uji-akses.cjs");

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw Error("Uji ini hanya boleh memakai salinan database lokal.");
  }
  const db = new PrismaClient({ datasourceUrl: url });
  harness.setDatabase(db);
  try {
    const response = await harness.call("katalog-retail", "GET", 0);
    if (response.status !== 200) throw Error(`Katalog HTTP ${response.status}: ${await response.text()}`);
    const all = harness.load("@/lib/retailStorefront").parseRetailCatalog(await response.json());
    const catalog = all.filter((product) => !product.slug.startsWith("uji-retail-"));
    assert.equal(catalog.length, 61);
    assert.equal(catalog.reduce((n, product) => n + product.options.length, 0), 94);
    assert(catalog.every((product) => product.options.every((option) => option.price > 0)));
    const noDescription = catalog.filter((product) => product.description === null).length;
    assert(noDescription > 0);
    const first = catalog.find((product) => product.options[0].available && !/tulip/i.test(product.name));
    assert(first);
    const quoteServer = harness.load("@/lib/retailQuoteServer");
    const snapshot = await quoteServer.loadRetailQuoteSnapshot([{ productId: first.id,
      variantId: first.options[0].id, quantity: 1 }]);
    assert.equal(quoteServer.planRetailQuote(snapshot).status, "NOT_READY");
    const profile = await db.retailPackageProfile.create({ data: { name: "Uji profil pada salinan", scope: "STANDARD",
      maxPieces: 3, weightGrams: 1000, lengthMm: 300, widthMm: 200, heightMm: 100,
      active: true, approvedById: 1, approvedAt: new Date() } });
    try {
      const withProfile = await quoteServer.loadRetailQuoteSnapshot([{ productId: first.id,
        variantId: first.options[0].id, quantity: 1 }]);
      const plan = quoteServer.planRetailQuote(withProfile);
      assert.equal(plan.status, "READY");
      assert.equal(plan.packing.estimate.parcels[0].physicalGrams, 1000);
      assert.equal(plan.packing.estimate.totalPieces, 1);
    } finally { await db.retailPackageProfile.update({ where: { id: profile.id }, data: { active: false } }); }
    console.log(JSON.stringify({ products: catalog.length, options: 94, noDescription }));
  } finally { harness.setDatabase(null); await db.$disconnect(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
