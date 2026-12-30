/* eslint-disable @typescript-eslint/no-require-imports -- Skrip CommonJS dijalankan langsung oleh Node. */
// node scripts/uji-integrasi-akses.cjs (PostgreSQL lokal, atur PG_BIN bila perlu).
// Cluster sekali pakai dengan autentikasi acak, tanpa memakai koneksi dari proyek.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomUUID, randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const bcrypt = require("bcryptjs");
const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lina-api-"));
const dataDir = path.join(tmp, "data");
const port = 52000 + Math.floor(Math.random() * 10000);
const secret = randomUUID();
const pwd = randomUUID();
const url = `postgresql://lina_test:${secret}@127.0.0.1:${port}/postgres`;
process.env.DATABASE_URL = process.env.DIRECT_URL = url;
process.env.RETAIL_EMAIL_OUTBOX_KEY = randomBytes(32).toString("base64url");
process.env.RETAIL_PUBLIC_BASE_URL = "https://linaflowers.example.invalid";
process.env.RESEND_API_KEY = "re_testing_key_only_not_real";
process.env.RETAIL_EMAIL_FROM = "testing@example.invalid";
process.env.RETAIL_EMAIL_ENABLED = "true";
const { call, rules, setDatabase } = require("./uji-akses.cjs");
const { PrismaClient } = require("../lib/generated/prisma");
const db = new PrismaClient({ datasourceUrl: url });
const run = (cmd, args) => execFileSync(cmd, args, { cwd: tmp, windowsHide: true, stdio: args.includes("start") ? "ignore" : "pipe", timeout: 60000 });
const pg = (cmd,...args) => run(path.join(bin,cmd),args);
let started = false;
async function main() {
  try {
    fs.writeFileSync(path.join(tmp,"pw"), secret, { mode: 0o600 });
    pg("initdb","-D",dataDir,"-U","lina_test","--pwfile=pw","--auth=scram-sha-256","--no-sync","-E","UTF8","--locale=C");
    pg("pg_ctl","-D",dataDir,"-l",path.join(tmp,"server.log"),"-o",`-p ${port} -h 127.0.0.1`,"-w","start");
    started = true;
    assert.equal(process.env.DATABASE_URL,url);
    assert.equal(process.env.DIRECT_URL,url);
    const [server] = await db.$queryRaw`SELECT current_setting('data_directory') AS dir, inet_server_port() AS port`;
    function isolated(info){
      assert.equal(path.resolve(info.dir),path.resolve(dataDir));
      assert.equal(info.port,port);
    }
    assert.throws(()=>isolated({...server,dir:tmp}));
    assert.throws(()=>isolated({...server,port:port+1}));
    isolated(server);
    // Bangun skema sebelum H1 dan jalankan SQL transisi persis seperti yang disertakan.
    const schema = fs.readFileSync(path.join(__dirname,"../prisma/schema.prisma"),"utf8");
    const catalogFree = schema.replace(/model CatalogCategory \{[^]*?\n\}/,"")
      .replace(/model RetailPackingRule \{[^]*?\n\}/,"")
      .replace(/model RetailQuoteBudget \{[^]*?\n\}/,"")
      .replace(/model RetailPackingFeePolicy \{[^]*?\n\}/,"")
      .replace(/model OnlineOrder \{[^]*?\n\}/,"")
      .replace(/model OnlineOrderItem \{[^]*?\n\}/,"")
      .replace(/model OnlineOrderStatusHistory \{[^]*?\n\}/,"")
      .replace(/model OnlineOrderShipment \{[^]*?\n\}/,"")
      .replace(/model RetailShippingCost \{[^]*?\n\}/,"")
      .replace(/model RetailShippingCostEvent \{[^]*?\n\}/,"")
      .replace(/model RetailShippingCostApproval \{[^]*?\n\}/,"")
      .replace(/model RetailItemWork \{[^]*?\n\}/,"")
      .replace(/model RetailItemWorkEvent \{[^]*?\n\}/,"")
      .replace(/model RetailParcelWork \{[^]*?\n\}/,"")
      .replace(/model RetailParcelWorkEvent \{[^]*?\n\}/,"")
      .replace(/model RetailVoucher \{[^]*?\n\}/,"")
      .replace(/model RetailVoucherClaim \{[^]*?\n\}/,"")
      .replace(/model RetailPaymentAttempt \{[^]*?\n\}/,"")
      .replace(/model RetailPaymentEvent \{[^]*?\n\}/,"")
      .replace(/model RetailPaymentAnomaly \{[^]*?\n\}/,"")
      .replace(/model RetailRefundRequest \{[^]*?\n\}/,"")
      .replace(/model RetailRefundEvent \{[^]*?\n\}/,"")
      .replace(/model RetailEmailOutbox \{[^]*?\n\}/,"")
      .replace(/model RetailPackageProfile \{[^]*?\n\}/,"")
      .replace(/model RetailPackageProfileEvent \{[^]*?\n\}/,"")
      .replace(/model RetailShippingSurchargePolicy \{[^]*?\n\}/,"")
      .replace(/^ +paymentAttempt +.*$/gm,"")
      .replace(/^ +refunds +.*$/gm,"")
      .replace(/^ +emails +.*$/gm,"")
      .replace(/^ +(?:shippingCostRevision|shippingCosts|shippingCostApproval|parcelWorks|work|events) +.*$/gm,"")
      .replace(/^ +(?:onlineOrderItems|sourceOrder|sourceOrderId|retailCode|retailBreakdown|channel|sale) +.*$/gm,"")
      .replace(/^ +(?:categoryId|category |catalogSlug|catalogDescription|weightGrams|lengthMm|widthMm|heightMm|posEnabled|retailEnabled|catalogSlugLocked|catalogVersion|retailPublished|packingRules|packageProfiles) +.*$/gm,"");
    assert.notEqual(catalogFree,schema);
    const mto = catalogFree.replace(/model ProductUnit \{[^]*?\n\}/,"").replace(/model ProductPrice \{[^]*?\n\}/,"")
      .replace(/^ +(?:retailUnits |retailPrices |pcsFactor |@@unique\(\[productId, id\]\)).*$/gm,"");
    assert.notEqual(mto,schema);
    const h1 = mto.replace(/^ +(?:fulfillment|mto\w*) +.*$/gm,"");
    assert.notEqual(h1,mto);
    const legacy = h1.replace(/^ +(?:productName|nameSource|unitSource|unitSnapshot) +String\?.*$/gm,"");
    assert.notEqual(legacy,h1);
    fs.writeFileSync(path.join(tmp,"schema.prisma"),legacy);
    run(process.execPath, [require.resolve("prisma/build/index.js"),"db","push","--skip-generate","--schema","schema.prisma"]);
    const fk = () => db.$queryRaw`SELECT conname FROM pg_constraint WHERE contype='f' ORDER BY conname`;
    const oldFK = await fk();
    const migrate = (file='histori-penjualan.sql') => execFileSync(path.join(bin,"psql"),["-X","-h","127.0.0.1","-p",String(port),
      "-U","lina_test","-d","postgres","-v","ON_ERROR_STOP=1","-f",path.join(__dirname,"../prisma/scripts",file)],
      {windowsHide:true,stdio:"pipe",env:{...process.env,PGPASSWORD:secret}});
    await db.$executeRawUnsafe('DROP TABLE "RetailShippingOrigin"');
    migrate("asal-pengiriman-retail.sql");
    migrate("asal-pengiriman-retail.sql");
    assert.equal(await db.retailShippingOrigin.count(),0);
    const oldReader = () => db.$queryRaw`SELECT id, "productId", jumlah, subtotal FROM "TransactionItem" ORDER BY id`;
    await db.$executeRaw`INSERT INTO "Product" (id,nama_produk,harga,stok,gambar,"gambarTambahan")
      VALUES (-1,'Migrasi',1,1,'https://uji.invalid/utama',ARRAY['https://uji.invalid/galeri'])`;
    await db.$executeRaw`INSERT INTO "ProductVariant" (id,"productId",name,gambar,"priceModifier","updatedAt")
      VALUES (-11,-1,'Lama','https://uji.invalid/varian',2,now())`;
    await db.$executeRaw`INSERT INTO "Transaction" (id,total_harga,metode_pembayaran) VALUES (-1,1,'Tunai')`;
    await db.$executeRaw`INSERT INTO "TransactionItem" (id,"transactionId","productId",jumlah,subtotal) VALUES (-1,-1,-1,1,1)`;
    const oldRows = await oldReader();
    migrate();
    migrate();
    assert.deepEqual(await oldReader(),oldRows);
    assert.deepEqual(await fk(),oldFK);
    await db.$executeRaw`INSERT INTO "Product" (id,nama_produk,harga,stok)
      VALUES (-2,'Migrasi nol',1,0),(-3,'Migrasi besar',1,99999)`;
    const stocks=()=>db.$queryRaw`SELECT id,stok FROM "Product" ORDER BY id`;
    const originalStocks=await stocks();
    await db.$executeRaw`INSERT INTO "StoreSetting" (id,address,footer) VALUES (1,'lama','lama')`;
    for (let i=0; i<2; i++) {
      migrate("mto.sql");
      assert.deepEqual(await stocks(),originalStocks);
      assert.deepEqual(await oldReader(),oldRows);
      assert.deepEqual(await fk(),oldFK);
      const p = await db.product.findUniqueOrThrow({where:{id:-1},select:{fulfillment:true,stok:true,mtoStatus:true}});
      assert.deepEqual([p.fulfillment,p.stok,p.mtoStatus],["LEGACY",1,null]);
      const setting=await db.storeSetting.findFirstOrThrow();
      assert.deepEqual([setting.address,setting.footer,setting.mtoMin,setting.mtoMax],["lama","lama",2,4]);
    }
    await db.$executeRaw`UPDATE "Product" SET "satuanHarga"='lusin' WHERE id=-2`;
    await db.$executeRaw`UPDATE "Product" SET "satuanHarga"='gross' WHERE id=-3`;
    await db.$executeRaw`INSERT INTO "Product" (id,nama_produk,harga,stok,"satuanHarga")
      VALUES (-4,'Migrasi asing',5300,5,'ikat')`;
    const readMaster=()=>db.$queryRaw`SELECT id,harga,stok,"satuanHarga",fulfillment,gambar,"gambarTambahan" FROM "Product" ORDER BY id`;
    const original=await readMaster();
    for(let i=0;i<2;i++){
      migrate("harga-retail.sql");
      assert.deepEqual(await readMaster(),original);
      assert.deepEqual(await oldReader(),oldRows);
      assert.equal(await db.productPrice.count(),0);
      assert.equal(await db.productUnit.count(),0);
      assert.equal((await db.transactionItem.findUniqueOrThrow({where:{id:-1}})).pcsFactor,null);
      assert.equal((await fk()).length,oldFK.length+3);
    }
    const oldVariants=await db.$queryRaw`SELECT id,"productId",name,gambar,"priceModifier" FROM "ProductVariant" ORDER BY id`;
    for(let i=0;i<2;i++){
      migrate("katalog-retail.sql");
      assert.deepEqual(await readMaster(),original);
      assert.deepEqual(await oldReader(),oldRows);
      assert.deepEqual(await db.$queryRaw`SELECT id,"productId",name,gambar,"priceModifier" FROM "ProductVariant" ORDER BY id`,oldVariants);
      const old=await db.product.findMany({where:{id:{in:[-1,-2,-3,-4]}},include:{variants:true}});
      assert.equal(old.length,4);
      for(const p of old){
        assert.equal(p.posEnabled,true);
        assert.equal(p.retailEnabled,false);
        assert.equal(p.catalogSlugLocked,false);
        assert.equal(p.catalogVersion,0);
        assert.deepEqual([p.categoryId,p.catalogSlug,p.catalogDescription,p.weightGrams,p.lengthMm,p.widthMm,p.heightMm],[null,null,null,null,null,null,null]);
        for(const v of p.variants){
          assert.equal(v.retailPublished,false);
          assert.deepEqual([v.weightGrams,v.lengthMm,v.widthMm,v.heightMm],[null,null,null,null]);
        }
      }
      assert.equal((await fk()).length,oldFK.length+4);
    }
    await assert.rejects(db.product.update({where:{id:-1},data:{weightGrams:1}}));
    await assert.rejects(db.productVariant.update({where:{id:-11},data:{weightGrams:1}}));
    await assert.rejects(db.product.update({where:{id:-1},data:{weightGrams:0,lengthMm:1,widthMm:1,heightMm:1}}));
    await assert.rejects(db.productVariant.update({where:{id:-11},data:{weightGrams:10000001,lengthMm:1,widthMm:1,heightMm:1}}));
    await db.productVariant.delete({where:{id:-11}});
    await db.product.deleteMany({where:{id:{in:[-2,-3,-4]}}});
    for(const stok of [0,1,99999]){
      const fixture=await db.product.create({data:{id:-10-stok,nama_produk:"Pembanding",stok,harga:50,
        variants:{create:[{id:-1,name:"Merah"},{id:-2,name:"Biru"}]}},include:{variants:true}});
      assert.equal(fixture.variants.length,2);
      assert.equal(fixture.fulfillment,"LEGACY");
      assert.deepEqual([fixture.posEnabled,fixture.retailEnabled,fixture.weightGrams,fixture.lengthMm,fixture.widthMm,fixture.heightMm],
        [true,false,null,null,null,null]);
      assert(fixture.variants.every(variant=>variant.retailPublished===false &&
        [variant.weightGrams,variant.lengthMm,variant.widthMm,variant.heightMm].every(value=>value===null)));
      await db.product.delete({where:{id:fixture.id}});
    }
    await db.storeSetting.delete({where:{id:1}});
    await db.$executeRaw`DELETE FROM "Transaction" WHERE id=-1`;
    await db.product.delete({where:{id:-1}});
    migrate("aturan-kemasan-retail.sql");
    migrate("aturan-kemasan-retail.sql");
    assert.equal(await db.retailPackingRule.count(),0);
    assert.equal(await db.retailQuoteBudget.count(),0);
    migrate("biaya-kemasan-retail.sql");
    migrate("biaya-kemasan-retail.sql");
    assert.equal(await db.retailPackingFeePolicy.count(),0);
    migrate("pesanan-online-retail.sql");
    migrate("pesanan-online-retail.sql");
    assert.equal(await db.onlineOrder.count(),0);
    assert.equal(await db.onlineOrderItem.count(),0);
    assert.equal(await db.onlineOrderStatusHistory.count(),0);
    migrate("pelacakan-pesanan-retail.sql");
    migrate("pelacakan-pesanan-retail.sql");
    assert.equal(await db.onlineOrderShipment.count(),0);
    migrate("voucher-retail.sql");
    migrate("voucher-retail.sql");
    assert.equal(await db.retailVoucher.count(),0);
    assert.equal(await db.retailVoucherClaim.count(),0);
    migrate("pembayaran-snap-retail.sql");
    migrate("pembayaran-snap-retail.sql");
    assert.equal(await db.retailPaymentAttempt.count(),0);
    assert.equal(await db.retailPaymentEvent.count(),0);
    assert.equal(await db.retailPaymentAnomaly.count(),0);
    migrate("refund-retail.sql");
    migrate("refund-retail.sql");
    assert.equal(await db.retailRefundRequest.count(),0);
    assert.equal(await db.retailRefundEvent.count(),0);
    migrate("email-outbox-retail.sql");
    migrate("email-outbox-retail.sql");
    assert.equal(await db.retailEmailOutbox.count(),0);
    migrate("penjualan-online-pos.sql");
    migrate("penjualan-online-pos.sql");
    migrate("rekonsiliasi-ongkir-retail.sql");
    migrate("rekonsiliasi-ongkir-retail.sql");
    assert.equal(await db.retailShippingCost.count(),0);
    assert.equal(await db.retailShippingCostEvent.count(),0);
    migrate("produksi-pemenuhan-retail.sql");
    migrate("produksi-pemenuhan-retail.sql");
    assert.equal(await db.retailItemWork.count(),0);
    assert.equal(await db.retailParcelWork.count(),0);
    migrate("unify-storefront-checkout.sql");
    migrate("unify-storefront-checkout.sql");
    assert.equal(await db.retailPackageProfile.count(),0);
    assert.match((await db.$queryRaw`SELECT column_default AS value FROM information_schema.columns
      WHERE table_name='Transaction' AND column_name='channel'`)[0].value,/LEGACY/);
    setDatabase(db);
    const hash = await bcrypt.hash(pwd, 4);
    for (const [i, role] of ["Owner","Admin","Tamu","Asing","Admin"].entries()) {
      await db.user.create({data:{username:"uji"+(i+1),fullName:"Uji "+(i+1),role,password:hash}});
    }
    await db.retailShippingSurchargePolicy.update({where:{id:1},data:{
      active:true, approvedById:1, approvedAt:new Date() }});
    console.log("PostgreSQL sementara siap");
    await suite();
    await reviewSeedCheck();
    await restoreCheck();
  } finally {
    await db.$disconnect();
    if (started) pg("pg_ctl","-D",dataDir,"-m","fast","-w","stop");
    if (path.dirname(tmp) === path.resolve(os.tmpdir()) && path.basename(tmp).startsWith("lina-api-")) {
      fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3});
    }
  }
}
main().catch(e => {
  console.error(String(e.stderr || e.stack).replaceAll(secret,"***").replaceAll(pwd,"***").slice(-1000));
  process.exitCode = 1;
});

