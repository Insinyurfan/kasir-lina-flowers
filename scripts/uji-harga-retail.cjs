/* eslint-disable @typescript-eslint/no-require-imports -- Hanya dijalankan lewat klaster sementara. */
module.exports=async function ujiHarga({db,call,request,assert,concurrent}) {
  const {load,setDatabase}=require("./uji-akses.cjs");
  const {faktorPcs,hitungHargaSatuan,formatQtySatuan}=load("@/lib/satuan");
  const {checkUnits,retailTotal}=load("@/lib/hargaRetail");
  assert.deepEqual(["pcs","lusin","setengah_gross","gross","ikat","constructor"].map(faktorPcs),[1,12,72,144,null,null]);
  assert(checkUnits("pcs",[{code:"pcs",active:true,factor:144}]));
  assert.equal(hitungHargaSatuan(280000,"gross","lusin")*3,69999);
  assert.equal(formatQtySatuan(3,"setengah_gross"),"1½ Gross");
  assert.equal(retailTotal([{quantity:1,unitPrice:2147483647},{quantity:1,unitPrice:1}]),null);
  const route="produk/[id]/harga-retail";
  const variantRoute="produk/[id]/variants";
  const param=p=>({id:String(p.id)});
  const read=p=>request(route,"GET",1,undefined,200,param(p));
  const own=(amount,variantId=null)=>({variantId,amount,mode:"OWN"});
  const off=(variantId=null)=>({variantId,amount:null,mode:"OFF"});
  const inherit=variantId=>({...off(variantId),mode:"INHERIT"});
  const payload=(p,version,rules)=>({basis:p.satuanHarga,version,rules});
  const save=(p,v,rules,status=200)=>request(route,"PUT",1,payload(p,v,rules),status,param(p));
  const quote=(p,body,status=200)=>request(route+"/pratinjau","POST",1,body,status,param(p));
  const make=(name,extra={})=>request("produk","POST",1,{
    nama_produk:name,harga:216000,satuanHarga:"gross",stok:99999,barcode:"R-"+name,...extra
  },201);
  const p=await make("UJI RETAIL");
  const pending=await read(p);
  assert.equal(pending.version,0);
  assert.equal((await quote(p,{quantity:1})).subtotal,null);
  assert.equal(await db.productUnit.count(),0);
  const bad=await make("UJI IKAT",{satuanHarga:"ikat"});
  assert.match((await read(bad)).unitIssue,/Konversi/);
  await save(bad,0,[own(2222)],400);
  await request("produk","DELETE",1,{id:bad.id});
  const mixed={id:p.id,nama_produk:"JANGAN",variants:[{name:"Salah",retailPrice:3}]};
  await request("produk","PATCH",2,mixed,403);
  await request("produk","PATCH",1,mixed,400);
  await request(variantRoute,"POST",2,{name:"Sisipan",mode:"OWN"},403,param(p));
  for(const price of [0,-2,1.5,null,2147483648,"3000"]) await save(p,0,[own(price)],400);
  await save(p,0,[inherit(null)],400);
  for(const v of [0,1]){
    const write=amount=>()=>call(route,"PUT",1,payload(p,v,[own(amount)]),param(p));
    assert.deepEqual(await concurrent(p.id,write(3000),write(3200)),[200,409]);
    assert.equal((await read(p)).version,v+1);
  }
  for(const quantity of [1,12,13,24,25,99,100,7200]) {
    const result=await quote(p,{quantity});
    assert.equal(result.subtotal,3000*quantity);
    assert.equal(result.blocked,null);
  }
  for(const quantity of [0,1.5,-1,2147483648,720000]) await quote(p,{quantity},400);
  for(const extra of [{channel:"POS"},{amount:1},{subtotal:1},{unit:"gross"},{variantId:77777}]) {
    await quote(p,{quantity:1,...extra},400);
  }
  const state=()=>Promise.all([read(p),db.activityLog.count(),db.productPrice.count()]);
  const before=await state();
  let interrupted=false;
  const broken=db.$extends({query:{activityLog:{create:async()=>{interrupted=true;throw Error("Simulasi");}}}});
  try {setDatabase(broken);await save(p,2,[own(9900)],500);} finally {setDatabase(db);}
  assert(interrupted);
  assert.deepEqual(await state(),before);
  const log=await db.activityLog.findFirstOrThrow({where:{entity:"Harga Retail"},orderBy:{id:"desc"}});
  assert.equal(log.actorId,1);
  assert.equal(log.metadata.after[0].amount,3000);
  assert((await request("log-aktivitas","GET",2)).every(row=>row.metadata===null));
  const issue=await make("UJI WARNA",{stok:0,fulfillment:"MTO",mtoStatus:"AVAILABLE",
    variants:[{name:"Merah",priceModifier:87123},{name:"Biru"},{name:"Hijau"}]});
  const [red,blue,green]=issue.variants.map(v=>v.id);
  const config=await save(issue,0,[own(3000),own(3500,red),inherit(blue)]);
  assert.deepEqual(config.options.map(o=>o.effective),[3000,3500,3000,null]);
  await quote(issue,{quantity:2},400);
  await save(p,2,[own(1234),own(999,red)],400);
  assert.deepEqual(await state().then(s=>s[0]),before[0]);
  await save(issue,1,[own(456789),off(red)]);
  const color=id=>quote(issue,{quantity:1,variantId:id});
  assert.equal((await color(blue)).unitPrice,456789);
  assert.equal((await color(red)).unitPrice,null);
  assert.equal((await color(green)).unitPrice,null);
  await request(variantRoute,"POST",2,{name:"Baru"},201,param(issue));
  assert.equal((await read(issue)).options.at(-1).effective,null);
  for(const [url,user] of [["produk?public=1",0],["produk?tamu=1",3],["produk",2]]) {
    const item=(await request(url,"GET",user)).find(row=>row.id===issue.id);
    assert(item);
    assert.doesNotMatch(JSON.stringify(item),/456789|retailPrices|retailUnits|INHERIT/);
    if(user!==2) assert.doesNotMatch(JSON.stringify(item),/87123|216000|harga|stok/i);
  }
  await request("cart","PUT",3,{scope:"produk",items:[{productId:issue.id,quantity:2}]});
  assert.doesNotMatch(JSON.stringify(await request("cart?scope=produk","GET",3)),/456789|87123|216000|harga|stok/i);
  const oldGuest=await db.product.findFirstOrThrow({where:{barcode:"K002"}});
  await request("cart","PUT",3,{scope:"produk",items:[{productId:oldGuest.id,quantity:2}]});
  const update=fields=>request("produk","PATCH",1,{id:issue.id,nama_produk:issue.nama_produk,...fields});
  for(const mtoStatus of ["UNAVAILABLE","HIDDEN","PRE_ORDER","AVAILABLE"]){
    await update({mtoStatus,mtoMin:4,mtoMax:7});
    assert.equal(Boolean((await color(blue)).blocked),["UNAVAILABLE","HIDDEN"].includes(mtoStatus));
  }
  // Harga penanda privat tidak boleh muncul ketika pengguna memeriksa request lama.
  const {clearRateLimit}=load("@/lib/rateLimit");
  clearRateLimit("pesanan:ip:unknown");
  clearRateLimit("pesanan:verifikasi:unknown");
  const orders="request-pesanan";
  const phone="08000000007";
  const line={productId:issue.id,variantId:blue,quantity:2,mto:{status:"AVAILABLE",min:4,max:7}};
  const {code}=await request(orders,"POST",0,{customerName:"UJI HARGA",phone,items:[line]},201);
  const pendingOrder=await db.orderRequest.findUniqueOrThrow({where:{code},include:{items:true}});
  const verify=()=>request(orders,"POST",0,{action:"verify",code,phone});
  const privateValues=/456789|87123|216000|retailPrices|pcsFactor/;
  assert.doesNotMatch(JSON.stringify(await verify()),privateValues);
  assert.doesNotMatch(JSON.stringify(await request(orders+"?orderan="+code)),privateValues);
  const error=await request(route+"/pratinjau","POST",3,{quantity:2},403,param(issue));
  assert.doesNotMatch(JSON.stringify(error),privateValues);
  await save(issue,2,[off()]);
  const accepted=await request(orders,"PATCH",2,{action:"accept",id:pendingOrder.id,
    updatedAt:pendingOrder.updatedAt.toISOString(),prices:[{itemId:pendingOrder.items[0].id,unitPrice:4200}]});
  const agreed=await verify();
  assert.equal(agreed.totalPrice,8400);
  assert.doesNotMatch(JSON.stringify(agreed),privateValues);
  const tracked=await request(orders,"POST",0,{action:"track",phone,trx:"TRX-"+agreed.trxNumber});
  assert.doesNotMatch(JSON.stringify(tracked),privateValues);
  const sold=await db.transactionItem.findFirstOrThrow({where:{transactionId:accepted.transaction.id}});
  assert.equal(sold.pcsFactor,1);
  assert.deepEqual(sold.mto,line.mto);
  assert.equal((await color(blue)).unitPrice,null);
  await save(issue,3,[own(3000)]);
  const u={productId:p.id,code:"pcs",factor:1};
  const price={productId:p.id,unitCode:"pcs",channel:"RETAIL",mode:"OWN",amount:20};
  for(const data of [u,{...u,code:"ikat"},{...u,code:"lusin",factor:0},{...u,code:"lusin",factor:144}]) {
    await assert.rejects(db.productUnit.create({data}),e=>["P2002","P2004","P2010","P2000"].includes(e.code)||/check constraint/.test(e.message));
  }
  for(const data of [price,{...price,productId:issue.id,variantId:red},{...price,variantId:red},
    {...price,productId:issue.id,variantId:green,amount:0},{...price,productId:issue.id,unitCode:"lusin"}]) {
    await assert.rejects(db.productPrice.create({data}),e=>["P2002","P2003","P2004"].includes(e.code)||/check constraint/.test(e.message));
  }
  await request("produk","DELETE",1,{id:p.id},409);
  await request("produk/[id]","DELETE",1,{id:p.id},409,param(p));
  await request(variantRoute,"DELETE",1,{variantId:red},409,param(issue));
  await request("produk","PATCH",1,{id:issue.id,nama_produk:issue.nama_produk,variants:[]},409);
  await update({action:"arsipkan"});
  assert((await color(blue)).blocked);
  await update({action:"batalkanArsip"});
  assert.equal((await color(blue)).subtotal,3000);
  const cart=[{productId:p.id,quantity:3,satuanPesan:"setengah_gross",harga:108000,label:"A"},
    {productId:p.id,quantity:3,satuanPesan:"lusin",harga:23333,label:"B"},
    {...line,harga:4100,satuanPesan:"pcs"}];
  const mixedSale=await request("transaksi","POST",2,{cart,nama_pembeli:"POS RETAIL"},201);
  const readSale=()=>db.transaction.findUniqueOrThrow({where:{id:mixedSale.id},include:{
    items:{orderBy:{id:"asc"}},payments:true}});
  const purchase=await readSale();
  assert.deepEqual(purchase.items.map(i=>[i.pcsFactor,i.subtotal]),[[72,324000],[12,69999],[1,8200]]);
  assert.equal(purchase.payments[0].nominal,402199);
  assert.equal((await db.product.findUniqueOrThrow({where:{id:issue.id}})).stok,0);
  assert.equal((await db.product.findUniqueOrThrow({where:{id:p.id}})).stok,99993);
  await save(p,2,[own(3900)]);
  await request("transaksi","PATCH",1,{id:mixedSale.id,cart});
  await request("produk","PATCH",1,{id:p.id,action:"arsipkan"});
  assert.deepEqual((await readSale()).items,purchase.items);
  assert.deepEqual((await readSale()).payments,purchase.payments);
  await request("produk","PATCH",1,{id:p.id,action:"batalkanArsip"});
  const manual=await request("transaksi","POST",1,{adjustStock:false,cart:[
    {productId:p.id,quantity:1,harga:216000,satuanPesan:"gross"},
    {productId:p.id,quantity:1,harga:4100}]},201);
  assert.deepEqual(manual.items.map(i=>i.pcsFactor),[144,null]);

  const special=await make("UJI PATOKAN",{satuanHarga:"pcs",harga:4000,variants:[{name:"Koral",priceModifier:5000}]});
  await save(special,0,[own(32000),inherit(special.variants[0].id)]);
  for (const [customerName,variantId,price] of [["UJI DASAR",0,4500],["UJI MERAH",0,4500],["UJI MERAH",special.variants[0].id,4200]]) {
    await request("harga-pelanggan","POST",2,{customerName,productId:special.id,variantId,price});
  }
  console.log("Retail aturan, faktor, hak akses, privasi, konflik versi, audit, FK dan arsip OK");
}
