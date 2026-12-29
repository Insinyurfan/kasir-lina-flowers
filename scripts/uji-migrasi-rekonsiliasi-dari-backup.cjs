/* eslint-disable @typescript-eslint/no-require-imports -- Rehearsal PostgreSQL sementara. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");

const backup = process.argv[2];
if (!backup || !fs.statSync(backup).isFile()) throw Error("Berikan path cadangan format custom.");
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lina-shipping-rehearsal-"));
const dataDir = path.join(tmp, "data");
const port = 52000 + Math.floor(Math.random() * 10000);
const password = randomUUID();
const env = { ...process.env, PGPASSWORD: password, PGHOST: "127.0.0.1", PGPORT: String(port),
  PGUSER: "lina_test", PGDATABASE: "postgres" };
const pg = (name, args, timeout = 120000) => execFileSync(path.join(bin, name), args,
  { cwd: tmp, env, windowsHide: true, encoding: "utf8", timeout,
    stdio: name === "pg_ctl" && args.includes("start") ? "ignore" : "pipe" });
const query = sql => pg("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql]).trim();
const rejected = sql => {
  try { query(sql); assert.fail("Operasi seharusnya ditolak."); }
  catch (error) { if (error.code === "ERR_ASSERTION") throw error; }
};
const base = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
let started = false;
try {
  fs.writeFileSync(path.join(tmp, "pw"), password, { mode: 0o600 });
  pg("initdb", ["-D", dataDir, "-U", "lina_test", "--pwfile=pw", "--auth=scram-sha-256",
    "--no-sync", "-E", "UTF8", "--locale=C"]);
  pg("pg_ctl", ["-D", dataDir, "-l", path.join(tmp, "server.log"), "-o", `-p ${port} -h 127.0.0.1`, "-w", "start"]);
  started = true;
  pg("pg_restore", ["--schema=public", "--no-owner", "--no-acl", "--exit-on-error", "-d", "postgres", backup], 300000);
  const before = query(base);
  const ordersBefore = query('SELECT count(*) FROM "OnlineOrder";');
  assert.equal(query("SELECT to_regclass('public.\"RetailShippingCost\"') IS NULL;"), "t");
  const migration = path.join(__dirname, "../prisma/scripts/rekonsiliasi-ongkir-retail.sql");
  for (let i = 0; i < 2; i++) pg("psql", ["-X", "-1", "-v", "ON_ERROR_STOP=1", "-f", migration]);
  assert.equal(query(base), before);
  assert.equal(query('SELECT count(*) FROM "OnlineOrder";'), ordersBefore);
  assert.equal(query('SELECT count(*) FROM "RetailShippingCost";'), "0");
  const id = randomUUID();
  const id2 = randomUUID();
  const code = `LF-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const code2 = `LF-${id2.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  for (const [orderId, orderCode, fee] of [[id, code, 100], [id2, code2, 100]]) {
    query(`INSERT INTO "OnlineOrder" (id, code, "idempotencyHash", "requestHash", "guestAccessHash", "guestAccessExpiresAt", status, "buyerEmail", destination, origin, service, parcels, "packageVersion", "packingFeePolicyVersion", "itemSubtotal", "packingFee", "shippingFee", "discountShipping", total, "voucherCode", "voucherKind", "voucherAmount", "voucherVersion")
      VALUES ('${orderId}', '${orderCode}', '${orderId}', '${orderId}', 'guest-${orderId}', now()+interval '1 day', 'PAID', 'test@example.invalid', '{}', '{}', '{}', '[{},{}]', 'test', 1, 200, 2000, ${fee}, 20, 2280, 'TEST', 'SHIPPING', 20, 0)`);
  }
  query(`INSERT INTO "RetailShippingCost"("onlineOrderId","parcelIndex","actualFee",reference,"updatedById","updatedByName") VALUES ('${id}',0,70,'tagihan-A',1,'Owner'),('${id}',1,50,'tagihan-B',1,'Owner')`);
  assert.equal(query(`SELECT "shippingCostRevision" FROM "OnlineOrder" WHERE id='${id}'`), "2");
  assert.equal(query(`SELECT count(*) FROM "RetailShippingCostEvent" e JOIN "RetailShippingCost" c ON e."costId"=c.id WHERE c."onlineOrderId"='${id}'`), "2");
  const shipment = `INSERT INTO "OnlineOrderShipment"("onlineOrderId","parcelIndex","courierName","trackingNumber","trackingUrl") VALUES ('${id}',0,'Kurir','ABC123','https://example.invalid/ABC123')`;
  rejected(shipment);
  rejected(`INSERT INTO "RetailShippingCostApproval"("onlineOrderId","orderRevision","actualTotal",excess,reason,"approvedById","approvedByName") VALUES ('${id}',1,120,20,'cek',1,'Owner')`);
  query(`INSERT INTO "RetailShippingCostApproval"("onlineOrderId","orderRevision","actualTotal",excess,reason,"approvedById","approvedByName") VALUES ('${id}',2,120,20,'biaya kurir sah',1,'Owner')`);
  rejected(`UPDATE "RetailShippingCost" SET "actualFee"=60 WHERE "onlineOrderId"='${id}' AND "parcelIndex"=1`);
  query(`UPDATE "RetailShippingCost" SET "actualFee"=60,version=version+1 WHERE "onlineOrderId"='${id}' AND "parcelIndex"=1`);
  rejected(shipment);
  assert.equal(query(`SELECT "shippingCostRevision" FROM "OnlineOrder" WHERE id='${id}'`), "3");
  query(`UPDATE "RetailShippingCostApproval" SET "orderRevision"=3,"actualTotal"=130,excess=30,reason='koreksi disetujui' WHERE "onlineOrderId"='${id}'`);
  query(shipment);
  rejected(`UPDATE "RetailShippingCost" SET "actualFee"=75 WHERE "onlineOrderId"='${id}' AND "parcelIndex"=0`);
  query(`INSERT INTO "RetailShippingCost"("onlineOrderId","parcelIndex","actualFee",reference,"updatedById","updatedByName") VALUES ('${id2}',0,40,'tagihan-A',1,'Owner'),('${id2}',1,50,'tagihan-B',1,'Owner')`);
  query(`INSERT INTO "OnlineOrderShipment"("onlineOrderId","parcelIndex","courierName","trackingNumber","trackingUrl") VALUES ('${id2}',0,'Kurir','XYZ123','https://example.invalid/XYZ123')`);
  assert.equal(query(`SELECT count(*) FROM "OnlineOrderShipment" WHERE "onlineOrderId" IN ('${id}','${id2}')`), "2");
  console.log(`Rekonsiliasi SQL dua kali dan guard paket lulus. Jumlah dasar: ${before}; order awal: ${ordersBefore}.`);
} catch (error) {
  console.error(`Rehearsal gagal: ${String(error.stderr || error.message).replaceAll(password, "***").slice(0, 800)}`);
  process.exitCode = 1;
} finally {
  if (started) try { pg("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"]); }
    catch (error) { console.error(`Gagal menghentikan cluster: ${error.message}`); process.exitCode = 1; }
  const resolved = fs.realpathSync(tmp);
  assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
  assert.match(path.basename(resolved), /^lina-shipping-rehearsal-/);
  try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 }); }
  catch (error) { console.error(`Cluster sementara perlu dibersihkan: ${resolved} (${error.code})`); process.exitCode = 1; }
}