async function reviewSeedCheck() {
  const { seed, remove, specs } = require("./retail-review-products.cjs");
  const [manualBefore, guestBefore, posBefore, retailBefore] = await Promise.all([
    request("produk?public=1"), request("produk?tamu=1", "GET", 3),
    request("produk?pos=1", "GET", 1), request("katalog-retail"),
  ]);
  const first = await seed(db);
  assert.equal(first.length, 2);
  assert.deepEqual(await seed(db), first);
  const retailAfter = await request("katalog-retail");
  for (const row of specs) {
    const product = retailAfter.find(item => item.slug === row.slug);
    assert(product && product.name === row.name);
    assert.equal(product.options.length, row.variants.length || 1);
    assert(product.options.every(option => option.available && option.price > 0));
  }
  assert.deepEqual(await request("produk?public=1"), manualBefore);
  assert.deepEqual(await request("produk?tamu=1", "GET", 3), guestBefore);
  assert.deepEqual(await request("produk?pos=1", "GET", 1), posBefore);
  await request("cart", "PUT", 3, { scope: "produk", items: [{ productId: first[0].id, quantity: 1 }] }, 409);
  const { loadRetailQuoteSnapshot } = require("./uji-akses.cjs").load("@/lib/retailQuoteServer");
  await assert.rejects(() => loadRetailQuoteSnapshot([{ productId: first[0].id, variantId: null, quantity: 1 }]),
    error => error.status === 409 && /Produk uji/.test(error.message));
  assert.deepEqual((await remove(db)).length, 2);
  assert.deepEqual(await remove(db), []);
  assert.deepEqual(await request("katalog-retail"), retailBefore);
  console.log("Dua produk review: seed idempoten, retail siap, manual/Tamu/POS terpisah, cleanup OK");
}

// Pemulihan selalu ke DB kedua pada klaster sementara yang sudah dibuktikan di main.
async function restoreCheck() {
  const local = ["-h","127.0.0.1","-p",String(port),"-U","lina_test"];
  const tool = (exe,...args) => execFileSync(path.join(bin,exe),[...local,...args],{
    cwd:tmp,stdio:"pipe",windowsHide:true,timeout:30000,env:{...process.env,PGPASSWORD:secret}
  });
  const snapshot = async client => ({
    units:await client.productUnit.findMany({orderBy:[{productId:"asc"},{code:"asc"}]}),
    rules:await client.productPrice.findMany({orderBy:{id:"asc"}}),
    audit:await client.activityLog.findMany({where:{entity:{in:["Harga Retail","Katalog Produk","Kategori Katalog"]}},orderBy:{id:"asc"}}),
    categories:await client.catalogCategory.findMany({orderBy:{id:"asc"}}),
    publicCatalog:await request("katalog-retail","GET"),
    products:await client.product.findMany({orderBy:{id:"asc"}}),
    variants:await client.productVariant.findMany({orderBy:{id:"asc"}}),
    orders:await client.orderRequestItem.findMany({orderBy:{id:"asc"}}),
    carts:await client.userCartItem.findMany({orderBy:{id:"asc"}}),
    sales:await client.transaction.findMany({orderBy:{id:"asc"},include:{
      items:{orderBy:{id:"asc"}},payments:{orderBy:{id:"asc"}}
    }}),
    fk:await client.$queryRaw`SELECT conname FROM pg_constraint WHERE contype='f' ORDER BY conname`,
    indexes:await client.$queryRaw`SELECT indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY indexname`,
    work:await client.penugasan.findMany({orderBy:{id:"asc"}}),
    report:await request("laporan","GET",1),
  });
  const t0=await snapshot(db);
  tool("pg_dump","-Fc","-f","t0.dump","postgres");
  assert(t0.units.length && t0.rules.length && t0.audit.length && t0.categories.length && t0.publicCatalog.length);
  // Simulasi penutupan jalur tulis di klaster uji, setelah pencadangan.
  const sample=t0.products.find(p=>p.barcode==="R-UJI RETAIL");
  const version=t0.units.find(u=>u.productId===sample.id && u.code==="pcs").version;
  await db.$executeRaw`ALTER TABLE "ProductPrice" ADD CONSTRAINT uji_jeda CHECK (false) NOT VALID`;
  try {
    await request("produk/[id]/harga-retail","PUT",1,{
      basis:sample.satuanHarga,version,rules:[{variantId:null,mode:"OWN",amount:9999}]
    },500,{id:String(sample.id)});
    assert.deepEqual(await db.productPrice.findMany({orderBy:{id:"asc"}}),t0.rules);
    assert.deepEqual(await db.productUnit.findMany({orderBy:[{productId:"asc"},{code:"asc"}]}),t0.units);
    assert.deepEqual(await db.activityLog.findMany({where:{entity:{in:["Harga Retail","Katalog Produk","Kategori Katalog"]}},orderBy:{id:"asc"}}),t0.audit);
  } finally {
    await db.$executeRaw`ALTER TABLE "ProductPrice" DROP CONSTRAINT uji_jeda`;
  }
  const published=t0.products.find(p=>p.barcode==="KATALOG UJI");
  await db.$executeRaw`ALTER TABLE "Product" ADD CONSTRAINT uji_jeda_katalog CHECK ("retailEnabled" = false) NOT VALID`;
  try {
    await request("produk/[id]/katalog","PUT",1,{version:published.catalogVersion,posEnabled:false},500,{id:String(published.id)});
    assert.equal((await db.product.findUniqueOrThrow({where:{id:published.id}})).posEnabled,true);
    assert.deepEqual(await request("katalog-retail"),t0.publicCatalog);
  } finally {
    await db.$executeRaw`ALTER TABLE "Product" DROP CONSTRAINT uji_jeda_katalog`;
  }
  const stopped=t0.products.find(p=>p.nama_produk==="BANDO MTO");
  await request("produk","PATCH",1,{id:stopped.id,nama_produk:stopped.nama_produk,harga:stopped.harga,mtoStatus:"UNAVAILABLE"});
  const blocked=await db.product.findUniqueOrThrow({where:{id:stopped.id}});
  assert(blocked.fulfillment==="MTO" && blocked.mtoStatus==="UNAVAILABLE" && blocked.stok===stopped.stok);
  const row=t0.sales.find(r=>r.nama_pembeli==="POS08").items[0];
  const added=await request("transaksi","POST",1,{cart:[{productId:row.productId,quantity:1,harga:5000}]},201);
  tool("createdb","pemulihan");
  tool("pg_restore","-d","pemulihan","--exit-on-error","t0.dump");
  const copy=new PrismaClient({datasourceUrl:url.replace(/postgres$/,"pemulihan")});
  try {
    setDatabase(copy);
    assert.deepEqual(await snapshot(copy),t0);
    await request("produk","DELETE",1,{id:row.productId},409);
    const restored = (await request("transaksi","GET",1)).find(r=>r.nama_pembeli==="POS08");
    assert.deepEqual(restored.items.map(r=>[r.product.nama_produk,r.subtotal]),[["Alfa",8000],["Beta",36000]]);
    const gap=await db.transaction.findMany({where:{id:{notIn:t0.sales.map(t=>t.id)}},select:{id:true}});
    assert.deepEqual(gap,[{id:added.id}]);
    console.log("H1 pg_dump/restore, FK, indeks, laporan, pembaca aman dan rekonsiliasi T0–T2 OK");
  } finally {
    setDatabase(db);
    await copy.$disconnect();
  }
}

