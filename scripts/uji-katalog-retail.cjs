/* eslint-disable @typescript-eslint/no-require-imports -- Hanya dijalankan pada PostgreSQL sementara. */
module.exports=async function ujiKatalog({db,call,request,assert,concurrent}) {
  const {load,setDatabase,removed}=require("./uji-akses.cjs");
  const {readMeasurements}=load("@/lib/katalogRetail");
  const {parseRetailCatalog,startingPrice,filterRetailProducts}=load("@/lib/retailStorefront");
  const m={weightGrams:120,lengthMm:140,widthMm:90,heightMm:30};
  assert.deepEqual(readMeasurements({},m),m);
  for(const value of [0,-1,1.5,10000001,"120"]) assert.throws(()=>readMeasurements({...m,weightGrams:value}));
  assert.throws(()=>readMeasurements({weightGrams:120}));
  const category="kategori-katalog";
  const route="produk/[id]/katalog";
  const param=p=>({id:String(p.id)});
  const read=p=>request(route,"GET",1,undefined,200,param(p));
  const save=(p,body,status=200)=>request(route,"PUT",1,body,status,param(p));
  const categoryCreate=(name,slug)=>request(category,"POST",1,{name,slug},201);
  assert.deepEqual(await request("katalog-retail"),[]);
  const first=await categoryCreate("Bando Uji","bando-uji");
  await request(category,"POST",1,{name:"Bando Uji",slug:"beda"},409);
  await request(category,"POST",1,{name:"bando uji",slug:"beda-lagi"},409);
  await request(category,"POST",1,{name:"Beda",slug:"bando-uji"},409);
  await request(category,"POST",1,{name:"Beda",slug:"bad slug"},400);
  const spare=await categoryCreate("Cadangan","cadangan");
  await request(category,"PATCH",1,{id:spare.id,version:spare.version,name:"Cadangan Baru",slug:"cadangan-baru"});
  await request(category,"PATCH",1,{id:spare.id,version:spare.version,active:false},409);
  await request(category,"DELETE",1,{id:spare.id,version:spare.version+1});
  const photo="https://uji.invalid/produk/uji/biru.jpg";
  const p=await request("produk","POST",1,{nama_produk:"KATALOG UJI",barcode:"KATALOG UJI",harga:216000,
    satuanHarga:"gross",stok:0,fulfillment:"MTO",mtoStatus:"AVAILABLE",
    variants:[{name:"Biru",gambar:photo},{name:"Merah"}]},201);
  const [blue,red]=p.variants.map(v=>v.id);
  const original=await read(p);
  assert.equal(original.product.catalogVersion,0);
  assert(original.readiness.options.every(o=>!o.publishable));
  assert.equal((await db.productPrice.count({where:{productId:p.id}})),0);
  const auditBeforeRead=await db.activityLog.count({where:{entity:"Katalog Produk",entityId:String(p.id)}});
  await read(p);
  assert.equal(await db.activityLog.count({where:{entity:"Katalog Produk",entityId:String(p.id)}}),auditBeforeRead);
  await request(route,"GET",1,undefined,400,{id:"tidak-valid"});
  await request(route,"GET",1,undefined,404,{id:"2147483647"});
  for(const role of [1,2]){
    const status=role===1?400:403;
    await request("produk","PATCH",role,{id:p.id,nama_produk:p.nama_produk,categoryId:first.id},status);
    await request("produk","POST",role,{nama_produk:"SISIPAN",harga:1,stok:1,posEnabled:false},status);
    await request("produk/[id]/variants","POST",role,{name:"Sisipan",retailPublished:true},status,param(p));
  }
  const price="produk/[id]/harga-retail";
  await request(price,"PUT",1,{basis:"gross",version:0,rules:[
    {variantId:null,mode:"OWN",amount:3500},
    {variantId:blue,mode:"INHERIT",amount:null},
    {variantId:red,mode:"OFF",amount:null},
  ]},200,param(p));
  const configure={version:0,categoryId:first.id,catalogSlug:"katalog-uji",catalogDescription:"Bando pilihan.",
    ...m,retailEnabled:true,variants:[{id:blue,retailPublished:true,weightGrams:140,lengthMm:140,widthMm:90,heightMm:30}]};
  const published=await save(p,configure);
  assert.equal(published.product.catalogSlugLocked,true);
  assert.deepEqual(published.readiness.options.map(o=>o.visible),[true,false]);
  assert.deepEqual(published.readiness.options[0].measurements,{...m,weightGrams:140});
  assert(published.readiness.options[1].displayIssues.some(issue=>issue.includes("Foto")));
  assert(published.readiness.options[1].displayIssues.some(issue=>issue.includes("Harga")));
  const publicRows=await request("katalog-retail");
  const storefrontRows=parseRetailCatalog(publicRows);
  assert.equal(storefrontRows.length,1);
  assert.equal(startingPrice(storefrontRows[0]),3500);
  assert.deepEqual(filterRetailProducts(storefrontRows,"KATALOG","bando-uji","available","low").map(row=>row.slug),["katalog-uji"]);
  assert.deepEqual(Object.keys(await request("katalog-retail?privat=1","GET",0,undefined,400)),["error"]);
  assert.equal(publicRows.length,1);
  assert.deepEqual(publicRows[0].options.map(o=>o.name),["Biru"]);
  assert.deepEqual(Object.keys(publicRows[0]).sort(),["id","slug","name","description","category","photo","photos","options"].sort());
  assert.deepEqual(Object.keys(publicRows[0].options[0]).sort(),["id","name","photo","price","available","status","estimate"].sort());
  const publicText=JSON.stringify(publicRows);
  assert.doesNotMatch(publicText,/216000|99999|priceModifier|retailUnits|retailPrices|stok|tarifPengrajin|customerPrice/i);
  assert.equal((await request("produk?public=1")).find(row=>row.id===p.id)?.variants.length,2);
  assert.equal((await request("produk?tamu=1","GET",3)).find(row=>row.id===p.id)?.variants.length,2);
  const gallery=["https://uji.invalid/produk/uji/galeri.jpg"];
  const other=await request("produk","POST",1,{nama_produk:"GALERI UJI",barcode:"GALERI UJI",harga:100,
    stok:1,gambar:"https://uji.invalid/produk/uji/utama.jpg",gambarTambahan:gallery,
    variants:[{name:"Satu",gambar:"https://uji.invalid/produk/uji/satu.jpg"}]},201);
  await save(other,{version:0,categoryId:first.id,catalogDescription:"Contoh.",...m});
  const preserved=await db.product.findUniqueOrThrow({where:{id:other.id},include:{variants:true}});
  assert.deepEqual(preserved.gambarTambahan,gallery);
  assert.equal(preserved.gambar,"https://uji.invalid/produk/uji/utama.jpg");
  assert.equal(preserved.variants[0].gambar,"https://uji.invalid/produk/uji/satu.jpg");
  await save(other,{version:1,catalogSlug:"katalog-uji"},409);
  assert.deepEqual((await db.product.findUniqueOrThrow({where:{id:other.id}})).gambarTambahan,gallery);
  await save(p,{...configure,version:0,catalogDescription:"Tertimpa"},409);
  await save(p,{version:1,catalogSlug:"alamat-baru"},409);
  for(const bad of [
    {weightGrams:0,lengthMm:1,widthMm:1,heightMm:1},
    {weightGrams:1.5,lengthMm:1,widthMm:1,heightMm:1},
    {weightGrams:10000001,lengthMm:1,widthMm:1,heightMm:1},
    {variants:[{id:red,weightGrams:20}]},
    {variants:[{id:777777,retailPublished:true}]},
    {secret:"x"},
  ]) await save(p,{version:1,...bad},bad.variants?.[0]?.id===777777?404:400);
  assert.equal((await read(p)).product.catalogVersion,1);
  const snapshot=await db.product.findUniqueOrThrow({where:{id:p.id},include:{variants:true}});
  const logs=await db.activityLog.count({where:{entity:"Katalog Produk",entityId:String(p.id)}});
  let interrupted=false;
  const broken=db.$extends({query:{activityLog:{create:async()=>{interrupted=true;throw Error("Simulasi audit");}}}});
  try {setDatabase(broken);await save(p,{version:1,catalogDescription:"tidak tersimpan",posEnabled:false},500);} finally {setDatabase(db);}
  assert(interrupted);
  assert.deepEqual(await db.product.findUniqueOrThrow({where:{id:p.id},include:{variants:true}}),snapshot);
  assert.equal(await db.activityLog.count({where:{entity:"Katalog Produk",entityId:String(p.id)}}),logs);
  const write=description=>()=>call(route,"PUT",1,{version:1,catalogDescription:description},param(p));
  assert.deepEqual(await concurrent(p.id,write("Sesi A"),write("Sesi B")),[200,409]);
  assert.equal((await read(p)).product.catalogVersion,2);
  await request(category,"DELETE",1,{id:first.id,version:first.version},409);
  await request(category,"PATCH",1,{id:first.id,version:first.version,active:false});
  assert.equal((await request("katalog-retail")).length,1);
  await request(category,"PATCH",1,{id:first.id,version:first.version+1,active:true});
  assert.equal((await request("katalog-retail")).length,1);
  await request(price,"PUT",1,{basis:"gross",version:1,rules:[{variantId:blue,mode:"OFF",amount:null}]},200,param(p));
  assert.deepEqual(await request("katalog-retail"),[]);
  await request(price,"PUT",1,{basis:"gross",version:2,rules:[{variantId:blue,mode:"INHERIT",amount:null}]},200,param(p));
  const oldName=p.nama_produk;
  await request("produk","PATCH",1,{id:p.id,nama_produk:"KATALOG NAMA BARU"});
  assert.equal((await read(p)).product.catalogSlug,"katalog-uji");
  await request("produk/[id]/variants","POST",2,{name:"Hijau"},201,param(p));
  assert.equal((await read(p)).product.variants.at(-1).retailPublished,false);
  const redPhoto="https://uji.invalid/produk/uji/merah.jpg";
  await request("produk/[id]/variants","PATCH",1,{variantId:red,gambar:redPhoto},200,param(p));
  const removedBefore=removed.length;
  await request("produk/[id]/variants","PATCH",1,{variantId:red,gambar:photo},200,param(p));
  assert(removed.slice(removedBefore).includes(redPhoto));
  const sharedBefore=removed.length;
  await request("produk/[id]/variants","PATCH",1,{variantId:blue,gambar:"https://uji.invalid/produk/uji/biru-baru.jpg"},200,param(p));
  assert(!removed.slice(sharedBefore).includes(photo));
  await request("produk/[id]/variants","PATCH",1,{variantId:blue,gambar:"https://luar.invalid/foto"},400,param(p));
  assert.equal((await db.productVariant.findUniqueOrThrow({where:{id:blue}})).gambar,"https://uji.invalid/produk/uji/biru-baru.jpg");
  await request(price,"PUT",1,{basis:"gross",version:3,rules:[{variantId:red,mode:"OWN",amount:3900}]},200,param(p));
  await save(p,{version:2,variants:[{id:red,retailPublished:true}]});
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru","Merah"]);
  await request("produk/[id]/variants","PATCH",1,{variantId:red,gambar:null},200,param(p));
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru"]);
  await request("produk/[id]/variants","PATCH",1,{variantId:red,gambar:"https://uji.invalid/produk/uji/merah-baru.jpg"},200,param(p));
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru","Merah"]);
  await save(p,{version:3,weightGrams:null,lengthMm:null,widthMm:null,heightMm:null});
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru","Merah"]);
  await save(p,{version:4,...m});
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru","Merah"]);
  await request("produk/[id]/variants","PATCH",1,{variantId:red,mtoStatus:"HIDDEN"},200,param(p));
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Biru"]);
  await request("produk/[id]/variants","PATCH",1,{variantId:red,mtoStatus:null},200,param(p));
  await request(price,"PUT",1,{basis:"gross",version:4,rules:[{variantId:blue,mode:"OFF",amount:null}]},200,param(p));
  assert.deepEqual((await request("katalog-retail"))[0].options.map(o=>o.name),["Merah"]);
  await request(price,"PUT",1,{basis:"gross",version:5,rules:[{variantId:blue,mode:"INHERIT",amount:null}]},200,param(p));
  const setStatus=async (status)=>request("produk","PATCH",1,{id:p.id,nama_produk:"KATALOG NAMA BARU",
    mtoStatus:status,mtoMin:4,mtoMax:7});
  await setStatus("UNAVAILABLE");
  assert((await request("katalog-retail"))[0].options.every(o=>o.available===false));
  assert.deepEqual(filterRetailProducts(parseRetailCatalog(await request("katalog-retail")),"","","unavailable","newest").map(row=>row.slug),["katalog-uji"]);
  await setStatus("PRE_ORDER");
  assert((await request("katalog-retail"))[0].options.every(o=>o.status==="PRE_ORDER"));
  await setStatus("HIDDEN");
  assert.deepEqual(await request("katalog-retail"),[]);
  assert.deepEqual(parseRetailCatalog(await request("katalog-retail")),[]);
  await setStatus("AVAILABLE");
  await request("produk","PATCH",1,{id:p.id,action:"arsipkan"});
  assert.deepEqual(await request("katalog-retail"),[]);
  await request("produk","PATCH",1,{id:p.id,action:"batalkanArsip"});
  assert.equal((await request("katalog-retail"))[0].options.length,2);
  const checkout={cart:[{productId:p.id,variantId:blue,quantity:1,harga:3500,
    mto:(await read(p)).readiness.options[0].mto}],nama_pembeli:"KATALOG POS"};
  const sale=await request("transaksi","POST",1,checkout,201);
  const previous=await db.transactionItem.findFirstOrThrow({where:{transactionId:sale.id}});
  const documentText=async()=>{
    const trx=(await request("transaksi","GET",1)).find(row=>row.id===sale.id);
    const {createA4DocumentBlob}=load("@/lib/notaDocument");
    const {tuliskanStruk}=load("@/lib/strukTermalCanvas");
    const {buatHtmlLabel}=load("@/lib/labelPacking");
    const pack=(await request("packing","GET",1)).find(row=>row.id===sale.id);
    const label=buatHtmlLabel({namaToko:trx.nama_pembeli,nomorNota:"TRX-"+trx.trxNumber,
      baris:pack.items.map(row=>({...row,namaProduk:row.nama_produk}))});
    let lines=[];
    const ctx=new Proxy({fillText:text=>lines.push(String(text)),measureText:text=>({width:text.length*5})},
      {get:(object,key)=>object[key]??(()=>{})});
    global.document={createElement:()=>({getContext:()=>ctx,toBlob:callback=>callback(new Blob())})};
    const rendered={label};
    try {
      for(const mode of ["nota","surat-jalan"]){
        lines=[];await createA4DocumentBlob({},trx,mode,"image/jpeg",false);rendered[mode]=lines.join(" ");
        lines=[];tuliskanStruk(ctx,{transaksi:trx,toko:{},mode},null);rendered["termal"+mode]=lines.join(" ");
      }
    } finally {delete global.document;}
    return rendered;
  };
  const originalDocs=await documentText();
  const originalReport=await request("laporan","GET",1);
  await request(category,"PATCH",1,{id:first.id,version:first.version+2,name:"Bando Uji Baru",slug:"bando-uji-baru"});
  const phone="08000000213";
  const manualLine={productId:p.id,variantId:blue,quantity:1,mto:checkout.cart[0].mto};
  const manualRequest=await request("request-pesanan","POST",0,{customerName:"KATALOG MANUAL",phone,items:[manualLine]},201);
  const pending=await db.orderRequest.findUniqueOrThrow({where:{code:manualRequest.code},include:{items:true}});
  const cartLines=[...checkout.cart,{productId:other.id,quantity:1}];
  await request("cart","PUT",1,{scope:"pos",items:cartLines});
  await save(p,{version:5,posEnabled:false});
  assert.equal((await request("produk?pos=1","GET",1)).some(row=>row.id===p.id),false);
  assert.equal((await request("produk?public=1")).some(row=>row.id===p.id),true);
  const cart=await request("cart?scope=pos","GET",1);
  assert(cart.items.some(row=>row.productId===p.id && row.stale));
  assert(cart.items.some(row=>row.productId===other.id && !row.stale));
  await request("cart","PUT",1,{scope:"pos",items:cartLines},409);
  await save(other,{version:1,posEnabled:false});
  await request("produk","PATCH",1,{id:other.id,nama_produk:other.nama_produk,stok:0});
  const oldStockCart=await request("cart?scope=pos","GET",1);
  assert(oldStockCart.items.some(row=>row.productId===other.id && row.stale && row.quantity===1));
  await request("produk","PATCH",1,{id:other.id,nama_produk:other.nama_produk,stok:1});
  await save(other,{version:2,posEnabled:true});
  await request("transaksi","POST",1,checkout,409);
  await request("request-pesanan","PATCH",2,{action:"accept",id:pending.id,
    updatedAt:pending.updatedAt.toISOString(),prices:[{itemId:pending.items[0].id,unitPrice:3900}]},409);
  await request("request-pesanan","POST",0,{customerName:"KATALOG MANUAL LAGI",phone:"08000000214",items:[manualLine]},201);
  assert.equal((await db.transactionItem.findUniqueOrThrow({where:{id:previous.id}})).subtotal,previous.subtotal);
  await request("transaksi","PATCH",1,{id:sale.id,cart:checkout.cart});
  const after=await db.transactionItem.findUniqueOrThrow({where:{id:previous.id}});
  assert.deepEqual(after,previous);
  assert.deepEqual(await documentText(),originalDocs);
  assert.deepEqual(await request("laporan","GET",1),originalReport);
  await save(p,{version:6,retailEnabled:false});
  assert.deepEqual(await request("katalog-retail"),[]);
  await save(p,{version:7,posEnabled:true});
  await save(p,{version:8,retailEnabled:true});
  assert.equal((await request("katalog-retail"))[0].options.length,2);
  await request(category,"DELETE",1,{id:first.id,version:first.version+3},409);
  assert.equal(oldName,"KATALOG UJI");
  console.log("Katalog kategori, ukuran, kesiapan, varian, publikasi, konflik, privasi, POS dan histori OK");
};
