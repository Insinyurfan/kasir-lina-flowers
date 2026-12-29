/* eslint-disable @typescript-eslint/no-require-imports -- Skrip uji migrasi Node. */
// node scripts/uji-migrasi-pelacakan-retail-dari-backup.cjs <pg_dump custom format>
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");

const backup = process.argv[2];
if (!backup || !fs.statSync(backup).isFile()) throw Error("Berikan path backup custom-format.");
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lina-payment-rehearsal-"));
const dataDir = path.join(tmp, "data");
const port = 52000 + Math.floor(Math.random() * 10000);
const password = randomUUID();
const env = { ...process.env, PGPASSWORD: password, PGHOST: "127.0.0.1", PGPORT: String(port),
  PGUSER: "lina_test", PGDATABASE: "postgres" };
const pg = (name, args, timeout = 120000) => execFileSync(path.join(bin, name), args,
  { cwd: tmp, env, windowsHide: true, encoding: "utf8", timeout,
    stdio: name === "pg_ctl" && args.includes("start") ? "ignore" : "pipe" });
const query = sql => pg("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql]).trim();
let started = false;
try {
  fs.writeFileSync(path.join(tmp, "pw"), password, { mode: 0o600 });
  pg("initdb", ["-D", dataDir, "-U", "lina_test", "--pwfile=pw", "--auth=scram-sha-256",
    "--no-sync", "-E", "UTF8", "--locale=C"]);
  pg("pg_ctl", ["-D", dataDir, "-l", path.join(tmp, "server.log"), "-o", `-p ${port} -h 127.0.0.1`, "-w", "start"]);
  started = true;
  pg("pg_restore", ["--schema=public", "--no-owner", "--no-acl", "--exit-on-error", "-d", "postgres", backup], 300000);
  const counts = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
  const before = query(counts);
  assert.equal(query("SELECT to_regclass('public.\"OnlineOrder\"') IS NOT NULL;"), "t");
  assert.equal(query("SELECT to_regclass('public.\"RetailPaymentAttempt\"') IS NULL;"), "t");
  assert.equal(query("SELECT to_regclass('public.\"RetailPaymentEvent\"') IS NULL;"), "t");
  assert.equal(query("SELECT to_regclass('public.\"RetailPaymentAnomaly\"') IS NULL;"), "t");
  assert.equal(query("SELECT count(*) FROM information_schema.columns WHERE table_name='OnlineOrder' AND column_name='paymentHold';"), "0");
  const ordersBefore = query('SELECT count(*) FROM "OnlineOrder";');
  const migration = path.join(__dirname, "../prisma/scripts/pembayaran-snap-retail.sql");
  for (let i = 0; i < 2; i++) pg("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f", migration]);
  assert.equal(query('SELECT count(*) FROM "RetailPaymentAttempt";'), "0");
  assert.equal(query('SELECT count(*) FROM "RetailPaymentEvent";'), "0");
  assert.equal(query('SELECT count(*) FROM "RetailPaymentAnomaly";'), "0");
  assert.equal(query('SELECT count(*) FROM "OnlineOrder";'), ordersBefore);
  assert.equal(query(counts), before);
  assert.equal(query("SELECT count(*) FROM pg_constraint WHERE conrelid='\"RetailPaymentEvent\"'::regclass AND contype='f';"), "1");
  assert.equal(query("SELECT count(*) FROM pg_constraint WHERE conrelid='\"RetailPaymentEvent\"'::regclass AND contype='u';"), "1");
  assert.equal(query("SELECT count(*) FROM pg_constraint WHERE conrelid='\"RetailPaymentAnomaly\"'::regclass AND contype='f';"), "1");
  assert.equal(query("SELECT count(*) FROM information_schema.columns WHERE table_name='OnlineOrder' AND column_name='paymentHold' AND is_nullable='NO';"), "1");
  console.log(`Migrasi pembayaran dua kali pada salinan public: LULUS. Jumlah Product/Transaction/TransactionItem/User: ${before}. Order: ${ordersBefore}. Tiga tabel pembayaran kosong.`);
} catch (error) {
  console.error(`Rehearsal gagal: ${String(error.stderr || error.message).replaceAll(password, "***").slice(0, 700)}`);
  process.exitCode = 1;
} finally {
  if (started) {
    try { pg("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"]); }
    catch (error) { console.error(`Gagal menghentikan cluster sementara: ${error.message}`); process.exitCode = 1; }
  }
  const resolved = fs.realpathSync(tmp);
  assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
  assert.match(path.basename(resolved), /^lina-payment-rehearsal-/);
  try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 }); }
  catch (error) { console.error(`Cluster sementara perlu dibersihkan: ${resolved} (${error.code})`); process.exitCode = 1; }
}
