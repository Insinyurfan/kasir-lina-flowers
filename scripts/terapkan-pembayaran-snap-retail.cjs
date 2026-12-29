/* eslint-disable @typescript-eslint/no-require-imports -- Migrasi Supabase dijalankan dengan Node. */
// Cadangan baru dan rehearsal wajib sebelum migrasi aditif Supabase.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID, createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");

if (process.argv[2] !== "--apply") throw Error("Migrasi memerlukan argumen --apply.");
const root = path.resolve(__dirname, "..");
const setting = file => {
  const match = fs.readFileSync(path.join(root, file), "utf8").match(/^DATABASE_URL=(.+)$/m);
  if (!match) return null;
  return new URL(match[1].trim().replace(/^['"]|['"]$/g, ""));
};
const live = setting(".env.local") || setting(".env");
const fallback = setting(".env");
if (!live) throw Error("DATABASE_URL tidak ditemukan.");
if (fallback) {
  assert.equal(live.hostname, fallback.hostname, "Host .env dan .env.local berbeda.");
  assert.equal(live.pathname, fallback.pathname, "Database .env dan .env.local berbeda.");
  assert.equal(live.username, fallback.username, "Pengguna database .env dan .env.local berbeda.");
}
assert.match(live.hostname, /^aws-[a-z0-9-]+\.pooler\.supabase\.com$/);
assert.equal(live.port, "6543");
assert.equal(live.pathname, "/postgres");
assert.match(decodeURIComponent(live.username), /^postgres\.[a-z0-9]+$/);
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const pgEnv = { ...process.env, PGHOST: live.hostname, PGPORT: live.port, PGDATABASE: "postgres",
  PGUSER: decodeURIComponent(live.username), PGPASSWORD: decodeURIComponent(live.password), PGSSLMODE: "require" };
const call = (name, args, timeout = 120000) => {
  try { return execFileSync(path.join(bin, name), args,
    { cwd: root, env: pgEnv, windowsHide: true, encoding: "utf8", timeout }); }
  catch (error) { throw Error(`${name} gagal: ${String(error.stderr || error.message).replaceAll(pgEnv.PGPASSWORD, "***").slice(0, 700)}`); }
};
const sql = query => call("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", query]).trim();
const counts = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
const before = sql(counts);
assert.match(before, /^\d+\|\d+\|\d+\|\d+$/);
assert.equal(sql("SELECT to_regclass('public.\"OnlineOrder\"') IS NOT NULL;"), "t", "Migrasi pesanan belum ada.");
assert.equal(sql("SELECT to_regclass('public.\"RetailVoucherClaim\"') IS NOT NULL;"), "t", "Migrasi voucher belum ada.");
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentAttempt\"') IS NULL;"), "t", "Tabel pembayaran sudah ada; hentikan.");
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentEvent\"') IS NULL;"), "t");
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentAnomaly\"') IS NULL;"), "t");
assert.equal(sql("SELECT count(*) FROM information_schema.columns WHERE table_name='OnlineOrder' AND column_name='paymentHold';"), "0");
const ordersBefore = sql('SELECT count(*) FROM "OnlineOrder";');
const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), "lina-payment-before-live-"));
const backup = path.join(backupDir, `before-${randomUUID()}.dump`);
call("pg_dump", ["-Fc", "--no-owner", "--no-acl", "-f", backup], 300000);
assert.ok(fs.statSync(backup).size > 100000);
const sha = createHash("sha256").update(fs.readFileSync(backup)).digest("hex");
const rehearsal = execFileSync(process.execPath,
  [path.join(__dirname, "uji-migrasi-pembayaran-snap-dari-backup.cjs"), backup],
  { cwd: root, windowsHide: true, encoding: "utf8", timeout: 300000 });
assert.ok(rehearsal.includes(`Jumlah Product/Transaction/TransactionItem/User: ${before}.`));
assert.equal(sql(counts), before, "Jumlah data berubah setelah cadangan; hentikan.");
assert.equal(sql('SELECT count(*) FROM "OnlineOrder";'), ordersBefore);
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentAttempt\"') IS NULL;"), "t");
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentEvent\"') IS NULL;"), "t");
assert.equal(sql("SELECT to_regclass('public.\"RetailPaymentAnomaly\"') IS NULL;"), "t");
assert.equal(sql("SELECT count(*) FROM information_schema.columns WHERE table_name='OnlineOrder' AND column_name='paymentHold';"), "0");
console.log(`Cadangan baru dan rehearsal lulus. Jumlah dasar: ${before}. SHA-256: ${sha}.`);
call("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f", path.join(root, "prisma/scripts/pembayaran-snap-retail.sql")]);
assert.equal(sql('SELECT count(*) FROM "RetailPaymentAttempt";'), "0");
assert.equal(sql('SELECT count(*) FROM "RetailPaymentEvent";'), "0");
assert.equal(sql('SELECT count(*) FROM "RetailPaymentAnomaly";'), "0");
assert.equal(sql('SELECT count(*) FROM "OnlineOrder";'), ordersBefore);
assert.equal(sql(counts), before);
console.log(`Migrasi Supabase berhasil. Tiga tabel pembayaran kosong; order tetap ${ordersBefore}; jumlah lama tetap ${before}. Cadangan lokal: ${backup}`);
