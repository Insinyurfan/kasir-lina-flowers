/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi API PostgreSQL salinan lokal. */
const assert = require("node:assert/strict");
const { PrismaClient } = require("../lib/generated/prisma");
const { call, setDatabase } = require("./uji-akses.cjs");

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw Error("Hanya salinan lokal");
  const db = new PrismaClient({ datasourceUrl: url });
  setDatabase(db);
  try {
    const owner = await db.user.findFirstOrThrow({ where: { role: "Owner" }, select: { id: true } });
    const admin = await db.user.findFirstOrThrow({ where: { role: "Admin" }, select: { id: true } });
    const route = "profil-paket-retail";
    assert.equal((await call(route, "GET", 0)).status, 401);
    assert.equal((await call(route, "GET", admin.id)).status, 403);
    assert.equal((await call(route, "POST", admin.id, {})).status, 403);
    const data = await (await call(route, "GET", owner.id)).json();
    assert(Array.isArray(data.products) && Array.isArray(data.categories));
    const profile = { name: "Uji kemasan lokal", scope: "STANDARD", categoryId: null, productId: null, variantId: null,
      maxPieces: 3, weightGrams: 1000, lengthMm: 300, widthMm: 200, heightMm: 100, active: true };
    assert.equal((await call(route, "POST", owner.id, { ...profile, maxPieces: 0 })).status, 400);
    const createdResponse = await call(route, "POST", owner.id, profile);
    assert.equal(createdResponse.status, 201, await createdResponse.clone().text());
    const created = await createdResponse.json();
    assert(created.approvedById === owner.id && created.approvedAt);
    assert.equal((await call(route, "POST", owner.id, profile)).status, 409);
    assert.equal((await call(route, "PATCH", owner.id, { ...profile, id: created.id, version: 77 })).status, 409);
    const updatedResponse = await call(route, "PATCH", owner.id, { ...profile, id: created.id, version: 0, active: false });
    assert.equal(updatedResponse.status, 200, await updatedResponse.clone().text());
    const updated = await updatedResponse.json();
    assert.equal(updated.version, 1);
    assert.equal(updated.active, false);
    assert.equal(await db.retailPackageProfileEvent.count({ where: { profileId: created.id } }), 2);
    console.log("Profil paket API: Owner, penolakan Admin/anonim, validasi, versi, audit lulus.");
  } finally { setDatabase(null); await db.$disconnect(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