const seen = new Set();
let checked = 0;
async function request(route, method="GET", user=0, body, expected=200, params) {
  const res = await call(route, method, user, body, params);
  const result = await res.json();
  const label = `${method} ${route} uji${user} -> ${res.status}`;
  if (process.argv.includes("--detail")) console.log(label);
  assert.equal(res.status, expected, label);
  if (res.ok) seen.add(route.split("?")[0]+" "+method);
  checked++;
  return result;
}
const get = (route,user=0,status=200) => request(route,"GET",user,undefined,status);
const post = (route,user,body,status) => request(route,"POST",user,body,status);
const patch = (route,user,body,status) => request(route,"PATCH",user,body,status);
const keys = (object,expected) => assert.deepEqual(Object.keys(object).sort(), expected.split(" ").sort());
const noFinance = body => assert.doesNotMatch(JSON.stringify(body), /"[^"]*(?:harga|price|stok|subtotal|saldo|payment|customer|label)[^"]*":/i);
async function suite() {
  const login = { username:"uji2", password:pwd };
  await post("login",0,login);
  await post("login",0,{...login,username:"uji4"},401);
  await request("login","DELETE");
  for (const role of [2,3]) {
    const profile = (await get("akun?profil=1",role));
    assert.deepEqual(profile.map(a=>a.id), [role]);
    const edit = {...profile[0],fullName:"Profil "+role};
    await patch("akun",role,{...edit,role:"Owner"},403);
    await patch("akun",role,{...edit,id:1},403);
    await patch("akun",role,{...edit,password:pwd},400);
    assert.equal((await patch("akun",role,edit)).role,role===2?"Admin":"Tamu");
    assert.equal((await get("akun",role)).length,1);
  }
  await get("akun?kasir=1",3,403);
  for(const role of [1,2]) {
    const labels = await get("akun?kasir=1",role);
    assert.equal(labels.length,3);
    labels.forEach(label => keys(label,"id fullName"));
  }
  await post("akun",1,{...login,role:"Asing"},400);
  await patch("akun",1,{id:2,role:"Asing"},400);
  assert.equal((await get("akun",1)).length,5);
  await request("akun","DELETE",1,{id:1},400);
  for(const name of ["produk?public=1&arsip=1","produk?public=1&public=1","pengaturan?tampilan=1&ringkas=1",
    "akun?profil=1&kasir=1","request-pesanan?orderan=A&status=Semua"]) await get(name,2,400);
  for(const mode of ["tampilan","ringkas"]) {
    keys(await get("pengaturan?"+mode+"=1"),mode==="tampilan"?"brand logo whatsapp":"brand whatsapp");
    assert.equal(await db.storeSetting.count(),0);
  }
  await db.storeSetting.create({data:{brand:"Uji",address:"privat",footer:"privat",receiptLogo:"privat",whatsapp:"62000000000"}});
  for(const mode of ["tampilan","ringkas"]) assert(!JSON.stringify(await get("pengaturan?"+mode+"=1")).includes("privat"));
  assert.equal((await get("pengaturan",2)).footer,"privat");
  const barang = {nama_produk:"Bando",harga:13000,stok:9876,barcode:"K001"};
  const {id} = await post("produk",2,barang,201);
  const lain = await post("produk",1,{...barang,nama_produk:"Produk Uji",barcode:"K002"},201);
  const variants = "produk/[id]/variants";
  const variant = await post(variants,2,{name:"Merah",price:15000},201);
  await patch(variants,1,{id:variant.id,variantId:variant.id,name:"Merah",price:16000});
  const umum = {id,nama_produk:"Bando Baru",stok:9876};
  for(const field of ["harga","satuanHarga","barcode","variants"]) await patch("produk",2,{...umum,[field]:123},403);
  assert.equal((await db.product.findUnique({where:{id}})).nama_produk.toLowerCase(),"bando");
  const edited = await patch("produk",2,umum);
  assert.equal(edited.barcode,barang.barcode);
  assert.equal(edited.harga,barang.harga);
  await patch("produk",2,{id:lain.id,action:"arsipkan"});
  await get("produk?arsip=1",3,403);
  await get("produk?tamu=1",0,401);
  for(const role of [0,3]) {
    const list = await get(role?"produk?tamu=1":"produk?public=1",role);
    assert.equal(list.length,1);
    noFinance(list);
    assert.equal(list[0].tersedia,true);
    keys(list[0].variants[0],"id name gambar");
    assert.equal(list[0].barcode,role?barang.barcode:undefined);
  }
  await patch("produk",2,{id:lain.id,action:"batalkanArsip"});
  const wholesale = await post("produk",1,{nama_produk:"Grosir",barcode:"G001",satuanHarga:"gross",harga:216000,stok:99999},201);
  const units = ["pcs","lusin","setengah_gross","gross"];
  const lines = units.map((satuanPesan,i)=>({productId:wholesale.id,satuanPesan,quantity:[5,2,3,1][i],label:" a "}));
  lines.push({...lines[1],quantity:1,label:"B"});
  await request("cart","PUT",5,{scope:"pos",items:lines});
  const recovered = (await get("cart?scope=pos",5)).items;
  assert.deepEqual(recovered.map(i=>i.harga*i.quantity),[7500,36000,324000,216000,18000]);
  assert.equal(new Set(recovered.map(i=>i.id)).size,5);
  assert.deepEqual(recovered.map(i=>i.label),["A","A","A","A","B"]);
  await request("cart","DELETE",5,{scope:"pos"});
  await patch("produk",2,{id:wholesale.id,action:"arsipkan"});
  const guest = {scope:"produk",items:[{productId:lain.id,quantity:2}]};
  const pos = {...guest,scope:"pos",customerName:"Uji POS",items:[{productId:id,variantId:variant.id,quantity:3,hargaBase:12000,hargaBaseAsli:16000}]};
  await db.userCart.create({data:{userId:3,scope:"produk",customerName:"privat",items:{create:{...guest.items[0],priceOverride:9000,label:"privat"}}}});
  noFinance(await get("cart?scope=produk",3));
  noFinance(await request("cart","PUT",3,guest));
  for(const method of ["GET","PUT","DELETE"]) {
    for(const [scope,status] of [["pos",403],["asing",400]]) {
      await request(method==="GET"?"cart?scope="+scope:"cart",method,3,method==="GET"?undefined:{scope},status);
    }
  }
  await get("cart?scope=produk&scope=pos",3,400);
  const excessive = [{ productId:lain.id, quantity:99999 }];
  const fail = await request("cart","PUT",3,{...guest,items:excessive},400);
  assert(!JSON.stringify(fail).includes("9876"));
  await request("cart","PUT",3,{...guest,items:pos.items},400);
  assert.equal((await get("cart?scope=produk",3)).items[0].quantity,2);
  await request("cart","PUT",2,guest);
  assert.equal((await request("cart","PUT",2,pos)).items[0].harga,12000);
  assert.equal((await get("cart?scope=pos",5)).items.length,0);
  await request("cart","DELETE",5,{userId:2,scope:"pos"},400);
  await request("cart","DELETE",2,{scope:"produk"});
  assert.equal((await get("cart?scope=produk",2)).items.length,0);
  assert.equal((await get("cart?scope=pos",2)).items.length,1);
  console.log("Akun, katalog, pengaturan, cart dan harga OK");
  const secondOwner = await post("akun",1,{username:"owner2",password:pwd,role:"Owner",fullName:"Owner Uji"},201);
  await request("akun","DELETE",secondOwner.id,{id:1},403);
  await patch("akun",secondOwner.id,{id:1,role:"Admin"},403);
  const route = "request-pesanan";
  const phone = "08000000000";
  const order = {customerName:"Simulasi",phone,items:guest.items};
  const submit = async () => {
    const created = await post(route,0,order,201);
    keys(created,"code status");
    return db.orderRequest.findUnique({where:{code:created.code},include:{items:true}});
  };
  const summary = async o => {
    const value = await get(route+"?orderan="+o.code);
    noFinance(value);
    assert.doesNotMatch(JSON.stringify(value),/phone|rejection|transaction|trxNumber|privat/i);
    return value;
  };
  const verify = (o,status=200) => post(route,0,{action:"verify",code:o.code,phone},status);
  const decision = (o,action="accept") => ({
    id:o.id, updatedAt:o.updatedAt.toISOString(), action,
    ...(action==="reject"?{rejectionReason:"privat"}:{prices:o.items.map(i=>({itemId:i.id,unitPrice:7000}))}),
  });
  const revise = o => ({code:o.code,updatedAt:o.updatedAt.toISOString(),phone,items:[{productId:lain.id,quantity:4}]});
  const zero = await post("produk",1,{nama_produk:"Nol",barcode:"G002",harga:13000,stok:0},201);
  const unavailable = (await get("produk?public=1")).find(p=>p.id===zero.id);
  assert.equal(unavailable.tersedia,false);
  await post(route,0,{...order,items:[{productId:zero.id,quantity:1}]},400);
  await patch("produk",2,{id:zero.id,action:"arsipkan"});
  const original = await submit();
  const notifications = await db.notification.findMany({where:{statusPengiriman:"Request Pesanan"}});
  assert.deepEqual(notifications.map(n=>n.targetRole).sort(),["Admin","Owner"]);
  assert(notifications.every(n=>n.senderRole==="Tamu"));
  assert.equal((await summary(original)).status,"Menunggu");
  noFinance(await verify(original));
  const wrong = {...revise(original),phone:"08000000001"};
  await request(route,"PUT",0,{code:original.code,items:guest.items},400);
  await request(route,"PUT",0,wrong,404);
  await request(route,"PUT",0,revise(original));
  await patch(route,2,decision(original),409);
  const revised = await db.orderRequest.findUnique({where:{id:original.id},include:{items:true}});
  assert.equal(revised.items[0].unitSnapshot,"pcs");
  assert.equal(revised.totalPrice,52000);
  assert.equal(revised.items.length,1);
  const rejected = await patch(route,2,decision(revised,"reject"));
  assert.notEqual(rejected.phone,phone);
  assert.equal((await summary(revised)).status,"Ditolak");
  noFinance(await verify(revised));
  await request(route,"PUT",0,revise(revised),409);
  const stale = await submit();
  const startStock = (await db.product.findUnique({where:{id:lain.id}})).stok;
  const races = await Promise.all([call(route,"PUT",0,revise(stale)),call(route,"PATCH",2,decision(stale))]);
  assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
  const winner = await db.orderRequest.findUnique({where:{id:stale.id},include:{items:true}});
  const sold = winner.status==="Diterima";
  assert.equal(winner.items[0].quantity,sold?2:4);
  assert.equal(winner.totalPrice,sold?14000:52000);
  assert.equal(await db.transaction.count(),sold?1:0);
  if (sold) assert.equal((await db.transaction.findUniqueOrThrow({where:{id:winner.transactionId}})).channel,"MANUAL");
  assert.equal((await db.product.findUnique({where:{id:lain.id}})).stok,startStock-(sold?2:0));
  const pending = await submit();
  assert.equal(pending.items[0].unitSnapshot,"pcs");
  await db.product.update({where:{id:lain.id},data:{nama_produk:"Nama setelah ditinjau"}});
  const responses = await Promise.all([2,5].map(user=>call(route,"PATCH",user,decision(pending))));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const accepted = await responses.find(r=>r.ok).json();
  assert(!JSON.stringify(accepted).includes(phone));
  assert.equal(await db.transaction.count(),sold?2:1);
  assert.equal((await summary(pending)).status,"Diterima");
  const final = await verify(pending);
  assert.equal(final.totalPrice,14000);
  assert.equal(final.items[0].unitPrice,7000);
  const tracking = {action:"track",trx:"TRX-"+final.trxNumber,phone};
  const tracked = await post(route,0,tracking);
  noFinance(tracked);
  assert(!JSON.stringify(tracked).includes(phone));
  const failure = await post(route,0,{...tracking,phone:wrong.phone},404);
  assert.deepEqual(await post(route,0,{...tracking,trx:"99999"},404),failure);
  await verify(pending,429);
  await get(route+"?trx=1&phone=0",0,400);
  await post(route,0,{...order,trx:"1"},400);
  await post(route,0,{...order,action:"verify"},400);
  await post(route,0,{...order,action:"create",items:excessive},400).then(r=>assert(!JSON.stringify(r).includes("9876")));
  assert.equal(await db.orderRequest.count(),3);
  console.log("Ringkasan, verifikasi, revisi, dua balapan, harga final, pelacakan dan batas percobaan OK");

  const tid = accepted.transaction.id;
  const privateCheck = value => assert(!JSON.stringify(value).includes(phone));
  for (const name of [route,"transaksi","status-pesanan"]) {
    privateCheck(await get(name,2));
    assert(JSON.stringify(await get(name,1)).includes(phone),name);
  }
  const line = await db.transactionItem.findFirst({where:{transactionId:tid}});
  assert.deepEqual([line.productName,line.nameSource,line.satuanHarga,line.unitSource,line.basePrice,line.subtotal],
    [pending.items[0].productName,"request","pcs","request",7000,14000]);
  assert.doesNotMatch(JSON.stringify(final),/unitSnapshot|nameSource|unitSource/);
  await db.product.update({where:{id:lain.id},data:{nama_produk:lain.nama_produk}});
  assert((await patch("packing",2,{transactionItemId:line.id,checked:true})).packed);
  privateCheck(await patch("status-pesanan",2,{id:tid,status:"Siap Dikirim"}));
  privateCheck(await patch("transaksi",2,{id:tid,status_pengiriman:"Dikirim"}));
  await patch("transaksi",2,{id:tid,nama_pembeli:"ubah"},403);
  await post("pembayaran",2,{transactionId:tid,nominal:14000,metode:"Tunai"},201);
  assert.equal((await db.transaction.findUnique({where:{id:tid}})).status,"Paid");
  const notif = "notifikasi";
  await get(notif+"?role=Owner",2,403);
  await post(notif,2,{transactionId:tid,statusPengiriman:"Diproses",senderRole:"Owner"},403);
  await post(notif,2,{transactionId:tid,statusPengiriman:"Dikirim",senderRole:"Owner",senderName:"palsu"});
  const inbox = await get(notif,2);
  assert(inbox.every(n=>n.targetRole==="Admin"));
  assert.equal(inbox[0].senderRole,"Admin");
  assert.equal(inbox[0].senderName,"Profil 2");
  const a = inbox[0].id, b = (await get(notif,1))[0].id;
  for (const method of ["PATCH","DELETE"]) {
    for(const body of [{id:b},{ids:[a,b]},{role:"Owner",id:a}]) await request(notif,method,2,body,403);
  }
  assert((await get(notif,2)).some(n=>n.id===a && !n.isRead));
  await patch(notif,2,{id:a});
  assert((await get(notif,2))[0].isRead);
  await patch(notif,2,{ids:[a,inbox[1].id],isRead:false});
  await patch(notif,2,{readAll:true});
  assert((await get(notif,2)).every(n=>n.isRead));
  await request(notif,"DELETE",2,{id:a});
  await request(notif,"DELETE",2,{deleteAll:true});
  assert.equal((await get(notif,2)).length,0);
  assert((await get(notif,1)).every(n=>!n.isRead));
  privateCheck(await get("log-aktivitas",2));
  console.log("Pemisahan notifikasi, kontak, pengiriman manual dan pelunasan OK");
  const del = (route,user,body,params) => request(route,"DELETE",user,body,200,params);
  const param = id => ({id:String(id)});
  const admin = 2;
  const kasir = { cart:[{productId:id,variantId:variant.id,variantName:"Merah",label:"ABC",harga:12000,quantity:3,satuanPesan:"pcs"}],
    metode_pembayaran:"Belum Bayar",nama_pembeli:"TOKO UJI",nama_kasir:"Uji 1",actorId:1,actorRole:"Owner" };
  const sale = await post("transaksi",admin,kasir,201);
  assert.equal(sale.total_harga,36000);
  assert.equal(sale.items[0].label,"ABC");
  assert.equal(sale.items[0].variantName,"Merah");
  assert(sale.notifications.every(n=>n.targetRole==="Admin" && n.senderName==="Profil 2"));
  assert.equal((await get("log-aktivitas",2))[0].actorId,2);
  const price = {customerName:"TOKO UJI",productId:id,variantId:variant.id,price:12000};
  await post("harga-pelanggan",2,price);
  assert((await get("harga-pelanggan?customerName=TOKO%20UJI",2)).some(v=>v.price===12000 && v.variantId===variant.id));
  await del("harga-pelanggan",2,price);
  const c = await post("pelanggan",2,{name:"UJI LEPAS"},201);
  await patch("pelanggan",2,{id:c.id,name:"UJI BARU"});
  await del("pelanggan",2,{id:c.id});
  const expense = await post("pengeluaran",2,{nominal:3000,kategori:"Bahan Baku"},201);
  await request("pengeluaran/[id]","PATCH",2,{nominal:4000},200,param(expense.id));
  await del("pengeluaran/[id]",2,{},param(expense.id));

  const itemId = sale.items[0].id;
  const group = await post("kelompok",2,{nama:"Grup"},201);
  await patch("kelompok",2,{id:group.id,nama:"Grup B"});
  await del("kelompok?id="+group.id,2);
  const worker = await post("pengrajin",2,{nama:"Pengrajin",satuanTarif:"pcs"},201);
  await patch("pengrajin/[id]",2,{nama:"Pengrajin Uji"});
  const tariff = "pengrajin/[id]/tarif";
  await request(tariff,"PUT",2,{productId:id,tarif:1000});
  const assignment = await post("penugasan",2,{pengrajinId:worker.id,transactionItemId:itemId,jumlahDitugaskan:3},201);
  await patch("penugasan/[id]",2,{catatan:"simulasi"});
  const verifyJobs = async () => {
    const capture = () => Promise.all(["transactionItem","penugasan","setoran","penarikan","expense","payment","pengrajin"]
      .map(table=>db[table].findMany({orderBy:{id:"asc"}})));
    const state = await capture();
    await request("produk","DELETE",1,{id},409);
    await patch("produk",2,{id,action:"arsipkan"});
    await request("produk/[id]","DELETE",1,{},409,param(id));
    await patch("produk",2,{id,action:"batalkanArsip"});
    assert.deepEqual(await capture(),state);
  };
  await verifyJobs();
  await post("setoran",2,{penugasanId:assignment.id,jumlah:3},201);
  const withdrawal = await post("penarikan",2,{pengrajinId:worker.id,nominal:1},201);
  await verifyJobs();
  const queries = {penugasan:"?transactionItemId="+itemId, pembayaran:"?transactionId="+tid,penarikan:"?pengrajinId="+worker.id};
  for(const [key, level] of rules) {
    const [name,method] = key.split(" ");
    if (method!=="GET" || ["cart","akun","email-retail/cron"].includes(name)) continue;
    for(const role of level==="owner"?[1]:[1,2]) await get(name+(queries[name]||""),role);
  }
  const wibBoundary = await db.transaction.create({data:{tanggal:new Date("2026-12-29T17:30:00Z"),
    total_harga:1234,metode_pembayaran:"Tunai",status:"Paid",channel:"POS"}});
  const wibSales=await get("transaksi?startDate=2026-12-30&endDate=2026-12-30",1);
  assert(wibSales.some(row=>row.id===wibBoundary.id));
  assert(!(await get("transaksi?startDate=2026-12-29&endDate=2026-12-29",1)).some(row=>row.id===wibBoundary.id));
  assert((await get("dashboard?date=2026-12-30",1)).totalTransaksi>=1);
  await request("transaksi?startDate=2026-02-31&endDate=2026-02-31","GET",1,null,400);
  await request("dashboard?date=2026-02-31","GET",1,null,400);
  await request("laporan?date=2026-02-31","GET",1,null,400);
  await db.transaction.delete({where:{id:wibBoundary.id}});
  await del("penarikan/[id]",2,{},param(withdrawal.penarikan.id));
  await del("setoran/[id]",2,{});
  await del("penugasan/[id]",2,{});
  await del(tariff+"?productId="+id,2);
  await del("pengrajin/[id]",2,{});
  await post("piutang/lunas-massal",2,{transactionIds:[sale.id],metode:"Tunai"});
  const payment = await db.payment.findFirst({where:{transactionId:sale.id}});
  await del("pembayaran/[id]",2,{},param(payment.id));
  await post("pengaturan",1,{brand:"Uji"});
  await del("log-aktivitas",1,{id:1});
  await del("akun",1,{id:secondOwner.id});
  // Penghapusan hanya atas objek uji terpisah tanpa relasi histori.
  for (const path of ["produk","produk/[id]"]) {
    const free = await post("produk",1,{...barang,barcode:"LEPAS"},201);
    await del(path,1,{id:free.id},param(free.id));
  }
  const freeVariant = await post(variants,2,{name:"Lepas",price:1000},201);
  await del(variants,1,{variantId:freeVariant.id});
  const empty = {...kasir,cart:[{productId:lain.id,harga:5000,quantity:1}]};
  const scratch = await post("transaksi",1,empty,201);
  await del("transaksi",1,{id:scratch.id});
  const scratch2 = await post("transaksi",1,empty,201);
  await post("transaksi/bulk-delete",1,{ids:[scratch2.id]});
  assert.equal(await db.transaction.count({where:{id:{in:[scratch.id,scratch2.id]}}}),0);
  console.log("Operasi kasir, audit, pengrajin, upah, laporan dan koreksi OK");
  console.log(checked,"pemeriksaan status sebelum rangkaian histori dan harga");
  const concurrent=await require("./uji-histori.cjs")({db,call,request,assert});
  await require("./uji-mto.cjs")({db,call,request,assert,concurrent});
  await require("./uji-harga-retail.cjs")({db,call,request,assert,concurrent});
  await require("./uji-katalog-retail.cjs")({db,call,request,assert,concurrent});
  await require("./uji-asal-pengiriman-api.cjs")({db,call,get,post,patch,assert});
  await require("./uji-aturan-kemasan-api.cjs")({db,call,get,post,patch,request,assert});
  await require("./uji-biaya-kemasan-api.cjs")({db,request,assert});
  const retailOrder = await require("./uji-checkout-retail-api.cjs")({db,request,call,assert});
  await require("./uji-pelacakan-retail-api.cjs")({db,request,assert,retailOrder});
  const vouchers = await require("./uji-voucher-retail-api.cjs")({db,request,assert});
  const voucherOrder = await require("./uji-voucher-checkout-api.cjs")({db,request,call,assert,checkoutBody:retailOrder.checkoutBody,vouchers});
  await require("./uji-pembayaran-retail-api.cjs")({db,request,call,assert,paymentOrder:retailOrder.paymentOrder,
    voucherOrder:voucherOrder.shippingOrder});
  await require("./uji-pembayaran-status-api.cjs")({db,request,call,assert,paymentOrder:retailOrder.paymentOrder,
    voucherOrder:voucherOrder.shippingOrder,goodsOrder:voucherOrder.goodsOrder});
  await require("./uji-refund-retail-api.cjs")({db,request,call,assert,paymentOrder:retailOrder.paymentOrder});
  await require("./uji-email-outbox-api.cjs")({db,assert,retailOrder,request});
  const policy = await get("kebijakan-ongkir-retail",1);
  await request("kebijakan-ongkir-retail","PUT",1,{
    version:policy.version,percentage:100,active:false });
  const profileInput = { name:"Profil uji integrasi",scope:"STANDARD",categoryId:null,
    productId:null,variantId:null,maxPieces:3,weightGrams:1000,lengthMm:300,
    widthMm:200,heightMm:100,active:true };
  const profile = await request("profil-paket-retail","POST",1,profileInput,201);
  await patch("profil-paket-retail",1,{...profileInput,id:profile.id,version:profile.version,active:false});
  const missing = [...rules.keys()].filter(k=>!seen.has(k) && !k.startsWith("upload/") && k!=="email-retail/cron GET");
  assert.deepEqual(missing,[]);
  console.log(checked,"pemeriksaan status,",rules.size-2,"operasi berhasil dengan PostgreSQL");
  if (process.argv.includes("--browser")) await browserChecks({phone,code:pending.code,trx:tracking.trx,saleId:sale.id});
}

