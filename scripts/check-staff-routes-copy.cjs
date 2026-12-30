/* eslint-disable @typescript-eslint/no-require-imports -- Uji HTTP pada salinan PostgreSQL lokal. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createHmac, randomUUID } = require("node:crypto");
const { PrismaClient } = require("../lib/generated/prisma");

function secret() {
  const line = fs.readFileSync(".env", "utf8").split(/\r?\n/).find((row) => row.startsWith("SESSION_SECRET="));
  if (!line) throw Error("SESSION_SECRET untuk server uji tidak ada");
  return line.slice("SESSION_SECRET=".length).trim().replace(/^['"]|['"]$/g, "");
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw Error("Hanya untuk salinan lokal");
  const db = new PrismaClient({ datasourceUrl: url });
  let guestId;
  try {
    const users = await db.user.findMany({ where: { role: { in: ["Owner", "Admin"] } },
      select: { id: true, role: true } });
    const owner = users.find((row) => row.role === "Owner");
    const admin = users.find((row) => row.role === "Admin");
    assert(owner && admin);
    const guest = await db.user.create({ data: { username: `__uji_tamu_${randomUUID()}`, password: "uji-tidak-bisa-login", role: "Tamu" } });
    guestId = guest.id;
    function cookie(id) {
      const payload = `${id}.${Math.floor(Date.now() / 1000) + 3600}`;
      return `lina_session=${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
    }
    async function check(route, id, expected, marker) {
      const response = await fetch(`http://127.0.0.1:3001${route}`, {
        headers: id ? { cookie: cookie(id) } : {}, redirect: "manual",
      });
      const body = await response.text();
      if (expected === 307) {
        assert([200, 307].includes(response.status), `${route} tidak mengalihkan`);
        assert(body.includes("NEXT_REDIRECT") || response.headers.has("location"), `${route} tanpa petunjuk alih`);
        assert((response.headers.get("location") || body).includes(marker), `${route} tidak menuju ${marker}`);
        assert(!body.includes("Pratinjau harga awal galeri"), `${route} membocorkan pratinjau`);
      } else if (expected === 404) {
        assert(response.status === 404 || (response.status === 200 && body.includes("NEXT_HTTP_ERROR_FALLBACK;404")),
          `${route} tidak ditolak untuk Tamu`);
        assert(!body.includes("Pratinjau harga awal galeri"), `${route} membocorkan pratinjau`);
      } else {
        assert.equal(response.status, expected, `${route} role ${id ?? "anon"}`);
        if (marker) assert(body.includes(marker), `${route} marker ${marker} hilang`);
      }
      return response.headers.get("location");
    }
    await check("/toko/dashboard", null, 307, "/login");
    await check("/toko/dashboard", owner.id, 200, "Pratinjau harga awal galeri");
    const adminBody = await fetch("http://127.0.0.1:3001/toko/dashboard", {
      headers: { cookie: cookie(admin.id) }, redirect: "manual",
    }).then((res) => res.text());
    assert(adminBody.includes("Marketplace"));
    assert(!adminBody.includes("Pratinjau harga awal galeri"));
    await check("/toko/dashboard", guest.id, 404);
    for (const route of ["/toko/dashboard/produk", "/toko/dashboard/ongkir",
      "/toko/dashboard/profil-paket"]) {
      await check(route, null, 307, "/login");
      await check(route, owner.id, 200);
      await check(route, admin.id, 404);
      await check(route, guest.id, 404);
    }
    await check("/kasir/dashboard", null, 307, "/login");
    await check("/kasir/dashboard", owner.id, 200);
    await check("/kasir/dashboard", guest.id, 404);
    await check("/pilih-area", null, 307, "/login");
    await check("/pilih-area", owner.id, 200, "Pilih area kerja");
    await check("/pilih-area", guest.id, 307, "/produk");
    await check("/dashboard", owner.id, 200);
    console.log("Akses staf anonim, Owner, Admin, Tamu dan alias lama lulus.");
  } finally {
    if (guestId) await db.user.delete({ where: { id: guestId } });
    await db.$disconnect();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
