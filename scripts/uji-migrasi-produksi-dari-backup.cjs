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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lina-fulfillment-rehearsal-"));
const dataDir = path.join(tmp, "data");
const port = 52000 + Math.floor(Math.random() * 10000);
const password = randomUUID();
const env = { ...process.env, PGPASSWORD: password, PGHOST: "127.0.0.1", PGPORT: String(port),
  PGUSER: "lina_test", PGDATABASE: "postgres" };
const pg = (name, args, timeout = 120000) => execFileSync(path.join(bin, name), args,
  { cwd: tmp, env, windowsHide: true, encoding: "utf8", timeout,
    stdio: name === "pg_ctl" && args.includes("start") ? "ignore" : "pipe" });
const query = sql => pg("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql]).trim();
const reject = (sql, phrase) => {
  let failed = false;
  try { query(sql); } catch (error) {
    assert(String(error.stderr).includes(phrase), String(error.stderr).slice(0, 400));
    failed = true;
  }
  assert(failed, "Operasi seharusnya ditolak.");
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
  const shipmentsBefore = query('SELECT count(*) FROM "OnlineOrderShipment";');
  assert.equal(query("SELECT to_regclass('public.\"RetailItemWork\"') IS NULL;"), "t");
  if (query("SELECT to_regclass('public.\"RetailShippingCost\"') IS NULL;") === "t") {
    pg("psql", ["-X", "-1", "-v", "ON_ERROR_STOP=1", "-f", path.join(__dirname,
      "../prisma/scripts/rekonsiliasi-ongkir-retail.sql")]);
  }
  const migration = path.join(__dirname, "../prisma/scripts/produksi-pemenuhan-retail.sql");
  for (let i = 0; i < 2; i++) pg("psql", ["-X", "-1", "-v", "ON_ERROR_STOP=1", "-f", migration]);
  assert.equal(query(base), before);
  assert.equal(query('SELECT count(*) FROM "OnlineOrder";'), ordersBefore);
  assert.equal(query('SELECT count(*) FROM "OnlineOrderShipment";'), shipmentsBefore);
  assert.equal(query('SELECT count(*) FROM "RetailItemWork";'), "0");
  const productId = Number(query('SELECT id FROM "Product" ORDER BY id LIMIT 1;'));
  assert(Number.isSafeInteger(productId));
  const id = randomUUID();
  const code = `LF-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const parcels = JSON.stringify([{ allocations: [{ productId, variantId: null, quantity: 2 }] }]).replaceAll("'", "''");
  query(`INSERT INTO "OnlineOrder" (id, code, "idempotencyHash", "requestHash", "guestAccessHash", "guestAccessExpiresAt", status, "buyerEmail", destination, origin, service, parcels, "packageVersion", "packingFeePolicyVersion", "itemSubtotal", "packingFee", "shippingFee", total)
    VALUES ('${id}', '${code}', '${id}', '${id}', 'guest-${id}', now()+interval '1 day', 'PAID', 'test@example.invalid', '{}', '{}', '{}', '${parcels}', 'test', 1, 200, 2000, 100, 2300)`);
  query(`INSERT INTO "OnlineOrderItem"("onlineOrderId","productId","productName",quantity,"unitPrice",subtotal,fulfillment,measurements)
    VALUES ('${id}',${productId},'Snapshot bunga',2,100,200,'MTO','{}')`);
  const itemId = Number(query(`SELECT id FROM "OnlineOrderItem" WHERE "onlineOrderId"='${id}'`));
  assert(Number.isSafeInteger(itemId));
  const shipment = `INSERT INTO "OnlineOrderShipment"("onlineOrderId","parcelIndex","courierName","trackingNumber","trackingUrl") VALUES ('${id}',0,'Kurir','ABC123','https://example.invalid/ABC123')`;
  reject(shipment, "belum siap untuk resi");
  query(`INSERT INTO "RetailShippingCost"("onlineOrderId","parcelIndex","actualFee",reference,"updatedById","updatedByName") VALUES ('${id}',0,100,'tagihan-uji',1,'Owner')`);
  query(`INSERT INTO "RetailItemWork"("onlineOrderItemId","preparedQty","qcQty","updatedById","updatedByName") VALUES (${itemId},2,1,1,'Owner')`);
  reject(`INSERT INTO "RetailParcelWork"("onlineOrderId","parcelIndex","actualWeightGrams","lengthMm","widthMm","heightMm","updatedById","updatedByName") VALUES ('${id}',0,1000,100,100,100,1,'Owner')`, "lolos QC");
  query(`UPDATE "RetailItemWork" SET "qcQty"=2,version=version+1,note='QC sah' WHERE "onlineOrderItemId"=${itemId}`);
  query(`INSERT INTO "RetailParcelWork"("onlineOrderId","parcelIndex","actualWeightGrams","lengthMm","widthMm","heightMm","updatedById","updatedByName") VALUES ('${id}',0,1000,100,100,100,1,'Owner')`);
  query(shipment);
  reject(`UPDATE "RetailItemWork" SET "qcQty"=1,version=version+1,note='koreksi' WHERE "onlineOrderItemId"=${itemId}`, "Produksi terkunci");
  reject(`UPDATE "RetailParcelWork" SET status='DELIVERED',version=version+1,note='uji' WHERE "onlineOrderId"='${id}'`, "Urutan status paket");
  query(`UPDATE "RetailParcelWork" SET status='PICKUP_BOOKED',version=version+1,"pickupPlannedAt"=now(),"pickupReference"='booking-uji' WHERE "onlineOrderId"='${id}'`);
  query(`UPDATE "RetailParcelWork" SET status='PICKUP_FAILED',version=version+1,note='kurir tidak datang' WHERE "onlineOrderId"='${id}'`);
  query(`UPDATE "RetailParcelWork" SET status='PICKUP_BOOKED',version=version+1,"pickupPlannedAt"=now(),"pickupReference"='booking-ulang' WHERE "onlineOrderId"='${id}'`);
  query(`UPDATE "RetailParcelWork" SET status='PICKED_UP',version=version+1 WHERE "onlineOrderId"='${id}'`);
  query(`UPDATE "RetailParcelWork" SET status='DELIVERED',version=version+1,note='konfirmasi resi' WHERE "onlineOrderId"='${id}'`);
  assert.equal(query(`SELECT count(*) FROM "RetailParcelWorkEvent" e JOIN "RetailParcelWork" w ON w.id=e."parcelWorkId" WHERE w."onlineOrderId"='${id}'`), "6");
  assert.equal(query(base), before);
  console.log(`Produksi SQL dua kali, QC, resi, pickup dan histori lulus. Jumlah dasar: ${before}; order awal: ${ordersBefore}; resi awal: ${shipmentsBefore}.`);
} catch (error) {
  console.error(`Rehearsal gagal: ${String(error.stderr || error.message).replaceAll(password, "***").slice(0, 900)}`);
  process.exitCode = 1;
} finally {
  if (started) try { pg("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"]); }
    catch (error) { console.error(`Gagal menghentikan cluster: ${error.message}`); process.exitCode = 1; }
  const resolved = fs.realpathSync(tmp);
  assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
  assert.match(path.basename(resolved), /^lina-fulfillment-rehearsal-/);
  try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 }); }
  catch (error) { console.error(`Cluster sementara perlu dibersihkan: ${resolved} (${error.code})`); process.exitCode = 1; }
}