// Jalankan setelah build lokal. Playwright bersifat opsional, tanpa mengubah dependensi aplikasi.
async function browserChecks({phone,code,trx,saleId}) {
  const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
  const host = "127.0.0.1";
  const baseURL = "http://"+host+":"+(port-10000);
  const server = require("node:child_process").spawn(process.execPath,
    [require.resolve("next/dist/bin/next"),"start","-H",host,"-p",String(port-10000)],
    {cwd:path.join(__dirname,".."),stdio:"ignore",windowsHide:true,env:{...process.env,
      NEXT_TELEMETRY_DISABLED:"1",RETAIL_CHECKOUT_ENABLED:"true",RETAIL_PAYMENTS_ENABLED:"true",
      MIDTRANS_ENVIRONMENT:"sandbox",MIDTRANS_SERVER_KEY:"SB-Mid-test-secret-only",
      MIDTRANS_MERCHANT_ID:"merchant_uji"}});
  let browser;
  try {
    browser = await chromium.launch({headless:true,
      ...(process.env.PLAYWRIGHT_CHANNEL ? {channel:process.env.PLAYWRIGHT_CHANNEL} : {})});
    const context = await browser.newContext({baseURL,serviceWorkers:"block",viewport:{width:1440,height:900}});
    const page = await context.newPage();
    await context.route("**/*", route=>route.request().url().startsWith(baseURL+"/") ? route.continue() : route.abort());
    page.setDefaultTimeout(6500);
    const urls = [], errors = [];
    page.on("request",r=>urls.push(r.url()));
    page.on("pageerror",e=>errors.push(e.name));
    await page.addInitScript(()=>{window.print=()=>{};window.__originalOpen=window.open.bind(window);
      window.open=url=>{window.intercepted=url;};});
    for(let i=0;i<50;i++){
      if(await fetch(baseURL+"/api/produk?public=1").then(r=>r.ok).catch(()=>false)) break;
      await new Promise(done=>setTimeout(done,200));
    }
    const login = async user => {
      await page.goto("/login");
      await page.locator('input[type=text]').fill("uji"+user);
      await page.locator('input[type=password]').fill(pwd);
      await page.locator('button[type=submit]').click();
      await page.waitForURL(user===3?"**/produk":"**/pilih-area");
      if (user !== 3) {
        await page.getByRole("link", { name: /Kasir/ }).first().click();
        await page.waitForURL("**/kasir/dashboard");
      }
    };
    const visible = value => page.getByText(value).first().waitFor();
    const submit = () => page.locator('button[type=submit]').click();
    const mobile=await context.newPage();
    mobile.setDefaultTimeout(6000);
    mobile.on("pageerror",e=>errors.push(e.name));
    await mobile.setViewportSize({width:390,height:844});
    await mobile.goto("/");
    await mobile.getByTitle("Aktifkan mode pesan").click();
    const openCart=()=>mobile.getByText("Lihat Pesanan",{exact:true}).click();
    for(const n of [1,12,13,24,25,99,100,7200]){
      await mobile.locator('input[placeholder="Cari produk..."]:visible').fill("BANDO MTO");
      await mobile.locator("article").filter({hasText:"BANDO MTO"}).first().click();
      await mobile.getByLabel("Jumlah pesanan").fill(String(n));
      await mobile.getByText("Masukkan Keranjang",{exact:true}).click();
      await openCart();
      await mobile.reload();
      await openCart();
      await mobile.locator("li").filter({hasText:"BANDO MTO"}).getByText(String(n),{exact:true}).waitFor();
      assert.equal(await mobile.getByText(/Setujui perubahan/).count(),0);
      if(n!==7200) {
        await mobile.evaluate(()=>localStorage.removeItem("lina_katalog_keranjang"));
        await mobile.reload();
      }
    }
    const bando=await db.product.findFirstOrThrow({where:{nama_produk:"BANDO MTO"}});
    await db.product.update({where:{id:bando.id},data:{mtoMin:5,mtoMax:8}});
    await mobile.reload();
    await openCart();
    await mobile.getByText(/Setujui perubahan.*5–8/).click();
    await db.product.update({where:{id:bando.id},data:{mtoMin:null,mtoMax:null}});
    await mobile.evaluate(()=>localStorage.clear());
    await mobile.close();
    console.log("Browser MTO ponsel, delapan jumlah, reload dan persetujuan waktu baru OK");
    const fresh = await db.product.findFirst({where:{barcode:"K002"}});
    const created = await context.request.post("/api/request-pesanan",{data:{
      customerName:"Browser Uji",phone,action:"create",items:[{productId:fresh.id,quantity:1}]
    }});
    assert.equal(created.status(),201);
    const editedCode = (await created.json()).code;
    await page.goto("/orderan");
    await page.getByPlaceholder("K7QMD4XP").fill(editedCode);
    await submit();
    await page.getByText("Ubah Orderan Ini").click();
    await page.getByText("Lihat Pesanan").click();
    await page.getByText("Lanjut Verifikasi").click();
    await page.locator('input[type=tel]').fill(phone);
    await page.getByText("Simpan Perubahan").click();
    await visible("Perubahanmu tersimpan!");
    assert(!await page.evaluate(p=>JSON.stringify([localStorage,sessionStorage]).includes(p),phone));
    await login(2);
    for(const type of ["struk","surat-jalan"]) {
      await page.goto("/struk/"+saleId+"?type="+type);
      await visible(/Merah.*ABC/i);
    }
    await page.goto("/orderan");
    await page.getByPlaceholder("K7QMD4XP").fill(code);
    await submit();
    await visible("Diterima");
    assert(!(await page.locator("body").innerText()).includes("14.000"));
    const input = page.locator('input[type=tel]');
    await input.fill("08000000001");
    await submit();
    await visible("Data pesanan tidak cocok.");
    await input.fill(phone);
    const result = page.waitForResponse(r=>r.url().endsWith("/api/request-pesanan"));
    await submit();
    assert.match((await result).headers()["cache-control"],/no-store/);
    await visible(/14.000/);
    await page.goto("/lacak");
    await page.getByRole("button",{name:"Permintaan lama"}).click();
    await page.getByPlaceholder("TRX-0207").fill(trx);
    await input.fill(phone);
    await submit();
    await visible("Kode Pesanan");
    assert(!(await page.locator("body").innerText()).includes("14.000"));
    assert(!urls.some(u=>u.includes(phone)||u.includes("phone=")));
    assert(!await page.evaluate(p=>JSON.stringify([localStorage,sessionStorage]).includes(p),phone));
    assert.equal(await page.evaluate(async()=> (await fetch("/api/dashboard")).status),200);
    console.log("Browser: nota, label, surat jalan, verifikasi dan lacak OK");
    await page.goto("/penjualan");
    let release;
    const paused = new Promise(resolve => { release = resolve; });
    await page.route("**/api/akun?kasir=1", async route=>{
      await paused;
      await route.continue();
    });
    await page.getByRole("button",{name:"Manual",exact:true}).first().click();
    const buyer = page.getByPlaceholder("Nama pelanggan",{exact:true});
    await buyer.fill("DRAF");
    release();
    const picker = page.locator("select").filter({hasText:"Pilih kasir"});
    await picker.selectOption({label:"Uji 1"});
    assert.equal(await buyer.inputValue(),"DRAF");
    assert.equal(await picker.inputValue(),"Uji 1");
    assert.equal(await picker.locator("option").count(),4);
    await page.goto("/pos");
    await visible("Uji POS");
    const searchPos=page.getByPlaceholder("Ketik atau scan barcode...");
    await searchPos.fill("BANDO MTO");
    for(let i=0;i<2;i++) {
      await page.locator("article").filter({hasText:"BANDO MTO"}).first().click();
      await page.getByText("Tambah ke Keranjang",{exact:true}).click();
    }
    const qty=page.getByLabel("Jumlah",{exact:true}).last();
    assert.equal(await qty.inputValue(),"2");
    const sync=page.waitForResponse(r=>r.url().endsWith("/api/cart") && r.request().method()==="PUT" &&
      r.request().postDataJSON().items.some(i=>i.quantity===7200));
    await qty.fill("7200");
    await qty.press("Enter");
    assert((await sync).ok());
    await page.reload();
    await page.locator('input[aria-label="Jumlah"][value="7200"]').first().waitFor();
    console.log("Browser MTO POS, tambah ulang, jumlah 7200 dan reload OK");
    const changeBuyer=async(name)=>{
      await page.getByTitle("Klik untuk ubah nama pelanggan").first().click();
      const lookup=page.waitForResponse(r=>r.url().includes("/api/harga-pelanggan?"));
      await page.getByPlaceholder("Nama pelanggan",{exact:true}).fill(name);
      await page.getByTitle("Simpan nama").click();
      assert((await lookup).ok());
    };
    for(const [index,name] of ["UJI BIASA","UJI DASAR","UJI MERAH"].entries()){
      await changeBuyer(name);
      await searchPos.fill("UJI PATOKAN");
      await page.locator("article").filter({hasText:"UJI PATOKAN"}).first().click();
      await page.getByPlaceholder("Contoh AMN / SMT").fill("K"+index);
      await page.getByLabel("Tambah Koral ke keranjang").click();
      await qty.fill("2");
      await qty.press("Enter");
      await page.getByText(["Rp 10.000","Rp 9.000","Rp 8.400"][index],{exact:true}).first().waitFor();
    }
    await page.getByTitle("Sesuaikan harga & kode pelanggan").last().click();
    await page.locator('input[type=number][inputmode=numeric]:visible').last().fill("4100");
    await page.getByLabel(/Ingat harga ini/).check();
    const remembered=page.waitForResponse(r=>r.url().endsWith("/api/harga-pelanggan") && r.request().method()==="POST");
    const updated=page.waitForResponse(r=>r.url().endsWith("/api/cart") && r.request().method()==="PUT" &&
      r.request().postDataJSON().items.some(i=>i.hargaBase===4100));
    await page.getByText("Simpan Perubahan",{exact:true}).click();
    assert((await remembered).ok());
    assert((await updated).ok());
    await page.reload();
    await page.getByText("Rp 8.200",{exact:true}).first().waitFor();
    const savedPrices=await db.customerPrice.findMany({where:{customerName:"UJI MERAH"}});
    assert.deepEqual(savedPrices.map(row=>[row.variantId,row.price]),[[0,4100]]);
    console.log("Browser POS patokan, pergantian pelanggan, label, negosiasi dan muat ulang OK");
    await page.locator("button:visible").filter({hasText:"Profil 2"}).first().click();
    await page.getByText("Logout").first().click();
    await page.waitForURL("**/login");
    assert.equal(await page.evaluate(async()=> (await fetch("/api/dashboard")).status),401);
    assert(!await page.evaluate(()=>localStorage.getItem("lina-cart-storage")||sessionStorage.getItem("user_lina")));
    await login(3);
    const saved = page.waitForResponse(r=>r.url().endsWith("/api/cart") && r.request().method()==="PUT");
    await page.getByText("Masukkan Keranjang").first().click();
    assert((await saved).ok());
    await page.reload();
    await page.getByTitle("Buka keranjang").filter({hasText:"3"}).first().click();
    await page.getByText("Tanya & Pesan Lewat WhatsApp").click();
    assert(await page.evaluate(()=>decodeURIComponent(window.intercepted).includes("Jumlah:")));
    const writes = await db.userCartItem.count({where:{cart:{userId:3}}});
    await page.route("**/api/cart?*",r=>r.fulfill({status:500,json:{error:"simulasi"}}));
    await page.reload();
    await visible(/Keranjang gagal dimuat/);
    await page.waitForTimeout(500);
    assert.equal(await db.userCartItem.count({where:{cart:{userId:3}}}),writes);
    await page.unroute("**/api/cart?*");
    await context.clearCookies();
    await page.reload();
    await page.waitForURL("**/login");
    await login(2);
    const h1 = await db.transaction.findFirst({where:{nama_pembeli:"POS08"}});
    for(const type of ["struk","surat-jalan"]){
      await page.goto("/struk/"+h1.id+"?type="+type);
      await visible(/Beta.*Merah.*AB/i);
      const body=await page.locator("body").innerText();
      assert.match(body,/Alfa/i);
      assert.doesNotMatch(body,/Baru|Biru/i);
      if(type==="struk") for(const price of ["8.000","36.000","44.000"]) assert(body.includes(price),body);
      else assert.doesNotMatch(body,/8\.000|36\.000|44\.000/);
    }
    const retailSale=await db.transaction.findFirstOrThrow({where:{nama_pembeli:"POS RETAIL"}});
    await page.goto("/struk/"+retailSale.id+"?type=struk");
    await visible(/69.999/);
    await visible(/1½ Gross/i);
    const selectProduct = async () => {
      await page.goto("/produk");
      await page.getByPlaceholder("Cari nama atau barcode...").first().fill("ALFA BARU");
      await page.locator("tr:visible").filter({hasText:"ALFA BARU"}).getByTitle("Arsipkan Produk").waitFor();
    };
    await selectProduct();
    assert.equal(await page.getByTitle("Hapus Produk").count(),0);
    assert.equal(await page.getByText("Harga retail",{exact:true}).count(),0);
    await context.clearCookies();
    await page.reload();
    await page.waitForURL("**/login");
    await login(1);
    const feeApi = "**/api/biaya-kemasan-retail";
    await page.route(feeApi, route => route.request().method()==="GET" ?
      route.fulfill({status:500,contentType:"application/json",body:'{"error":"uji"}'}) : route.continue());
    await page.goto("/biaya-kemasan-retail");
    await page.getByRole("heading",{name:"Biaya packing retail"}).waitFor();
    await page.getByRole("button",{name:"Gagal memuat. Coba lagi"}).waitFor();
    await page.unroute(feeApi);
    await page.route(feeApi, route => route.request().method()==="GET" ?
      route.fulfill({status:200,contentType:"application/json",body:'{"policy":null}'}) : route.continue());
    await page.reload();
    await page.getByText(/Belum ada kebijakan/).waitFor();
    await page.unroute(feeApi);
    await page.reload();
    try { await page.getByText("Versi 2 · Nonaktif").waitFor({timeout:15000}); }
    catch (error) {
      const feeResponse=await context.request.get("/api/biaya-kemasan-retail");
      console.error("Status kebijakan packing di browser:",await page.locator("main").innerText(),
        "API:",feeResponse.status(),await feeResponse.text());
      throw error;
    }
    await page.getByLabel("Dasar perhitungan").selectOption("PARCEL");
    await page.getByLabel("Batas total per order (Rp2.000–Rp10.000)").fill("4000");
    await page.getByLabel("Biaya tingkat (Rp)").first().fill("3500");
    await page.getByLabel("Aktifkan kebijakan").check();
    await page.getByRole("button",{name:"Simpan kebijakan"}).click();
    await page.getByText("Kebijakan biaya packing tersimpan.").waitFor();
    await page.getByLabel("Pratinjau jumlah pcs per paket (pisahkan dengan koma)").fill("1,13");
    await page.getByText(/Biaya packing: Rp4\.000/).waitFor();
    await page.reload();
    await page.getByText("Versi 3 · Aktif").waitFor();
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await page.setViewportSize({width:1440,height:900});
    await page.goto("/aturan-kemasan-retail");
    await page.getByRole("heading",{name:"Aturan kemasan retail"}).waitFor();
    await page.getByRole("heading",{name:"Aturan tersimpan"}).waitFor();
    await page.locator("main select").first().selectOption({label:"ALFA BARU"});
    await page.getByLabel("Maksimum pcs per paket").fill("2");
    await page.getByLabel("Berat kemasan (gram)").fill("30");
    await page.getByLabel("Panjang luar (cm)").fill("25");
    await page.getByLabel("Lebar luar (cm)").fill("18");
    await page.getByLabel("Tinggi luar (cm)").fill("10");
    await page.getByRole("button",{name:"Simpan aturan"}).click();
    await page.getByText("Aturan kemasan tersimpan.").waitFor();
    await page.locator("article").filter({hasText:"ALFA BARU"}).getByRole("button",{name:"Ubah"}).click();
    await page.getByLabel("Aturan aktif").uncheck();
    await page.getByRole("button",{name:"Simpan aturan"}).click();
    await page.locator("article").filter({hasText:"ALFA BARU"}).getByText("Nonaktif").waitFor();
    await selectProduct();
    const active = page.locator("tr:visible").filter({hasText:"ALFA BARU"});
    const remove = active.getByTitle("Hapus Produk");
    const original = await db.product.findFirst({where:{nama_produk:"ALFA BARU"}});
    const archived = async () => (await db.product.findUniqueOrThrow({where:{id:original.id}})).isArchived;
    const dialogs=[];
    const answers=[false,true,false,true,true,true];
    page.on("dialog",async dialog=>{
      dialogs.push(dialog.message());
      if(answers.shift()) await dialog.accept(); else await dialog.dismiss();
    });
    await remove.click();
    assert.equal(dialogs.length,1);
    const waitFor = method => page.waitForResponse(r=>r.url().includes("/api/produk") && r.request().method()===method);
    const refusal = waitFor("DELETE");
    await remove.click();
    assert.equal((await refusal).status(),409);
    for(let n=0;n<100 && dialogs.length<3;n++) await page.waitForTimeout(30);
    assert.match(dialogs[2],/Arsipkan produk ini/i);
    assert.equal(await archived(),false);
    const archive = waitFor("PATCH");
    await remove.click();
    assert.equal((await archive).status(),200);
    await page.getByRole("button",{name:/Diarsipkan/}).first().click();
    assert.equal(await archived(),true);
    const retry = waitFor("DELETE");
    await active.getByTitle("Hapus Permanen").click();
    assert.equal((await retry).status(),409);
    await visible(/sudah diarsipkan/i);
    assert.equal(dialogs.length,6);
    const restore=waitFor("PATCH");
    await active.getByTitle("Pulihkan Produk").click();
    assert.equal((await restore).status(),200);
    assert.equal(await archived(),false);
    console.log("Browser H1 Admin, Owner, batal, arsip eksplisit, pemulihan, struk dan surat jalan OK");
    await page.goto("/produk");
    await page.getByTitle("Tambah Produk").click();
    await page.getByPlaceholder("CONTOH: BUKET MAWAR").fill("UJI FORM MTO");
    await page.locator('#produk-form input[placeholder="0"]').first().fill("4100");
    await page.getByLabel(/Dibuat sesuai pesanan/).check();
    await page.getByLabel("Status produk").selectOption("AVAILABLE");
    const posted=waitFor("POST");
    await page.getByText("Simpan Data",{exact:true}).click();
    assert.equal((await posted).status(),201);
    console.log("Browser MTO Owner membuat produk tanpa stok OK");
    const retail=await db.product.findUniqueOrThrow({where:{barcode:"R-UJI RETAIL"}});
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:844});
      const openPrice=async()=>{
        await page.goto("/toko/dashboard/produk");
        await page.getByPlaceholder("Nama produk").fill("UJI RETAIL");
        await page.getByRole("button",{name:"Harga per pcs",exact:true}).first().click();
        await page.getByLabel("Aturan harga").waitFor();
      };
      await openPrice();
      const dialog=page.getByRole("dialog",{name:"Harga retail per pcs"});
      assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
      const mode=dialog.getByLabel("Aturan harga");
      const price=dialog.getByLabel(/Harga per pcs/);
      const commit=()=>dialog.getByText("Simpan harga retail").click();
      await mode.selectOption("OWN");
      await price.fill("3300");
      const oldVersion=await db.productUnit.findUniqueOrThrow({where:{productId_code:{productId:retail.id,code:"pcs"}}});
      const rival=await page.evaluate(async ({id,version})=>{
        const res=await fetch("/api/produk/"+id+"/harga-retail",{method:"PUT",
          headers:{"Content-Type":"application/json"},body:JSON.stringify({
            version,basis:"gross",rules:[{variantId:null,mode:"OWN",amount:3100}]})});
        return res.status;
      },{id:retail.id,version:oldVersion.version});
      assert.equal(rival,200);
      await commit();
      await dialog.getByText("Pertahankan draf").waitFor();
      assert.equal(await price.inputValue(),"3300");
      await dialog.getByText("Pertahankan draf").click();
      await commit();
      await dialog.getByText("Harga retail disimpan.").waitFor();
      await openPrice();
      assert.equal(await price.inputValue(),"3300");
      await dialog.getByLabel("Jumlah pcs").fill("12");
      await dialog.getByText("Pratinjau",{exact:true}).click();
      await dialog.getByText("Rp39.600").waitFor();
      await mode.selectOption("OFF");
      await commit();
      await dialog.getByText("Harga retail disimpan.").waitFor();
      await dialog.getByText("Pratinjau",{exact:true}).click();
      await dialog.getByText("Harga retail belum siap.").waitFor();
      await dialog.getByLabel("Tutup harga retail").click();
      console.log("Browser Owner harga retail, konflik, simpan, muat ulang dan nonaktif OK",width);
    }
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:844});
      const redPhotoRow=await db.productVariant.findFirstOrThrow({where:{product:{barcode:"KATALOG UJI"},name:"Merah"}});
      const openCatalog=async()=>{
        await page.goto("/toko/dashboard/produk");
        await page.getByPlaceholder("Nama produk").fill("KATALOG NAMA BARU");
        await page.getByRole("button",{name:"Terbit & pilihan",exact:true}).first().click();
        const dialog=page.getByRole("dialog",{name:"Katalog retail produk"});
        await dialog.getByLabel("Produk Berat (gram)").waitFor();
        return dialog;
      };
      const dialog=await openCatalog();
      assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
      assert.equal(await dialog.getByLabel("Produk Berat (gram)").inputValue(),"120");
      assert.equal(await dialog.getByLabel("Biru Berat (gram)").inputValue(),"140");
      await dialog.getByLabel("Deskripsi").fill("Katalog browser "+width);
      await dialog.getByLabel("Produk Panjang (cm)").fill(width===1440?"15":"16");
      const saved=page.waitForResponse(r=>r.url().endsWith("/katalog") && r.request().method()==="PUT");
      await dialog.getByText("Simpan katalog").click();
      assert.equal((await saved).status(),200);
      await dialog.getByLabel("Terbitkan varian Merah").uncheck();
      const selective=page.waitForResponse(r=>r.url().endsWith("/katalog") && r.request().method()==="PUT");
      await dialog.getByText("Simpan katalog").click();
      assert.equal((await selective).status(),200);
      const names=await page.evaluate(async()=>{
        const rows=await (await fetch("/api/katalog-retail",{cache:"no-store"})).json();
        return rows.find(row=>row.slug==="katalog-uji")?.options.map(option=>option.name);
      });
      assert.deepEqual(names,["Biru"]);
      await dialog.getByLabel("Terbitkan varian Merah").check();
      const restored=page.waitForResponse(r=>r.url().endsWith("/katalog") && r.request().method()==="PUT");
      await dialog.getByText("Simpan katalog").click();
      assert.equal((await restored).status(),200);
      const removedPhoto=await page.evaluate(async ({productId,variantId})=>{
        const response=await fetch(`/api/produk/${productId}/variants`,{method:"PATCH",
          headers:{"Content-Type":"application/json"},body:JSON.stringify({variantId,gambar:null})});
        return response.status;
      },{productId:redPhotoRow.productId,variantId:redPhotoRow.id});
      assert.equal(removedPhoto,200);
      const refreshPhoto=page.waitForResponse(r=>r.url().endsWith("/katalog") && r.request().method()==="GET");
      await dialog.getByText("Muat ulang").click();
      await refreshPhoto;
      await dialog.getByText("Foto produk atau varian belum tersedia.").first().waitFor();
      await db.productVariant.update({where:{id:redPhotoRow.id},data:{gambar:redPhotoRow.gambar}});
      const restoredPhoto=page.waitForResponse(r=>r.url().endsWith("/katalog") && r.request().method()==="GET");
      await dialog.getByText("Muat ulang").click();
      await restoredPhoto;
      await dialog.getByLabel("Tutup katalog retail").click();
      const reopened=await openCatalog();
      assert.equal(await reopened.getByLabel("Deskripsi").inputValue(),"Katalog browser "+width);
      assert.equal(await reopened.getByLabel("Produk Panjang (cm)").inputValue(),width===1440?"15":"16");
      await reopened.getByText("Ubah foto produk").click();
      const mediaDialog=page.getByRole("dialog",{name:/Foto KATALOG NAMA BARU/});
      await mediaDialog.waitFor();
      const posPriceBefore=(await db.product.findUniqueOrThrow({where:{id:redPhotoRow.productId}})).harga;
      await mediaDialog.getByRole("button",{name:"Simpan foto"}).click();
      await mediaDialog.waitFor({state:"hidden"});
      assert.equal((await db.product.findUniqueOrThrow({where:{id:redPhotoRow.productId}})).harga,posPriceBefore);
      console.log("Browser katalog Owner, pengukuran, varian, muat ulang dan responsif OK",width);
    }
    await ownerRetailTrackingBrowserChecks(page,answers);
    await ownerRetailProductionBrowserChecks(page,answers);
    await ownerRetailVoucherBrowserChecks(page);
    await ownerRetailPaymentBrowserChecks(page);
    await ownerRetailRefundBrowserChecks(page);
    await ownerRetailEmailBrowserChecks(page);
    await ownerRetailSaleBrowserChecks(page);
    await ownerRetailReportBrowserChecks(page);
    await retailBrowserChecks(browser,baseURL);
    assert.deepEqual(errors,[]);
    console.log("Browser: keluar, pergantian pengguna, cart Tamu, WhatsApp simulasi, gagal muat dan login ulang OK");
  } finally {
    await browser?.close();
    server.kill();
  }
}

