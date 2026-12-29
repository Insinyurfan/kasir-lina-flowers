/* eslint-disable @typescript-eslint/no-require-imports -- Suite PostgreSQL sementara. */
module.exports = async ({ db, request, assert }) => {
  const route = "biaya-kemasan-retail";
  const read = (user, status = 200) => request(route, "GET", user, undefined, status);
  const save = (user, body, status = 200) => request(route, "PUT", user, body, status);
  assert.equal((await read(1)).policy, null);
  await read(0, 401);
  await read(2, 403);
  const input = { expectedVersion: null, active: true, basis: "ORDER", maxOrderFee: 10000,
    tiers: [{ upToPieces: 12, fee: 2000 }, { upToPieces: null, fee: 3000 }] };
  await save(0, input, 401);
  await save(2, input, 403);
  await save(3, input, 403);
  await save(1, { ...input, maxOrderFee: 0 }, 400);
  await save(1, { ...input, tiers: [{ upToPieces: 12, fee: 2000 }] }, 400);
  assert.equal(await db.retailPackingFeePolicy.count(), 0);
  const created = (await save(1, input)).policy;
  assert.equal(created.version, 0);
  assert.equal(created.active, true);
  await save(1, input, 409);
  const updated = (await save(1, { ...input, expectedVersion: 0, basis: "PARCEL", maxOrderFee: 4000 })).policy;
  assert.equal(updated.version, 1);
  assert.equal(updated.basis, "PARCEL");
  await save(1, { ...input, expectedVersion: 0 }, 409);
  const { load } = require("./uji-akses.cjs");
  const { calculateRetailPackingFee } = load("@/lib/retailPackingFee");
  const current = (await read(1)).policy;
  assert.equal(calculateRetailPackingFee(current, [12, 13]).amount, 4000);
  assert.equal((await db.activityLog.findMany({ where: { entity: "Biaya Packing Retail" } })).length, 2);
  await save(1, { ...input, expectedVersion: 1, active: false });
  assert.equal(calculateRetailPackingFee((await read(1)).policy, [1]).status, "NOT_READY");
  console.log("Kebijakan biaya packing: hak Owner, versi, batas, audit, keadaan belum siap OK");
};
