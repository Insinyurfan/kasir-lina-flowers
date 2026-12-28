/* eslint-disable @typescript-eslint/no-require-imports -- dipanggil klaster uji sementara */
module.exports=async function ujiMto({db,call,request,assert,concurrent}){
  const {load}=require("./uji-akses.cjs");
  const {availability,production,validFields,statuses}=load("@/lib/mto");
  const {clearRateLimit}=load("@/lib/rateLimit");
  clearRateLimit("pesanan:verifikasi:unknown");
  clearRateLimit("pesanan:ip:unknown");
  const base={fulfillment:"MTO",mtoStatus:"AVAILABLE"};
  for(const parent of Object.keys(statuses)) for(const child of [null,...Object.keys(statuses)]){
    const state=availability({...base,mtoStatus:parent,mtoMin:3,mtoMax:5},{mtoStatus:child,mtoMin:5,mtoMax:7});
    assert.equal(state.status,["HIDDEN","UNAVAILABLE","PRE_ORDER","AVAILABLE"].find(s=>[parent,child].includes(s)));
  }
  for(const [mtoMin,mtoMax] of [[2,null],[1.5,3],[-1,2],[3,2]]) assert(!validFields({mtoMin,mtoMax}));
  assert(!validFields({mtoStatus:"PRE_ORDER"}));
  assert.equal(availability({...base,isArchived:true}).status,"HIDDEN");
  assert.equal(availability({...base,mtoStatus:"BAD"}).status,"HIDDEN");
  assert.equal(production([{mto:availability({...base,mtoMin:2,mtoMax:6})},{mto:availability({...base,mtoMin:4,mtoMax:5})}]),"Produksi 4–6 hari kalender");
  const get=async(id)=>db.product.findUniqueOrThrow({where:{id}});
  const make=(extra,status=201,role=1)=>request("produk","POST",role,{nama_produk:"Bando MTO",harga:4000,...extra},status);
  const edit=(p,fields,status=200,role=1)=>request("produk","PATCH",role,{id:p.id,nama_produk:p.nama_produk,...(role===1?{harga:p.harga}:{}),...fields},status);
  const api="produk/[id]/variants";
  const list=()=>request("produk?public=1");
  const find=async p=>(await list()).find(x=>x.id===p.id);
  const trace=()=>Promise.all(["transaction","transactionItem","payment","notification","activityLog"].map(t=>db[t].count()));
  for(const role of [0,2,3]) await make(base,role?403:401,role);
  await make({...base,mtoMin:3,mtoMax:1},400);
  const p=await make(base);
  const q={status:"AVAILABLE",min:2,max:4};
  assert.equal(p.stok,0);
  assert(p.mtoStockUnknown);
  const simple={productId:p.id,quantity:2,harga:4000,mto:q};
  assert.deepEqual((await find(p)).mto,q);
  await edit(p,{stok:99999,mtoStatus:"HIDDEN"},403,2);
  await edit(p,{stok:99999},200,2);
  assert.equal((await get(p.id)).stok,0);
  await edit(p,{fulfillment:"LEGACY",stok:99999},400);
  const product=await make({...base,nama_produk:"Bando warna",variants:[
    {name:"Biru"},{name:"Hijau",mtoStatus:"HIDDEN"},{name:"Merah",mtoStatus:"UNAVAILABLE"}
  ]});
  const id=product.id;
  const param={id:String(id)};
  const blue=product.variants[0].id;
  const vrow={...simple,productId:id,variantId:blue};
  const view=await find(product);
  assert.deepEqual(view.variants.map(v=>v.name),["Biru","Merah"]);
  assert.doesNotMatch(JSON.stringify(view),/stok|harga|priceModifier|Hijau|fulfillment/i);
  await request(api,"POST",2,{name:"Gagal",mtoStatus:"AVAILABLE"},403,param);
  await request(api,"POST",2,{name:"Baru"},201,param);
  await request(api,"PATCH",1,{variantId:blue,name:"Biru",mtoMin:5,mtoMax:7},200,param);
  await edit(product,{mtoStatus:"PRE_ORDER",mtoMin:6,mtoMax:8},400);
  await edit(product,{mtoMin:3,mtoMax:5});
  assert.equal((await find(product)).variants[0].mto.min,5);
  await request(api,"PATCH",1,{variantId:blue,name:"Biru",mtoMin:null,mtoMax:null},200,param);
  assert.equal((await find(product)).variants[0].mto.min,3);
  await edit(product,{mtoMin:null,mtoMax:null});
  const legacy=await make({nama_produk:"Lama MTO",stok:99999});
  await edit(legacy,{...base,mtoStatus:"UNAVAILABLE"});
  await request("produk","PATCH",2,{id:legacy.id,nama_produk:"Nama berubah",stok:0});
  const renamed=await get(legacy.id);
  assert.deepEqual([renamed.stok,renamed.mtoStatus,renamed.harga,renamed.barcode],[99999,"UNAVAILABLE",legacy.harga,legacy.barcode]);
  assert.equal((await find(legacy)).tersedia,false);
  assert.equal((await get(legacy.id)).stok,99999);
  await edit(legacy,{fulfillment:"LEGACY",stok:100,confirmStock:true});
  const closed=await make({...base,nama_produk:"Semua tertutup",variants:[{name:"Lila",mtoStatus:"HIDDEN"}]});
  assert.equal(await find(closed),undefined);
  assert(!(await request("produk?tamu=1","GET",3)).some(item=>item.id===closed.id));
  const old={productId:legacy.id,quantity:1,harga:5000};
  const save=(items,status=200)=>request("cart","PUT",5,{scope:"pos",items},status);
  await save([{...vrow,hargaBase:3500,hargaBaseAsli:4000}]);
  assert.equal((await request("cart?scope=pos","GET",5)).items[0].hargaBase,3500);
  await save([{...vrow,hargaBase:3500.9,hargaBaseAsli:4000}],400);
  for(const n of [1,12,13,24,25,99,100,7200]){
    const lines=[{...vrow,quantity:n,label:"A"},{...vrow,quantity:n,label:"B",satuanPesan:"lusin"}];
    await save(lines);
    const cart=await request("cart?scope=pos","GET",5);
    assert.deepEqual(cart.items.map(i=>[i.quantity,i.label,i.stale]),[[n,"A",false],[n,"B",false]]);
  }
  for(const quantity of [0,-1,0.9,2147483648]) await save([{...simple,quantity}],400);
  await save([{...vrow,variantId:product.variants[1].id}],409);
  await save([{...simple,variantId:blue}],409);
  const originalCart=(await request("cart?scope=produk","GET",3)).items.map(({productId,quantity})=>({productId,quantity}));
  const cart3=await request("cart","PUT",3,{scope:"produk",items:[{productId:p.id,quantity:7200}]});
  assert.equal(cart3.items[0].quantity,7200);
  assert.doesNotMatch(JSON.stringify(cart3),/stok|harga|priceModifier/i);
  await request("cart","DELETE",3,{scope:"produk"});
  await request("cart","PUT",3,{scope:"produk",items:originalCart});
  await edit(product,{mtoStatus:"HIDDEN"});
  assert.equal(await find(product),undefined);
  assert((await request("cart?scope=pos","GET",5)).items.every(i=>i.stale));
  await edit(product,{mtoStatus:"AVAILABLE"});
  const sell=(cart,status=201,extra={})=>request("transaksi","POST",2,{cart,...extra},status);
  for(const bad of [{...simple,quantity:0.5},{...simple,harga:2147483647},{...simple,quantity:0}]) await sell([bad],400);
  await sell([simple,{...simple,harga:1073741823}],400);
  await sell([{...simple,mto:undefined}],409,{adjustStock:false});
  const settings=await db.storeSetting.findFirst();
  await request("pengaturan","POST",1,{mtoMin:3,mtoMax:5});
  const changed=await db.storeSetting.findFirst();
  assert.deepEqual({...changed,mtoMin:2,mtoMax:4},settings);
  const before=await trace();
  await sell([old,simple],409);
  assert.deepEqual(await trace(),before);
  assert.equal((await get(legacy.id)).stok,100);
  await request("pengaturan","POST",1,{mtoMin:2,mtoMax:4});
  const sale=await sell([old,{...simple,quantity:7200},vrow]);
  assert.equal(sale.total_harga,28813000);
  assert.deepEqual(sale.items[1].mto,q);
  assert.equal((await get(legacy.id)).stok,99);
  assert.equal((await get(p.id)).stok,0);
  await sell([old,simple],201,{adjustStock:false});
  assert.equal((await get(legacy.id)).stok,99);
  const route="request-pesanan";
  const phone="08000000001";
  const submit=(items,status=201)=>request(route,"POST",0,{items,phone,customerName:"Simulasi"},status);
  await submit([{...vrow,variantId:null}],400);
  const past=await submit([old]);
  const oldOrder=await db.orderRequest.findUniqueOrThrow({where:{code:past.code},include:{items:true}});
  await edit(legacy,base);
  await request(route,"PATCH",2,{id:oldOrder.id,updatedAt:oldOrder.updatedAt.toISOString(),action:"accept",
    prices:[{itemId:oldOrder.items[0].id,unitPrice:4000}]},409);
  const denied=await request(route,"PATCH",2,{id:oldOrder.id,updatedAt:oldOrder.updatedAt.toISOString(),
    action:"reject",rejectionReason:"Perubahan mode"});
  assert.equal(denied.status,"Ditolak");
  await edit(legacy,{fulfillment:"LEGACY",stok:99,confirmStock:true});
  const order=await submit([simple,old]);
  const read=()=>db.orderRequest.findUniqueOrThrow({where:{code:order.code},include:{items:true}});
  const pending=await read();
  const decide=row=>({id:row.id,action:"accept",updatedAt:row.updatedAt.toISOString(),prices:row.items.map(i=>({itemId:i.id,unitPrice:4500}))});
  await edit(p,{mtoStatus:"UNAVAILABLE"});
  const unchanged=await trace();
  await request(route,"PATCH",2,decide(pending),409);
  assert.deepEqual(await trace(),unchanged);
  assert.deepEqual(await read(),pending);
  const delay={status:"PRE_ORDER",min:4,max:7};
  await edit(p,{mtoStatus:"PRE_ORDER",mtoMin:4,mtoMax:7});
  await request(route,"PATCH",2,decide(pending),409);
  await request(route,"PUT",0,{phone,code:order.code,updatedAt:pending.updatedAt.toISOString(),items:[{...simple,mto:delay},old]});
  const accepted=await request(route,"PATCH",2,decide(await read()));
  const lines=await db.transactionItem.findMany({where:{transactionId:accepted.transaction.id}});
  assert.deepEqual(lines.find(i=>i.productId===p.id).mto,delay);
  assert.equal((await get(legacy.id)).stok,98);
  assert.equal((await get(p.id)).stok,0);
  await request("packing","PATCH",2,{transactionItemId:lines[0].id,checked:true});
  await request("transaksi","PATCH",2,{id:accepted.transaction.id,status_pengiriman:"Dikirim"});
  await request("transaksi","PATCH",1,{id:sale.id,cart:[old,{...simple,quantity:7200},vrow]});
  assert.deepEqual((await db.transactionItem.findUniqueOrThrow({where:{id:sale.items[1].id}})).mto,q);
  await edit(p,{mtoStatus:"AVAILABLE",mtoMin:null,mtoMax:null});
  for(const changeFirst of [true,false]){
    const sellMixed=()=>call("transaksi","POST",2,{cart:[simple,old]});
    for(const global of [false,true]){
      const update=global ? ()=>call("pengaturan","POST",1,{mtoMin:4,mtoMax:6}) :
        ()=>call("produk","PATCH",1,{id:p.id,nama_produk:p.nama_produk,harga:4000,mtoStatus:"UNAVAILABLE"});
      const stock=(await get(legacy.id)).stok;
      const result=await concurrent(global?null:p.id,...(changeFirst?[update,sellMixed]:[sellMixed,update]));
      assert.deepEqual(result,changeFirst?[200,409]:[201,200]);
      assert.equal((await get(legacy.id)).stok,stock-(changeFirst?0:1));
      if(global) await request("pengaturan","POST",1,{mtoMin:2,mtoMax:4});
      else await edit(p,base);
    }
    const {code}=await submit([vrow]);
    const started=await db.orderRequest.findUniqueOrThrow({where:{code},include:{items:true}});
    const accept=()=>call(route,"PATCH",2,decide(started));
    const close=()=>call(api,"PATCH",1,{variantId:blue,name:"Biru",mtoStatus:"UNAVAILABLE"},param);
    const result=await concurrent(id,...(changeFirst?[close,accept]:[accept,close]));
    assert.deepEqual(result,changeFirst?[200,409]:[200,200]);
    if(changeFirst) {
      const current=await db.orderRequest.findUniqueOrThrow({where:{code},include:{items:true}});
      assert.deepEqual(current,started);
      const item=(await request(route,"GET",2)).find(r=>r.code===code).items[0];
      assert(item.changed && item.currentMto.status==="UNAVAILABLE");
    }
    await request(api,"PATCH",1,{variantId:blue,name:"Biru",mtoStatus:null},200,param);
  }
  clearRateLimit("pesanan:ip:unknown");
  await db.product.createMany({data:Array.from({length:51},(_,i)=>({...base,stok:0,nama_produk:"ZZ Uji "+i,harga:1}))});
  const sample={nama_produk:{startsWith:"ZZ Uji "}};
  const many=(await db.product.findMany({where:sample})).map(r=>({...simple,productId:r.id}));
  await submit(many,400);
  await submit(many.slice(0,50));
  await submit([{...simple,quantity:2147483647},simple],400);
  await db.product.updateMany({where:sample,data:{isArchived:true}});
  console.log("MTO status, hari, hak akses, cart, pesanan campuran, histori dan produksi manual OK");
}
