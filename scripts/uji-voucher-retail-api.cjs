module.exports = async ({ db, request, assert }) => {
  const route = "voucher-retail";
  assert.deepEqual(await request(route, "GET", 1), []);
  assert.deepEqual(await request(route, "GET", 2), []);
  await request(route, "GET", 0, undefined, 401);
  await request(route, "GET", 3, undefined, 403);
  const input = { expectedVersion: null, code: "uji_barang", name: "Barang uji", kind: "GOODS",
    amount: 10000, quota: 1, active: true, startsAt: null, endsAt: null };
  await request(route, "POST", 1, { ...input, kind: "PERCENT" }, 400);
  await request(route, "POST", 1, { ...input, quota: 0 }, 400);
  const created = await request(route, "POST", 1, input, 201);
  assert.equal(created.code, "UJI_BARANG");
  assert.equal(created.version, 0);
  await request(route, "POST", 2, input, 409);
  const shipping = await request(route, "POST", 2, { ...input, code: "uji_ongkir", name: "Ongkir uji",
    kind: "SHIPPING", amount: 50000, quota: null }, 201);
  assert.equal(shipping.kind, "SHIPPING");
  assert.equal((await request(route, "GET", 1)).length, 2);
  const detail = await request(route + "?id=" + created.id, "GET", 2);
  assert.equal(detail.claims.length, 0);
  const updated = await request(route, "PATCH", 1, { ...input, id: created.id, expectedVersion: 0,
    amount: 12000 }, 200);
  assert.equal(updated.version, 1);
  await request(route, "PATCH", 2, { ...input, id: created.id, expectedVersion: 0 }, 409);
  assert.equal(await db.activityLog.count({ where: { entity: "Voucher Retail" } }), 3);
  assert.equal(await db.retailVoucher.count(), 2);
  console.log("Voucher retail: hak Owner/Admin, validasi, konflik dan audit OK");
  return { goods: updated, shipping };
};
