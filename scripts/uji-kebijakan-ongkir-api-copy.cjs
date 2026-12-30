/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi API pada salinan lokal. */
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
    const route = "kebijakan-ongkir-retail";
    assert.equal((await call(route, "GET", 0)).status, 401);
    assert.equal((await call(route, "GET", admin.id)).status, 403);
    const first = await (await call(route, "GET", owner.id)).json();
    assert.equal(first.percentage, 100);
    assert.equal(first.active, false);
    assert.equal((await call(route, "PUT", owner.id, { version: first.version, percentage: -1, active: true })).status, 400);
    const activated = await call(route, "PUT", owner.id, { version: first.version, percentage: 100, active: true });
    assert.equal(activated.status, 200);
    const row = await activated.json();
    assert.equal(row.version, first.version + 1);
    assert.equal(row.approvedById, owner.id);
    assert.equal((await call(route, "PUT", owner.id, { version: first.version, percentage: 100, active: true })).status, 409);
    const disabled = await call(route, "PUT", owner.id, { version: row.version, percentage: 100, active: false });
    assert.equal(disabled.status, 200);
    assert.equal((await disabled.json()).active, false);
    assert.equal(await db.activityLog.count({ where: { entity: "Kebijakan Ongkir Retail" } }), 2);
    console.log("Kebijakan ongkir API: Owner, default 100%, versi, audit, penolakan, dan nonaktif kembali lulus.");
  } finally { setDatabase(null); await db.$disconnect(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
