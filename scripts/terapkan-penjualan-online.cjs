/* eslint-disable @typescript-eslint/no-require-imports -- Migrasi Supabase lewat Node. */
// Cadangan baru dan rehearsal wajib sebelum skema penjualan retail aditif.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID, createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");

if (process.argv[2] !== "--apply") throw Error("Migrasi memerlukan argumen --apply.");
const root = path.resolve(__dirname, "..");
const setting = file => {
  const location = path.join(root, file);
  if (!fs.existsSync(location)) return null;
  const match = fs.readFileSync(location, "utf8").match(/^DATABASE_URL=(.+)$/m);
  return match ? new URL(match[1].trim().replace(/^['"]|['"]$/g, "")) : null;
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
const query = sql => call("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql]).trim();
const base = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
const before = query(base);
assert.match(before, /^\d+\|\d+\|\d+\|\d+$/);
assert.equal(query("SELECT to_regclass('public.\"RetailPaymentAttempt\"') IS NOT NULL;"), "t");
assert.equal(query("SELECT to_regclass('public.\"RetailEmailOutbox\"') IS NOT NULL;"), "t");
assert.equal(query("SELECT count(*) FROM information_schema.columns WHERE table_name='Transaction' AND column_name='channel';"), "0");
assert.equal(query("SELECT count(*) FROM information_schema.columns WHERE table_name='OnlineOrderItem' AND column_name='mtoStatus';"), "0");
const orders = query('SELECT count(*) FROM "OnlineOrder";');
const attempts = query('SELECT count(*) FROM "RetailPaymentAttempt";');
const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), "lina-sale-before-live-"));
const backup = path.join(backupDir, `before-${randomUUID()}.dump`);
call("pg_dump", ["-Fc", "--no-owner", "--no-acl", "-f", backup], 300000);
assert.ok(fs.statSync(backup).size > 100000);
const sha = createHash("sha256").update(fs.readFileSync(backup)).digest("hex");
const rehearsal = execFileSync(process.execPath,
  [path.join(__dirname, "uji-migrasi-penjualan-dari-backup.cjs"), backup],
  { cwd: root, windowsHide: true, encoding: "utf8", timeout: 300000 });
assert.ok(rehearsal.includes(`Jumlah dasar: ${before}; order: ${orders}; pembayaran: ${attempts}.`));
assert.equal(query(base), before, "Jumlah dasar berubah selama cadangan.");
assert.equal(query('SELECT count(*) FROM "OnlineOrder";'), orders);
assert.equal(query('SELECT count(*) FROM "RetailPaymentAttempt";'), attempts);
assert.equal(query("SELECT count(*) FROM information_schema.columns WHERE table_name='Transaction' AND column_name='channel';"), "0");
console.log(`Cadangan baru dan rehearsal lulus. Jumlah dasar: ${before}. SHA-256: ${sha}.`);
call("psql", ["-X", "-1", "-v", "ON_ERROR_STOP=1", "-f", path.join(root, "prisma/scripts/penjualan-online-pos.sql")]);
assert.equal(query('SELECT count(*) FROM "Transaction" WHERE "channel" <> \'LEGACY\';'), "0");
assert.equal(query('SELECT count(*) FROM "Transaction" WHERE "sourceOrderId" IS NOT NULL;'), "0");
assert.equal(query('SELECT count(*) FROM "OnlineOrder";'), orders);
assert.equal(query('SELECT count(*) FROM "RetailPaymentAttempt";'), attempts);
assert.equal(query(base), before);
console.log(`Migrasi penjualan berhasil. Transaksi lama tetap LEGACY; order ${orders}; pembayaran ${attempts}; jumlah dasar ${before}. Cadangan lokal: ${backup}`);
