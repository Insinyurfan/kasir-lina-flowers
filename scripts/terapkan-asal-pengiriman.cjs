/* eslint-disable @typescript-eslint/no-require-imports -- Skrip CommonJS dijalankan langsung oleh Node. */
// Migrasi sekali pakai pada Supabase yang ditunjuk .env. Jalankan hanya dengan --apply.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID, createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");

if (process.argv[2] !== "--apply") throw new Error("Migrasi memerlukan argumen --apply.");
const root = path.resolve(__dirname, "..");
const envText = fs.readFileSync(path.join(root, ".env"), "utf8");
const setting = envText.match(/^DATABASE_URL=(.+)$/m)?.[1].trim().replace(/^['"]|['"]$/g, "");
if (!setting) throw new Error("DATABASE_URL tidak ditemukan pada .env.");
const url = new URL(setting);
assert.match(url.hostname, /^aws-[a-z0-9-]+\.pooler\.supabase\.com$/);
assert.equal(url.port, "6543");
assert.equal(url.pathname, "/postgres");
assert.match(decodeURIComponent(url.username), /^postgres\.[a-z0-9]+$/);
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const pgEnv = { ...process.env, PGHOST: url.hostname, PGPORT: url.port, PGDATABASE: "postgres",
  PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGSSLMODE: "require" };
const call = (name, args, timeout = 120000) => {
  try { return execFileSync(path.join(bin, name), args, { cwd: root, env: pgEnv, windowsHide: true, encoding: "utf8", timeout }); }
  catch (error) { throw new Error(`${name} gagal: ${String(error.stderr || error.message).slice(0, 700)}`); }
};
const sql = query => call("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", query]).trim();
const counts = 'SELECT (SELECT count(*) FROM "Product"), (SELECT count(*) FROM "Transaction"), (SELECT count(*) FROM "TransactionItem"), (SELECT count(*) FROM "User");';
const before = sql(counts);
assert.match(before, /^\d+\|\d+\|\d+\|\d+$/);
assert.equal(sql("SELECT to_regclass('public.\"RetailShippingOrigin\"') IS NULL;"), "t", "Tabel asal sudah ada; migrasi dibatalkan.");

const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), "lina-origin-before-live-"));
const backup = path.join(backupDir, `before-${randomUUID()}.dump`);
call("pg_dump", ["-Fc", "--no-owner", "--no-acl", "-f", backup], 300000);
assert.ok(fs.statSync(backup).size > 100000);
const sha = createHash("sha256").update(fs.readFileSync(backup)).digest("hex");
const rehearsal = execFileSync(process.execPath, [path.join(__dirname, "uji-migrasi-asal-dari-backup.cjs"), backup],
  { cwd: root, windowsHide: true, encoding: "utf8", timeout: 300000 });
assert.ok(rehearsal.includes(`Jumlah Product/Transaction/TransactionItem/User: ${before}.`));
assert.equal(sql(counts), before, "Data berubah setelah backup; periksa lagi sebelum migrasi.");
assert.equal(sql("SELECT to_regclass('public.\"RetailShippingOrigin\"') IS NULL;"), "t");
console.log(`Cadangan baru dan rehearsal lulus. Jumlah dasar: ${before}. SHA-256: ${sha}.`);

call("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-f", path.join(root, "prisma/scripts/asal-pengiriman-retail.sql")]);
assert.equal(sql('SELECT count(*) FROM "RetailShippingOrigin";'), "0");
assert.equal(sql("SELECT count(*) FROM pg_indexes WHERE tablename = 'RetailShippingOrigin' AND indexname = 'RetailShippingOrigin_one_default_key';"), "1");
console.log(`Migrasi Supabase berhasil. Tabel asal kosong. Jumlah sesudah: ${sql(counts)}. Cadangan lokal: ${backup}`);