async function ownerRetailPaymentBrowserChecks(page) {
  const pattern="**/api/pembayaran-retail/rekonsiliasi";
  const item={providerOrderId:"LF-ABCDEF123456-P1",orderCode:"LF-ABCDEF123456",orderStatus:"WAITING_PAYMENT",
    paymentHold:false,status:"UNKNOWN",amount:17000,environment:"sandbox",createdAt:"2026-12-29T00:00:00.000Z",
    lastCheckedAt:null,anomalies:[]};
  await page.route(pattern,async route=>{
    if(route.request().method()==="POST") {
      assert.equal(route.request().postDataJSON().providerOrderId,item.providerOrderId);
      item.status="PAID"; item.orderStatus="PAID";
      await route.fulfill({status:200,contentType:"application/json",
        body:JSON.stringify({status:"PAID",orderStatus:"PAID"})});
    } else await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify([item])});
  });
  try {
    await page.goto("/pembayaran-retail");
    await page.getByRole("heading",{name:"Pembayaran retail"}).waitFor();
    await page.getByText("LF-ABCDEF123456-P1").waitFor();
    await page.getByRole("button",{name:"Periksa status resmi"}).click();
    await page.getByText(/Hasil pemeriksaan.*PAID/).waitFor();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    console.log("Browser Owner rekonsiliasi pembayaran dan responsif OK");
  } finally { await page.unroute(pattern); }
}

