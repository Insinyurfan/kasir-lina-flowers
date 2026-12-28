/* eslint-disable @typescript-eslint/no-require-imports -- Skrip CommonJS dijalankan langsung oleh Node. */
// node scripts/uji-migrasi-asal-dari-backup.cjs <pg_dump custom format>
// Hanya memulihkan skema public ke PostgreSQL lokal sekali pakai.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");

const backup = process.argv[2];
if (!backup || !fs.statSync(backup).isFile()) throw new Error("Berikan path backup custom-format.");
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lina-origin-rehearsal-"));
const dataDir = path.join(tmp, "data");
const port = 52000 + Math.floor(Math.random() * 10000);
const password = randomUUID();
const env = { ...process.env, PGPASSWORD: password, PGHOST: "127.0.0.1", PGPORT: String(port), PGUSER: "lina_test", PGDATABASE: "postgres" };
const pg = (name, args, timeout = 120000) => {
  try {
    return execFileSync(path.join(bin, name), args, { cwd: tmp, env, windowsHide: true,
      stdio: name === "pg_ctl" && args.includes("start") ? "ignore" : "pipe", encoding: "utf8", timeout });
  } catch (error) {
    throw new Error(`${name} gagal: ${String(error.stderr || error.message).slice(0, 650)}`);
  }
};
const query = sql => {
  const file = path.join(tmp, "check.sql");
  fs.writeFileSync(file, sql);
  return pg("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-f", file]).trim();
};
let started = false;
try {
  fs.writeFileSync(path.join(tmp, "pw"), password, { mode: 0o600 });
  pg("initdb", ["-D", dataDir, "-U", "lina_test", "--pwfile=pw", "--auth=scram-sha-256", "--no-sync", "-E", "UTF8", "--locale=C"]);
  pg("pg_ctl", ["-D", dataDir, "-l", path.join(tmp, "server.log"), "-o", `-p ${port} -h 127.0.0.1`, "-w", "start"]);
  started = true;
  pg("pg_restore", ["--schema=public", "--no-owner", "--no-acl", "--exit-on-error", "-d", "postgres", backup], 300000);
  const counts = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
  const before = query(counts);
  assert.equal(query("SELECT to_regclass('public.\"RetailShippingOrigin\"') IS NULL;"), "t");
  const migration = path.join(__dirname, "../prisma/scripts/asal-pengiriman-retail.sql");
  for (let i = 0; i < 2; i++) pg("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f", migration]);
  assert.equal(query('SELECT count(*) FROM "RetailShippingOrigin";'), "0");
  assert.equal(query(counts), before);
  assert.equal(query("SELECT count(*) FROM pg_indexes WHERE tablename = 'RetailShippingOrigin' AND indexname = 'RetailShippingOrigin_one_default_key';"), "1");
  console.log(`Migrasi asal pengiriman dua kali pada salinan public: LULUS. Jumlah Product/Transaction/TransactionItem/User: ${before}. Tabel baru kosong.`);
} catch (error) {
  console.error(`Rehearsal gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (started) {
    try { pg("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"]); }
    catch (error) { console.error(`Gagal menghentikan cluster sementara: ${error.message}`); process.exitCode = 1; }
  }
  const resolved = fs.realpathSync(tmp);
  assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
  assert.match(path.basename(resolved), /^lina-origin-rehearsal-/);
  try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 }); }
  catch (error) { console.error(`Cluster sementara perlu dibersihkan: ${resolved} (${error.code})`); process.exitCode = 1; }
}
