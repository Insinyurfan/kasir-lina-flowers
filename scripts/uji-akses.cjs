/* eslint-disable @typescript-eslint/no-require-imports -- Pemuat CommonJS untuk handler TypeScript. */
// node scripts/uji-akses.cjs — muat handler aktual tanpa .env atau koneksi jaringan.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const ts = require("typescript");
const { NextRequest } = require("next/server");
const root = path.resolve(__dirname, "..");
const { randomUUID } = require("node:crypto");
process.env.SESSION_SECRET = randomUUID();
const users = ["Owner", "Admin", "Tamu", "Asing", "Admin"];
const effects = [];
let database;
const forbidden = () => { effects.push("data"); throw Error("Akses data di luar izin"); };
const media = async () => { effects.push("media"); return { url: "/simulasi" }; };
const removed = [];
const fake = {
  "@/lib/supabaseStorage": { getProductImagePathFromUrl: () => null, deleteProductImageFromStorage: forbidden },
  "@/lib/prisma": { __esModule: true, get default() { return database; } },
  "@/lib/r2Storage": { unggahGambarStruk: media, unggahGambarProduk: media, hapusGambar: forbidden,
    pathDariUrlR2: url => url.startsWith("https://uji.invalid/") ? url.slice(20) : null,
    hapusGambarR2: async url => { removed.push(url); if(url.includes("gagal")) throw Error("Simulasi"); } },
};
const files = new Map();
function load(name) {
  if (name === "@/lib/generated/prisma") return require("../lib/generated/prisma");
  if (fake[name]) return fake[name];
  if (files.has(name)) return files.get(name);
  if (!name.startsWith("@/")) return require(name);
  const file = path.join(root, name.slice(2) + ".ts");
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true }
  }).outputText;
  const out = {};
  files.set(name, out);
  new Function("require", "exports", js)((child) => {
    if (!child.startsWith(".")) return load(child);
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(name.slice(2)), child)).replace(/\.ts$/, "");
    return load("@/" + resolved);
  }, out);
  return out;
}
const session = load("@/lib/serverSession");
const call = async (route, method, id, body, params = { id: "1" }) => {
  const cookie = id ? session.serverSessionCookie.name + "=" + session.createServerSessionToken(id, false) : "";
  const req = new NextRequest("http://localhost/api/" + route, {
    method, headers: { cookie }, body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
  const handler = load("@/app/(backend)/api/" + route.split("?")[0] + "/route");
  return handler[method](req, { params: Promise.resolve(params) });
};

// Setiap ekspor harus masuk tepat satu kelompok. Cabang non-default diperiksa terpisah.
const groups = {
  publik: "checkout-retail/pesanan:POST checkout-retail/pratinjau:POST checkout-retail/status:GET email-retail/cron:GET katalog-retail:GET login:POST,DELETE ongkir-retail:POST pembayaran-retail/mulai:POST pembayaran-retail/webhook:POST pesanan-online/lacak:POST request-pesanan:POST,PUT",
  sendiri: "akun:GET,PATCH cart:GET,PUT,DELETE",
  owner: "akun:POST,DELETE asal-pengiriman-retail:GET,POST,PATCH aturan-kemasan-retail:GET,POST,PATCH biaya-kemasan-retail:GET,PUT kategori-katalog:GET,POST,PATCH,DELETE kebijakan-ongkir-retail:GET,PUT laba-rugi:GET laporan:GET laporan-kanal:GET log-aktivitas:DELETE pesanan-online/akses:POST pesanan-online/pengiriman:GET,PUT pesanan-online/rekonsiliasi:PUT,POST pengaturan:POST produk:DELETE produk/[id]:DELETE produk/[id]/katalog:GET,PUT produk/[id]/variants:PATCH,DELETE produk/[id]/harga-retail:GET,PUT produk/[id]/harga-retail/pratinjau:POST profil-paket-retail:GET,POST,PATCH refund-retail:PATCH refund-retail/eksekusi:POST refund-retail/operasional:POST transaksi:DELETE transaksi/bulk-delete:POST upah:GET",
  ownerAdmin: "email-retail:GET,POST pembayaran-retail/rekonsiliasi:GET,POST produksi-retail:GET,PUT,POST refund-retail:GET,POST refund-retail/rekonsiliasi:POST voucher-retail:GET,POST,PATCH",
  staf: [
    "dashboard:GET harga-pelanggan:GET,POST,DELETE kelompok:GET,POST,PATCH,DELETE kode-pelanggan:GET",
    "log-aktivitas:GET notifikasi:GET,POST,PATCH,DELETE packing:GET,PATCH papan-tugas:GET",
    "pelanggan:GET,POST,PATCH,DELETE pembayaran:GET,POST pembayaran/[id]:DELETE penarikan:GET,POST penarikan/[id]:DELETE",
    "pengaturan:GET pengeluaran:GET,POST pengeluaran/[id]:PATCH,DELETE pengrajin:GET,POST pengrajin/[id]:GET,PATCH,DELETE",
    "pengrajin/[id]/tarif:GET,PUT,DELETE penugasan:GET,POST penugasan/[id]:PATCH,DELETE piutang:GET piutang/lunas-massal:POST",
    "produk:GET,POST,PATCH produk/[id]/variants:GET,POST request-pesanan:GET,PATCH setoran:POST setoran/[id]:DELETE",
    "status-pesanan:GET,PATCH transaksi:GET,POST,PATCH upload/produk:POST upload/struk:POST",
  ].join(" "),
};
const rules = new Map();
for (const [level, list] of Object.entries(groups)) {
  for (const entry of list.split(" ")) {
    const [name, verbs] = entry.split(":");
    for (const verb of verbs.split(",")) {
      const key = name + " " + verb;
      assert(!rules.has(key), key);
      rules.set(key, level);
    }
  }
}
const api = path.join(root, "app/(backend)/api");
const methods = fs.readdirSync(api, {recursive:true}).filter(s => /route\.ts$/.test(s)).flatMap(file => {
  const route = path.dirname(file).replaceAll("\\","/");
  return Object.keys(load("@/app/(backend)/api/" + route + "/route"))
    .filter(k => /^[A-Z]+$/.test(k)).map(k => route + " " + k);
});
assert.deepEqual(methods.sort(), [...rules.keys()].sort(), "Selisih inventaris operasi");
assert.equal(methods.length, 137);

// Mode tambahan pada rute bercabang harus ikut matriks, sekalipun ekspor tidak berubah.
function checkModes() {
  const selectors = { produk:["public","arsip","tamu","pos"], pengaturan:["tampilan","ringkas"], akun:["kasir","profil"] };
  for (const [name, expected] of Object.entries(selectors)) {
    const source = fs.readFileSync(path.join(api,name,"route.ts"),"utf8");
    const modes = source.match(/singleMode\([^\n]*?(\[[^\]]+\])/);
    assert.deepEqual(JSON.parse(modes[1]), expected, name);
  }
  const order = fs.readFileSync(path.join(api,"request-pesanan","route.ts"),"utf8");
  const values = pattern => [...new Set([...order.matchAll(pattern)].map(m=>m[1]))].sort();
  assert.deepEqual(values(/searchParams\.(?:get|has)\("([^"]+)"/g),["orderan","status"]);
  assert.deepEqual(values(/payload\.action [!=]== "([^"]+)"/g),["accept","create","reject","track","verify"]);
}

function checkWorker() {
  const listeners = {};
  const self = { location:new URL("http://localhost/"), addEventListener(name,fn){ listeners[name]=fn; } };
  require("node:vm").runInNewContext(fs.readFileSync(path.join(root,"public/sw.js"),"utf8"),{self,URL});
  for(const url of ["/api/produk","/api/produk/1/harga-retail","/api/produk/1/harga-retail/pratinjau","/api/produk/1/katalog","/api/katalog-retail","/api/kategori-katalog","/api/request-pesanan?orderan=UJI","/pos","/struk/1","/orderan","/lacak","/akun"]) {
    listeners.fetch({request:{method:"GET",mode:"navigate",url:"http://localhost"+url},
      respondWith(){assert.fail("Cache tidak boleh menangani "+url);}});
  }
}

async function denyChecks() {
  checkModes();
  checkWorker();
  let checked = 0;
  database = new Proxy({}, { get(_, key) {
    if (key === "user") return {findUnique: async ({where}) => {
      const role = users[where.id-1];
      return role ? { id: where.id, role, username: role, fullName: role } : null;
    }};
    return forbidden();
  }});
  for (const [key, level] of rules) {
    const [route, method] = key.split(" ");
    if (level === "publik") continue;
    for (const id of [0,4,3,2]) {
      if (id === 3 && level === "sendiri" || id === 2 && level !== "owner") continue;
      effects.length = 0;
      const res = await call(route,method,id,method === "GET" ? undefined : {actorId:1, actorRole:"Owner"});
      const label = key + " " + (users[id-1] || "anonim");
      assert.equal(res.status, id === 0 || id === 4 ? 401 : 403, label);
      assert.deepEqual(effects, [], label);
      assert.deepEqual(Object.keys(await res.json()), ["error"], label);
      checked++;
    }
  }
  console.log(methods.length, "operasi sesuai matriks,", checked, "penolakan tanpa akses bisnis");
  const branches = [
    ["cart?scope=pos","GET",3,undefined,403],
    ["cart","PUT",3,{scope:"pos",items:[]},403],
    ["cart","DELETE",3,{scope:"salah"},400],
    ["produk?public=1&arsip=1","GET",0,undefined,400],
    ["pengaturan?tampilan=1&ringkas=1","GET",0,undefined,400],
    ["pengaturan?tampilan=1","POST",1,{},400],
    ["akun?kasir=1","GET",3,undefined,403],
    ["produk","PATCH",2,{id:1,barcode:"X",action:"arsipkan"},403],
    ["request-pesanan?trx=1&phone=0","GET",0,undefined,400],
    ["request-pesanan","POST",0,{action:"verify",code:"A",phone:"0",items:[]},400],
    ["transaksi","PATCH",2,{id:1,status_pengiriman:"Dikirim",status:"Paid"},403],
    ["notifikasi?role=Owner","GET",2,undefined,403],
    ["notifikasi","DELETE",2,{role:"Owner",deleteAll:true},403],
  ];
  for (const [route,method,id,body,status] of branches) {
    effects.length=0;
    assert.equal((await call(route,method,id,body)).status,status,route);
    assert.deepEqual(effects,[],route);
  }
  console.log(branches.length,"penolakan cabang tambahan dan pemeriksaan service worker OK");
  const read = cookie => session.getServerSessionUser(new Request("http://localhost/", {headers: {cookie: "lina_session="+cookie}}));
  const valid = session.createServerSessionToken(1,false);
  assert.equal((await read(valid)).role, "Owner");
  assert.equal(await read(session.createServerSessionToken(99,false)),null);
  const now = Date.now;
  try {
    Date.now = () => now()+13*3600*1000;
    assert.equal(await read(valid),null);
  } finally { Date.now=now; }
  const saved = process.env.SESSION_SECRET;
  delete process.env.SESSION_SECRET;
  process.env.SUPABASE_SERVICE_ROLE_KEY = randomUUID();
  assert.throws(() => session.createServerSessionToken(1,false));
  effects.length = 0;
  assert.equal((await call("login","POST",0,{})).status,503);
  assert.deepEqual(effects,[]);
  assert.equal((await call("dashboard","GET",0)).status,401);
  assert.equal(await read(valid),null);
  process.env.SESSION_SECRET=saved;
  for (const id of [1,2]) for (const endpoint of ["produk","struk"]) {
    const form = new FormData();
    form.append("file",new File(["uji"],"uji.png",{type:"image/png"}));
    effects.length=0;
    assert.equal((await call("upload/"+endpoint,"POST",id,form)).status,200);
    assert.deepEqual(effects,["media"]);
  }
  console.log("Sesi dan unggahan simulasi OK");
}
if (require.main === module) denyChecks().catch(err=>{ console.error(err); process.exitCode=1; });
module.exports={removed,call, rules, load, setDatabase(value){database=value;}};