async function ownerRetailSaleBrowserChecks(page) {
  const sale=await db.transaction.findFirstOrThrow({where:{channel:"RETAIL"},orderBy:{id:"asc"}});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/penjualan");
  await page.getByPlaceholder("Cari nama atau No TRX...").fill(sale.retailCode);
  const row=page.locator("tr").filter({hasText:sale.retailCode}).last();
  await row.waitFor();
  assert.equal(await row.locator('input[type="checkbox"]').count(),0);
  assert.equal(await row.locator("button").count(),1);
  await page.setViewportSize({width:390,height:844});
  const card=page.locator("article").filter({hasText:sale.retailCode}).first();
  await card.waitFor();
  await card.getByText("Kanal: Retail online",{exact:true}).waitFor();
  assert.equal(await card.getByRole("button",{name:"Edit"}).count(),0);
  assert.equal(await card.getByRole("button",{name:"Hapus"}).count(),0);
  await card.getByRole("button",{name:"Cetak"}).click();
  await page.getByText("Ongkir",{exact:true}).first().waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(`/struk/${sale.id}?type=struk`);
  await page.getByText(sale.retailCode).first().waitFor();
  await page.getByText("Ongkir",{exact:true}).waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("Browser histori retail, kode order, rincian dan proteksi edit responsif OK");
}

async function ownerRetailReportBrowserChecks(page) {
  const sale=await db.transaction.findFirstOrThrow({where:{channel:"RETAIL"},orderBy:{id:"asc"}});
  const day=new Date(sale.tanggal.getTime()+7*3600000).toISOString().slice(0,10);
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/laporan-kanal");
  await page.getByRole("heading",{name:"Laporan kanal operasional"}).waitFor();
  await page.getByLabel("Periode").selectOption("day");
  await page.getByLabel("Tanggal hari").fill(day);
  await page.getByLabel("Kanal").selectOption("RETAIL");
  await page.getByText(sale.retailCode,{exact:true}).first().waitFor();
  await page.getByText("Komponen retail").waitFor();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Unduh CSV"}).click();
  assert((await download).suggestedFilename().endsWith(".csv"));
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("Browser laporan kanal, filter, sumber retail, CSV dan responsif OK");
}

async function ownerRetailEmailBrowserChecks(page) {
  const item={id:randomUUID(),code:"LF-EMAIL-UJI",kind:"ORDER_CREATED",toEmail:"uji@example.invalid",
    status:"REVIEW",attemptCount:1,errorCode:"RETRY_WINDOW_ENDED",hasMessage:true,
    createdAt:"2026-12-29T00:00:00.000Z",sentAt:null,version:2};
  const pattern="**/api/email-retail";
  await page.route(pattern,async route=>{
    if(route.request().method()==="POST") {
      const input=route.request().postDataJSON();
      assert.equal(input.action,"CANCEL");
      assert.equal(input.version,2);
      item.status="CANCELLED"; item.version=3;
      await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({action:"CANCEL"})});
    } else await route.fulfill({status:200,contentType:"application/json",
      body:JSON.stringify({enabled:true,rows:[item]})});
  });
  try {
    await page.goto("/email-retail");
    await page.getByRole("heading",{name:"Email Retail"}).waitFor();
    await page.getByText("LF-EMAIL-UJI").waitFor();
    await page.getByLabel("Alasan keputusan Owner").fill("Sudah dikonfirmasi melalui kanal lain");
    await page.getByRole("button",{name:"Batalkan"}).click();
    await page.getByText("Dibatalkan").waitFor();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    console.log("Browser Owner antrean email dan keputusan responsif OK");
  } finally { await page.unroute(pattern); }
}

async function ownerRetailRefundBrowserChecks(page) {
  const pattern="**/api/refund-retail";
  const items=[];
  await page.route(pattern,async route=>{
    const method=route.request().method();
    if(method==="POST") {
      const input=route.request().postDataJSON();
      assert.equal(input.code,"LF-ABCDEF123456");
      items.push({id:input.id,orderCode:input.code,orderStatus:"PAID",paymentHold:false,
        shipped:false,status:"REQUESTED",version:0,reason:input.reason,decisionReason:null,
        amount:0,amountGoods:0,amountPacking:0,amountShipping:0,
        maximum:{amountGoods:12000,amountPacking:1000,amountShipping:4000},
        requestedByName:"Owner Uji",decidedByName:null,createdAt:"2026-12-29T00:00:00.000Z",
        bankConfirmedAt:null});
      await route.fulfill({status:201,contentType:"application/json",
        body:JSON.stringify({id:input.id,status:"REQUESTED",version:0})});
    } else if(method==="PATCH") {
      const input=route.request().postDataJSON();
      assert.equal(input.decision,"APPROVE");
      assert.equal(input.amountGoods,5000);
      items[0].status="APPROVED"; items[0].version=1; items[0].amount=5000;
      items[0].amountGoods=5000; items[0].decisionReason=input.decisionReason;
      await route.fulfill({status:200,contentType:"application/json",
        body:JSON.stringify({id:items[0].id,status:"APPROVED",version:1,amount:5000})});
    } else await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(items)});
  });
  try {
    await page.goto("/refund-retail");
    await page.getByRole("heading",{name:"Refund retail"}).waitFor();
    await page.getByLabel("Kode pesanan").fill("LF-ABCDEF123456");
    await page.getByLabel("Alasan dari WhatsApp").fill("Ukuran tidak sesuai");
    await page.getByRole("button",{name:"Catat permintaan"}).click();
    await page.getByText("Menunggu keputusan Owner").waitFor();
    await page.getByRole("button",{name:"Beri keputusan"}).click();
    await page.getByLabel("Barang (Rp)").fill("5000");
    await page.getByLabel("Alasan keputusan").fill("Persetujuan Owner uji");
    await page.getByRole("button",{name:"Setujui nominal"}).click();
    await page.getByText("Disetujui, belum dikirim").waitFor();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    console.log("Browser Owner permintaan dan persetujuan refund responsif OK");
  } finally { await page.unroute(pattern); }
}

async function ownerRetailVoucherBrowserChecks(page) {
  const pattern="**/api/voucher-retail*";
  const vouchers=[];
  await page.route(pattern,async route=>{
    const method=route.request().method();
    if(method==="GET") {
      const id=new URL(route.request().url()).searchParams.get("id");
      await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(id?{
        voucher:vouchers.find(item=>item.id===Number(id)),claims:[]}:vouchers)});
      return;
    }
    const input=route.request().postDataJSON();
    if(method==="POST") vouchers.unshift({...input,id:1,code:input.code.toUpperCase(),version:0,
      reserved:0,redeemed:0});
    else Object.assign(vouchers[0],input,{version:vouchers[0].version+1});
    await route.fulfill({status:method==="POST"?201:200,contentType:"application/json",body:JSON.stringify(vouchers[0])});
  });
  try {
    await page.goto("/voucher-retail");
    await page.getByRole("heading",{name:"Voucher retail"}).waitFor();
    await page.getByLabel("Kode",{exact:true}).fill("UI_BARANG");
    await page.getByLabel("Nama promo").fill("Promo uji");
    await page.getByLabel("Nominal potongan (Rp)").fill("10000");
    await page.getByLabel("Kuota (kosong = tanpa batas)").fill("1");
    await page.getByRole("button",{name:"Simpan voucher"}).click();
    await page.getByText("Voucher tersimpan.").waitFor();
    await page.getByText(/UI_BARANG.*Promo uji/).waitFor();
    await page.getByRole("button",{name:"Ubah dan lihat riwayat"}).click();
    await page.getByRole("heading",{name:/Ubah UI_BARANG/}).waitFor();
    await page.getByLabel("Nominal potongan (Rp)").fill("12000");
    await page.getByRole("button",{name:"Simpan voucher"}).click();
    await page.getByText("Voucher tersimpan.").waitFor();
    assert.equal(vouchers[0].version,1);
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    console.log("Browser Owner voucher, pembaruan versi dan responsif OK");
  } finally { await page.unroute(pattern); }
}

async function ownerRetailTrackingBrowserChecks(page,answers) {
  const routePattern="**/api/pesanan-online/pengiriman*";
  const accessPattern="**/api/pesanan-online/akses";
  const costPattern="**/api/pesanan-online/rekonsiliasi";
  const order={code:"LF-ABCDEF123456",status:"PAID",paymentHold:false,parcelCount:1,shipments:[],
    fulfillmentSummary:{qcReady:true,packedReady:true,packedCount:1},
    shippingCosts:[],shippingCostRevision:0,shippingCostApproval:null,
    shippingSummary:{quotedGross:1000,baseQuote:1000,surcharge:0,surchargePolicyVersion:0,
      promoShipping:0,customerNet:1000,actualTotal:null,
      differenceFromQuote:null,businessContribution:null,excess:null,complete:false,approved:false,ready:false}};
  await page.route(routePattern,async route=>{
    if(route.request().method()==="PUT") {
      const input=route.request().postDataJSON();
      order.shipments=[{parcelIndex:0,courierName:input.courierName,trackingNumber:input.trackingNumber,
        trackingUrl:input.trackingUrl,version:0}];
      await route.fulfill({status:201,contentType:"application/json",body:JSON.stringify(order.shipments[0])});
    } else await route.fulfill({status:200,contentType:"application/json",
      body:JSON.stringify(route.request().url().includes("?code=")?order:[order])});
  });
  await page.route(costPattern,async route=>{
    const input=route.request().postDataJSON();
    order.shippingCosts=[{parcelIndex:0,actualFee:input.actualFee,reference:input.reference,version:0,
      events:[{id:1,actualFee:input.actualFee,reference:input.reference,actorName:"Owner",createdAt:new Date().toISOString()}]}];
    order.shippingCostRevision=1;
    order.shippingSummary={quotedGross:1000,baseQuote:1000,surcharge:0,surchargePolicyVersion:0,
      promoShipping:0,customerNet:1000,actualTotal:input.actualFee,
      differenceFromQuote:input.actualFee-1000,businessContribution:1000-input.actualFee,
      excess:0,complete:true,approved:false,ready:true};
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(order.shippingCosts[0])});
  });
  await page.route(accessPattern,route=>route.fulfill({status:200,contentType:"application/json",
    body:JSON.stringify({code:order.code,guestToken:"b".repeat(64),expiresAt:"2027-06-28T00:00:00.000Z"})}));
  try {
    await page.goto("/pengiriman-retail");
    await page.getByRole("heading",{name:"Pengiriman dan akses retail"}).waitFor();
    await page.getByLabel("Pesanan terbaru").selectOption(order.code);
    assert(await page.getByRole("button",{name:"Simpan resi"}).isDisabled());
    await page.getByLabel("Ongkir aktual (Rp)").fill("900");
    await page.getByLabel("Rujukan tagihan/quote kurir").fill("tagihan-uji");
    await page.getByRole("button",{name:"Simpan biaya"}).click();
    await page.getByText("Biaya kurir tersimpan.").waitFor();
    await page.getByText("Siap untuk pencatatan resi").waitFor();
    await page.getByLabel("Kurir",{exact:true}).fill("SiCepat");
    await page.getByLabel("Nomor resi").fill("SCP123456");
    await page.getByLabel("Tautan lacak HTTPS dari kurir").fill("https://sicepat.com/track/SCP123456");
    await page.getByRole("button",{name:"Simpan resi"}).click();
    await page.getByText("Resi tersimpan.").waitFor();
    answers.push(true);
    await page.getByRole("button",{name:"Terbitkan ulang kunci akses"}).click();
    await page.getByText("Kunci baru hanya ditampilkan sekarang").waitFor();
    await page.reload();
    assert.equal(await page.getByText("Kunci baru hanya ditampilkan sekarang").count(),0);
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    console.log("Browser Owner resi dan rotasi akses retail OK");
  } finally { await page.unroute(routePattern); await page.unroute(accessPattern); await page.unroute(costPattern); }
}

async function ownerRetailProductionBrowserChecks(page,answers) {
  const pattern="**/api/produksi-retail*";
  const order={code:"LF-ABCDEF123457",status:"PAID",paymentHold:false,refundBlocked:false,
    destination:{recipientName:"Pembeli Uji",phone:"081234567890",address:"Jalan Uji 1",
      district:"Kecamatan",city:"Kota",province:"Provinsi",postalCode:"12345"},
    parcels:[{allocations:[{productId:900001,variantId:null,quantity:2}]}],
    items:[{id:700001,productId:900001,variantId:null,productName:"Bunga Uji",variantName:null,
      quantity:2,fulfillment:"MTO",mtoMin:2,mtoMax:4,work:null}],
    parcelWorks:[],shipments:[],summary:{totalPieces:2,preparedPieces:0,qcPieces:0,qcReady:false,
      packedCount:0,parcelCount:1,packedReady:false,fulfillmentStatus:"PRODUCTION"}};
  await page.route(pattern,async route=>{
    const method=route.request().method();
    if(method==="PUT") {
      const data=route.request().postDataJSON();
      order.items[0].work={preparedQty:data.preparedQty,qcQty:data.qcQty,version:0,note:data.note,
        events:[{id:1,preparedQty:data.preparedQty,qcQty:data.qcQty,
          actorName:"Owner",note:data.note,createdAt:new Date().toISOString()}]};
      order.summary={...order.summary,preparedPieces:data.preparedQty,qcPieces:data.qcQty,
        qcReady:true,fulfillmentStatus:"READY_FOR_PACKING"};
      await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(order.items[0].work)});
    } else if(method==="POST") {
      const data=route.request().postDataJSON();
      order.parcelWorks=[{parcelIndex:0,status:"PACKED",version:0,actualWeightGrams:data.actualWeightGrams,
        lengthMm:data.lengthMm,widthMm:data.widthMm,heightMm:data.heightMm,
        pickupPlannedAt:null,pickupReference:null,events:[]}];
      order.summary={...order.summary,packedCount:1,packedReady:true,fulfillmentStatus:"PACKED"};
      await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(order.parcelWorks[0])});
    } else await route.fulfill({status:200,contentType:"application/json",
      body:JSON.stringify(route.request().url().includes("?code=")?order:[order])});
  });
  try {
    await page.goto("/produksi-retail");
    await page.getByRole("heading",{name:"Produksi dan pemenuhan retail"}).waitFor();
    await page.getByLabel("Antrean 50 order lunas terbaru").selectOption(order.code);
    await page.getByRole("button",{name:"Tandai dikemas"}).waitFor();
    assert(await page.getByRole("button",{name:"Tandai dikemas"}).isDisabled());
    await page.getByLabel("Disiapkan (pcs)").fill("2");
    await page.getByLabel("Lolos QC (pcs)").fill("2");
    await page.getByRole("button",{name:"Simpan progres"}).click();
    await page.getByText("Progres tersimpan.").waitFor();
    await page.getByLabel("Berat gram").fill("500");
    await page.getByLabel("Panjang mm").fill("200");
    await page.getByLabel("Lebar mm").fill("100");
    await page.getByLabel("Tinggi mm").fill("80");
    await page.getByRole("button",{name:"Tandai dikemas"}).click();
    await page.getByText("Status paket tersimpan.").waitFor();
    assert(await page.getByRole("button",{name:"Cetak label paket"}).isEnabled());
    await page.evaluate(()=>{window.open=window.__originalOpen;});
    const popupPromise=page.waitForEvent("popup");
    await page.getByRole("button",{name:"Cetak label paket"}).click();
    const labelPage=await popupPromise;
    await labelPage.locator("body").waitFor();
    const labelText=await labelPage.locator("body").innerText();
    assert(labelText.includes("Bunga Uji"));
    assert(labelText.includes("Pembeli Uji"));
    assert(!labelText.includes("guestToken"));
    await labelPage.close();
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1440,height:900});
    answers.push(true);
    console.log("Browser Owner produksi, QC, paket dan responsif OK");
  } finally { await page.unroute(pattern); }
}

async function retailBrowserChecks(browser,baseURL) {
  const context=await browser.newContext({baseURL,serviceWorkers:"block",hasTouch:true});
  const errors=[];
  try {
    const publicResponse=await context.request.get("/api/katalog-retail");
    assert.equal(publicResponse.status(),200);
    const published=await publicResponse.json();
    assert(published.some(product=>product.slug==="katalog-uji"));
    assert(!JSON.stringify(published).match(/"(?:stok|harga|purchasePrice)":/i));
    const photo="/icons/lina-icon-192.png";
    const products=[
      {id:900001,slug:"etalase-uji-varian",name:"Uji Varian",description:"Deskripsi produk varian.",
        category:{name:"Bando",slug:"bando"},photo,photos:["/icons/lina-icon-512.png"],options:[
          {id:900011,name:"Merah",photo:"/icons/lina-apple-touch-icon.png",price:12000,available:true,status:"PRE_ORDER",estimate:{min:2,max:4}},
          {id:900012,name:"Biru",photo:null,price:9000,available:false,status:"UNAVAILABLE",estimate:null}]},
      {id:900002,slug:"etalase-uji-tanpa-varian",name:"Uji Tanpa Varian",description:"Bros sederhana.",
        category:{name:"Bros",slug:"bros"},photo:null,photos:[],options:[
          {id:null,name:"Produk",photo:null,price:5000,available:true,status:"AVAILABLE",estimate:null}]},
      {id:900003,slug:"etalase-uji-tidak-tersedia",name:"Uji Tidak Tersedia",description:"Menunggu bahan.",
        category:{name:"Bros",slug:"bros"},photo:null,photos:[],options:[
          {id:null,name:"Produk",photo:null,price:7000,available:false,status:"UNAVAILABLE",estimate:null}]},
    ];
    for(const width of [1440,390]){
      const page=await context.newPage();
      await page.setViewportSize({width,height:844});
      page.setDefaultTimeout(9000);
      page.on("pageerror",error=>errors.push(error.name));
      let catalog=products;
      let failed=false;
      try {
        await page.goto("/toko");
        await page.evaluate(()=>localStorage.removeItem("lina_retail_cart_v1"));
        await page.reload();
        await page.getByRole("heading",{name:published.find(product=>product.slug==="katalog-uji").name}).waitFor();
        const manualCartBefore = await page.evaluate(()=>localStorage.getItem("lina_katalog_keranjang"));
        assert(!page.url().includes("/login"));
        assert.equal(await page.getByText("Dashboard",{exact:true}).count(),0);
        await page.route("**/api/katalog-retail",route=>route.fulfill({status:failed?503:200,
          contentType:"application/json",body:JSON.stringify(failed?{error:"Unavailable"}:catalog)}));
        let checkoutStatus={status:200,body:'{"enabled":false}'};
        await page.route("**/api/checkout-retail/status",route=>route.fulfill({
          status:checkoutStatus.status,contentType:"application/json",body:checkoutStatus.body}));
        catalog=[];
        await page.goto("/toko");
        await page.getByRole("heading",{name:"Belum ada produk retail yang diterbitkan."}).waitFor();
        assert(await page.getByRole("link",{name:"Buka katalog permintaan manual"}).isVisible());
        assert.equal(await page.locator('main a[href^="/toko/p/"]').count(),0);
        assert(await page.getByText("Pemesanan online belum dibuka.",{exact:false}).first().isVisible());
        checkoutStatus={status:503,body:'{"error":"Unavailable"}'};
        await page.reload();
        assert(await page.getByText("Pemesanan online belum dibuka.",{exact:false}).first().isVisible());
        checkoutStatus={status:200,body:'{"enabled":true}'};
        catalog=products;
        await page.goto("/toko");
        await page.getByText("Pilih produk untuk keranjang. Ongkir dihitung setelah alamat dan layanan dipilih saat checkout.").waitFor();
        await page.getByText("3 produk ditemukan").waitFor();
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        const card=page.locator('main a[href="/toko/p/etalase-uji-varian"]');
        assert.match(await card.innerText(),/Mulai dari.*9\.000.*\/pcs/s);
        assert.doesNotMatch(await card.innerText(),/stok\s*\d+|harga grosir/i);
        await page.getByLabel("Cari produk").fill("Uji Varian");
        await page.getByText("1 produk ditemukan").waitFor();
        await page.getByLabel("Kategori").selectOption("bros");
        await page.getByText("Tidak ada produk yang cocok.").waitFor();
        await page.getByRole("button",{name:"Hapus filter"}).click();
        await page.getByLabel("Ketersediaan").selectOption("unavailable");
        await page.getByText("1 produk ditemukan").waitFor();
        await page.getByLabel("Ketersediaan").selectOption("all");
        await page.getByLabel("Urutkan").selectOption("low");
        await page.getByText("3 produk ditemukan").waitFor();
        assert.equal(await page.locator('main a[href^="/toko/p/"]').first().getAttribute("href"),"/toko/p/etalase-uji-tanpa-varian");
        await page.goto("/toko/p/etalase-uji-varian");
        await page.getByRole("heading",{name:"Uji Varian"}).waitFor();
        await page.getByText("Pengiriman dihitung saat checkout").waitFor();
        assert.match(await page.locator("main").innerText(),/12\.000.*\/pcs.*Pre-order.*Produksi 2–4 hari kalender/s);
        if(width===390){
          const photoBox=await page.getByRole("button",{name:"Perbesar foto"}).boundingBox();
          assert(photoBox);
          const session=await context.newCDPSession(page);
          const y=photoBox.y+photoBox.height/2;
          await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:photoBox.x+photoBox.width*0.8,y,id:1}]});
          await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:photoBox.x+photoBox.width*0.2,y,id:1}]});
          await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
          await session.detach();
        } else await page.getByRole("button",{name:"Foto berikutnya"}).first().click();
        await page.getByText("2 / 3").waitFor();
        await page.getByRole("button",{name:"Perbesar foto"}).click();
        await page.getByRole("dialog",{name:/Foto Uji Varian/}).waitFor();
        await page.getByRole("button",{name:"Perbesar",exact:true}).click();
        await page.getByRole("button",{name:"Tutup foto"}).click();
        await page.getByRole("button",{name:/Biru/}).click();
        await page.getByText("1 / 2").waitFor();
        assert.match(await page.locator("main").innerText(),/9\.000.*Sementara tidak tersedia/s);
        assert.equal(await page.getByRole("button",{name:"Tambah ke keranjang"}).isDisabled(),true);
        await page.getByRole("button",{name:/Merah/}).click();
        await page.getByRole("button",{name:"Tambah ke keranjang"}).click();
        await page.getByRole("link",{name:"Lihat keranjang"}).click();
        await page.getByRole("heading",{name:"Keranjang retail"}).waitFor();
        assert.equal(await page.getByLabel("Alamat lengkap").count(),0);
        await page.getByRole("button",{name:"Tambah jumlah Uji Varian"}).click();
        await page.getByText("24.000",{exact:false}).first().waitFor();
        await page.getByRole("link",{name:"Lanjut ke checkout"}).click();
        await page.getByRole("heading",{name:"Checkout retail"}).waitFor();
        let previewFailed=true;
        await page.route("**/api/checkout-retail/pratinjau",route=>route.fulfill({status:previewFailed?503:200,
          contentType:"application/json",body:JSON.stringify(previewFailed?{error:"Tarif sementara gagal."}:{
            status:"READY",itemSubtotal:24000,packingFee:2000,parcelCount:1,
            voucher:route.request().postDataJSON().voucherCode?{code:"UJI_BARANG",kind:"GOODS",amount:30000}:null,
            checkedAt:"2026-12-29T12:00:00.000Z",requiresRecheckBeforeBilling:true,
            regular:{status:"READY",mode:"REGULAR",options:[{courierCode:"sicepat",courierName:"SiCepat",
              serviceCode:"reg",serviceName:"REG",duration:"1 hari",price:15000,currency:"IDR"}]},
            instant:{status:"NO_SERVICE",mode:"INSTANT"}})}));
        let submitted=null;
        await page.route("**/api/checkout-retail/pesanan",async route=>{
          submitted=route.request().postDataJSON();
          await route.fulfill({status:201,contentType:"application/json",
            body:JSON.stringify({code:"LF-ABCDEF123456",status:"WAITING_PAYMENT",guestToken:"a".repeat(64)})});
        });
        let paymentStartReady=false;
        await page.route("**/api/pembayaran-retail/mulai",route=>route.fulfill({
          status:paymentStartReady?201:503,contentType:"application/json",
          body:JSON.stringify(paymentStartReady?{status:"READY",
            redirectUrl:"https://app.sandbox.midtrans.com/snap/v2/vtweb/uji"}:
            {error:"Pembayaran sementara belum tersedia."})}));
        await page.getByLabel("Email pembeli").fill("pembeli@example.test");
        await page.getByLabel("Nama depan").fill("Pembeli");
        await page.getByLabel("Nama belakang").fill("Uji");
        await page.getByLabel("Nomor telepon/WhatsApp").fill("081234567890");
        await page.getByLabel("Provinsi").selectOption("DKI Jakarta");
        await page.getByLabel("Kota/kabupaten").fill("Jakarta Pusat");
        await page.getByLabel("Kecamatan").fill("Gambir");
        await page.getByLabel("Kode pos").fill("10110");
        await page.getByLabel("Alamat lengkap").fill("Jalan Uji nomor 1");
        await page.getByRole("button",{name:"Lihat pilihan pengiriman"}).click();
        await page.getByRole("alert").getByText("Tarif sementara gagal.").waitFor();
        previewFailed=false;
        await page.getByRole("button",{name:"Lihat pilihan pengiriman"}).click();
        await page.getByText("SiCepat · REG").waitFor();
        await page.getByLabel("Alamat lengkap").fill("Jalan Uji nomor 2");
        assert.equal(await page.getByText("SiCepat · REG").count(),0);
        await page.getByRole("button",{name:"Lihat pilihan pengiriman"}).click();
        await page.getByText("SiCepat · REG").waitFor();
        await page.getByRole("radio",{name:/SiCepat/}).check();
        assert.match(await page.locator("main").innerText(),/24\.000.*2\.000.*15\.000.*41\.000/s);
        await page.getByLabel("Kode kupon (opsional)").fill("uji_barang");
        assert.equal(await page.getByText("SiCepat Â· REG").count(),0);
        await page.getByRole("button",{name:"Lihat pilihan pengiriman"}).click();
        await page.getByText("Voucher UJI_BARANG:",{exact:false}).waitFor();
        await page.getByRole("radio",{name:/SiCepat/}).check();
        assert.match(await page.locator("main").innerText(),/Diskon barang.*24\.000.*Total.*17\.000/s);
        await page.getByRole("checkbox",{name:"Saya menyetujui rincian ini"}).check();
        await page.getByRole("radio",{name:"Gunakan alamat penagihan berbeda"}).check();
        assert(await page.getByRole("button",{name:"Pay now"}).isDisabled());
        await page.getByLabel("Nama depan").last().fill("Pemilik");
        await page.getByLabel("Nama belakang").last().fill("Tagihan");
        await page.getByLabel("Alamat lengkap").last().fill("Jalan Tagihan nomor 2");
        await page.getByLabel("Kota/kabupaten").last().fill("Bandung");
        await page.getByLabel("Kecamatan").last().fill("Coblong");
        await page.getByLabel("Provinsi").last().selectOption("Jawa Barat");
        await page.getByLabel("Kode pos").last().fill("40132");
        await page.getByLabel("Telepon").last().fill("081234567890");
        await page.getByRole("button",{name:"Pay now"}).click();
        await page.getByText("LF-ABCDEF123456").waitFor();
        assert.equal(submitted.accepted.total,17000);
        assert.equal(submitted.voucherCode,"UJI_BARANG");
        assert.equal(submitted.destination.address,"Jalan Uji nomor 2");
        assert.equal(submitted.billing.mode,"DIFFERENT");
        assert.equal(submitted.billing.address.address,"Jalan Tagihan nomor 2");
        assert.equal(submitted.rows[0].quantity,2);
        assert(!JSON.stringify(await page.evaluate(()=>Object.entries(localStorage))).includes("pembeli@example.test"));
        await page.getByRole("link",{name:"Lacak pesanan retail"}).last().click();
        await page.getByRole("heading",{name:"Lacak pesanan retail"}).waitFor();
        let trackingFailed=true;
        await page.route("**/api/pesanan-online/lacak",route=>route.fulfill({status:trackingFailed?404:200,
          contentType:"application/json",body:JSON.stringify(trackingFailed?{error:"Pesanan atau akses tidak ditemukan."}:{
            code:"LF-ABCDEF123456",status:"WAITING_PAYMENT",total:17000,paymentAvailable:true,payment:null,
            items:[{productName:"Uji Varian",variantName:"Merah",quantity:2,subtotal:24000}],
            shipments:[{parcelIndex:0,courierName:"SiCepat",trackingNumber:"SCP123456",
              trackingUrl:"https://sicepat.com/track/SCP123456"}]})}));
        await page.getByLabel("Kode pesanan").fill("LF-ABCDEF123456");
        await page.getByLabel("Kunci akses pribadi").fill("a".repeat(64));
        await page.getByRole("button",{name:"Buka pesanan"}).click();
        await page.getByRole("alert").getByText("Pesanan atau akses tidak ditemukan.").waitFor();
        trackingFailed=false;
        await page.getByRole("button",{name:"Buka pesanan"}).click();
        await page.getByText("SCP123456").waitFor();
        paymentStartReady=true;
        await page.getByRole("button",{name:"Mulai pembayaran"}).click();
        const paymentLink=page.getByRole("link",{name:"Buka pembayaran Midtrans"});
        await paymentLink.waitFor();
        assert.equal(await paymentLink.getAttribute("rel"),"noopener noreferrer");
        assert.equal(await paymentLink.getAttribute("href"),"https://app.sandbox.midtrans.com/snap/v2/vtweb/uji");
        assert.equal(await page.getByRole("link",{name:"Buka pelacakan kurir"}).getAttribute("rel"),"noopener noreferrer");
        assert(!page.url().includes("a".repeat(64)));
        assert(!JSON.stringify(await page.evaluate(()=>Object.entries(localStorage))).includes("a".repeat(64)));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert.equal(await page.evaluate(()=>localStorage.getItem("lina_katalog_keranjang")),manualCartBefore);
        await page.goto("/toko/p/etalase-uji-tanpa-varian");
        await page.getByRole("heading",{name:"Uji Tanpa Varian"}).waitFor();
        assert.match(await page.locator("main").innerText(),/5\.000.*\/pcs.*Dapat dipesan/s);
        assert.equal(await page.getByRole("button",{name:"Pilih variasi"}).count(),0);
        assert.equal(await page.getByRole("button",{name:"Perbesar foto"}).count(),0);
        await page.goto("/toko/p/slug-tidak-ada");
        await page.getByText("Produk tidak ditemukan atau tidak lagi ditampilkan.").waitFor();
        catalog=products.filter(product=>product.slug!=="etalase-uji-varian");
        await page.goto("/toko/p/etalase-uji-varian");
        await page.getByText("Produk tidak ditemukan atau tidak lagi ditampilkan.").waitFor();
        failed=true;
        await page.goto("/toko");
        await page.getByText("Katalog retail belum dapat dimuat.").waitFor();
        assert(!((await page.locator("main").innerText()).includes("Rp12.000")));
        failed=false;
        await page.getByRole("button",{name:"Coba lagi"}).click();
        await page.getByText("2 produk ditemukan").waitFor();
        for(const route of ["/","/orderan","/lacak"]){
          await page.goto(route);
          assert.equal(new URL(page.url()).pathname,route);
        }
        assert(await page.evaluate(()=>Boolean(localStorage.getItem("lina_retail_cart_v1"))));
        console.log("Browser retail: kartu, filter, galeri, varian, keranjang terpisah, fallback dan regresi navigasi OK",width);
      } finally { await page.close(); }
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}
