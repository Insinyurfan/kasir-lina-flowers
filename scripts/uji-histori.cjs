/* eslint-disable @typescript-eslint/no-require-imports -- Dijalankan dari uji-integrasi-akses.cjs. */
module.exports = async function history({db,call,request,assert}) {
  const {removed} = require("./uji-akses.cjs");
  const create = (nama_produk, extra={}) => db.product.create({data:{nama_produk,harga:4000,stok:99999,...extra}});
  const alfa = await create("Alfa",{gambar:"https://uji.invalid/produk/uji/alfa.png"});
  const beta = await create("Beta",{harga:216000,satuanHarga:"gross"});
  const merah = await db.productVariant.create({data:{productId:beta.id,name:"Merah"}});
  const cart = [
    {productId:alfa.id,quantity:2,harga:4000,satuanPesan:"pcs"},
    {productId:beta.id,quantity:2,harga:18000,satuanPesan:"lusin",variantId:merah.id,variantName:"Merah",label:"AB"},
  ];
  const sale = await request("transaksi","POST",2,{cart,metode_pembayaran:"Tunai",nama_pembeli:"POS08"},201);
  const read = () => db.transaction.findUnique({where:{id:sale.id},include:{items:{orderBy:{id:"asc"}},payments:true}});
  const before = await read();
  const afterSale = await db.product.findUnique({where:{id:beta.id}});
  function check(row) {
    assert.equal(row.total_harga,44000);
    assert.equal(row.payments.reduce((a,p)=>a+p.nominal,0),44000);
    assert.deepEqual(row.items.map(i=>i.subtotal),[8000,36000]);
  }
  check(before);
  assert.throws(()=>check({...before,items:before.items.slice(1)}),assert.AssertionError);
  const orderProduct = await create("Pesanan");
  const order = await db.orderRequest.create({data:{
    customerName:"Simulasi",code:"UJI-H1",phone:"00000000",totalPrice:4000,
    items:{create:{productId:orderProduct.id,productName:"Pesanan",quantity:1,unitPrice:4000,subtotal:4000}}
  }});
  const del = (id,status=409,byId=false) => request(byId?"produk/[id]":"produk","DELETE",1,{id},status,{id:String(id)});
  console.log("POS-08 kontrol kehilangan baris terdeteksi");
  await del(alfa.id);
  await del(beta.id,409,true);
  assert.deepEqual(await read(),before);
  assert.equal(removed.length,0);
  for(const status of ["Menunggu","Ditolak","Diterima"]){
    await db.orderRequest.update({where:{id:order.id},data:{status}});
    await del(orderProduct.id);
    await del(orderProduct.id,409,true);
  }
  const patch = (id,body,expected=200) => request("produk","PATCH",1,{id,...body},expected);
  const option = (p,v,status) => request("produk/[id]/variants","DELETE",1,{variantId:v},status,{id:String(p)});
  for(const byId of [true,false]){
    await del("x",400,byId);
    await del(2147483647,404,byId);
    for(const role of [0,2,3]) {
      await request(byId?"produk/[id]":"produk","DELETE",role,{id:alfa.id},role?403:401,{id:String(alfa.id)});
    }
  }
  await option(alfa.id,merah.id,404);
  await option(beta.id,merah.id,409);
  await patch(beta.id,{nama_produk:"Gagal",harga:1,stok:1,variants:[]},409);
  assert.deepEqual(await db.product.findUnique({where:{id:beta.id}}),afterSale);
  assert.equal(await db.productVariant.count({where:{productId:beta.id}}),1);
  const bebas = await db.productVariant.create({data:{productId:beta.id,name:"Bebas"}});
  await option(beta.id,bebas.id,200);
  await request("produk","PATCH",2,{id:alfa.id,action:"arsipkan"});
  for(const byId of [false,true]){
    const reason = await del(alfa.id,409,byId);
    assert.equal(reason.isArchived,true);
    assert.match(reason.error,/sudah diarsipkan/);
  }
  await request("produk","PATCH",2,{id:alfa.id,action:"batalkanArsip"});
  assert.deepEqual(await read(),before);
  const worker = await db.pengrajin.create({data:{nama:"Pekerja H1"}});
  for(const source of ["cart","harga","tarif"]){
    const p = await create(source);
    const ref = {productId:p.id};
    if(source==="cart") await request("cart","PUT",5,{scope:"produk",items:[{...ref,quantity:1}]});
    if(source==="harga") await request("harga-pelanggan","POST",2,{...ref,customerName:"H1",price:1});
    if(source==="tarif") await request("pengrajin/[id]/tarif","PUT",2,{...ref,tarif:1},200,{id:String(worker.id)});
    await del(p.id);
    await del(p.id,409,true);
  }
  const shared = "https://uji.invalid/produk/uji/shared.png";
  const first = await create("Shared1",{gambar:shared});
  const last = await create("Shared2",{gambar:shared});
  await del(first.id,200);
  assert.equal(removed.length,0);
  await del(last.id,200,true);
  await del(last.id,404);
  assert.deepEqual(removed,[shared]);
  const failPhoto = await create("Media gagal",{gambar:shared.replace("shared","gagal")});
  const logger = console.error;
  let logged = false;
  try {
    console.error=()=>{logged=true;};
    await del(failPhoto.id,200);
  } finally { console.error=logger; }
  assert(logged);
  assert.equal(await db.product.count({where:{id:failPhoto.id}}),0);
  const different = await create("Salah induk");
  const misplaced = await db.productVariant.create({data:{productId:different.id,name:"Salah"}});
  await request("transaksi","POST",1,{cart:[{...cart[0],variantId:misplaced.id}]},409);
  await db.customerPrice.create({data:{productId:alfa.id,variantId:misplaced.id,price:1,customerName:"Lama"}});
  await option(different.id,misplaced.id,409);
  await del(different.id);
  console.log("H1 produk, varian, arsip, rujukan dan media OK");
  assert.deepEqual(before.items.map(i=>[i.productName,i.variantName,i.label,i.basePrice,i.jumlah,i.satuanHarga,i.subtotal]),[
    ["Alfa",null,null,4000,2,"pcs",8000],["Beta","Merah","AB",18000,2,"lusin",36000],
  ]);
  const {isiHistori,sumber}=require("../prisma/scripts/isi-histori.cjs");
  const old = await create("Lama");
  const item = {productId:old.id,jumlah:1,basePrice:4000,subtotal:4000};
  async function legacy(code,rows) {
    const totalPrice = rows.reduce((sum,r)=>sum+r.subtotal,0);
    return db.transaction.create({data:{metode_pembayaran:"Tunai",total_harga:totalPrice,
      items:{create:rows},
      orderRequest:{create:{code,customerName:"Uji",phone:"00000000",status:"Diterima",totalPrice,
        items:{create:rows.map(r=>({productId:r.productId,productName:"Asli",quantity:r.jumlah,unitSnapshot:"pcs",unitPrice:4000,subtotal:r.subtotal}))}}}
    }});
  }
  await legacy("SATU",[item]);
  await legacy("GANDA",[item,item]);
  await legacy("NOL",[{...item,productName:"Bukti",variantName:"Kuning",label:"LS",jumlah:0,subtotal:0}]);
  const legacyRows = () => db.transactionItem.findMany({where:{productId:old.id},orderBy:{id:"asc"}});
  const orig = await legacyRows();
  assert.equal(sumber({...orig[0],product:null,transaction:{}}).nameSource,"unknown");
  const preview = await isiHistori(db);
  assert.deepEqual([preview.checked,preview.written,preview.request,preview.transition,preview.inconsistent],[4,0,1,2,1]);
  assert.deepEqual(await legacyRows(),orig);
  const rename = {nama_produk:"Sesudah",harga:200,stok:12};
  assert.equal((await isiHistori(db,{apply:true,batchSize:1,maxBatches:1})).written,1);
  await patch(old.id,rename,409);
  await del(old.id);
  assert.equal((await isiHistori(db,{apply:true})).written,3);
  const frozen = await legacyRows();
  assert.equal((await isiHistori(db,{apply:true})).written,0);
  await patch(old.id,rename);
  assert.deepEqual(await legacyRows(),frozen);
  assert.deepEqual(frozen.map(i=>i.productName),["Asli","Lama","Lama","Bukti"]);
  assert.deepEqual(frozen.map(i=>i.nameSource),["request","transition","transition","legacy"]);
  const oldView = rows => rows.map(i=>({...i,productName:null,nameSource:null,unitSource:null}));
  assert.deepEqual(oldView(orig),oldView(frozen));
  const ambiguous = await db.productVariant.create({data:{productId:old.id,name:"Kuning"}});
  await option(old.id,ambiguous.id,409);
  console.log("H1 transisi, penghentian, perlindungan nama dan pengulangan OK");
  const {load} = require("./uji-akses.cjs");
  const {createA4DocumentBlob,anekaCode,anekaItemName,formatTransactionCode,notaFileName} = load("@/lib/notaDocument");
  assert.equal(formatTransactionCode("LF-ABCDEF123456"),"LF-ABCDEF123456");
  assert.equal(notaFileName({id:1,retailCode:"LF-ABCDEF123456"},"nota","pdf"),"nota-LF-ABCDEF123456.pdf");
  const noCode = {...before.items[1],label:null,product:beta};
  assert.equal(anekaCode(noCode),"");
  assert.equal(anekaItemName(noCode,new Map()),"Beta (Merah)");
  assert.equal(anekaCode({variantName:"KODE LAMA"}),"KODE LAMA");
  assert.equal(load("@/lib/satuan").formatQtySatuan(1,"Tidak tercatat"),"1 Tidak tercatat");
  const {tuliskanStruk} = load("@/lib/strukTermalCanvas");
  const {buatHtmlLabel} = load("@/lib/labelPacking");
  const get = path => request(path,"GET",1);
  const getSale = async id => (await get("transaksi")).find(i=>i.id===id);
  const report = () => get("laporan?date="+sale.tanggal.slice(0,10));
  const documents = async id => {
    const trx = await getSale(id);
    const pack = (await get("packing")).find(t=>t.id===id);
    const label = buatHtmlLabel({namaToko:trx.nama_pembeli,nomorNota:"TRX-"+trx.trxNumber,
      baris:pack.items.map(row=>({...row,namaProduk:row.nama_produk}))});
    // Catat teks yang benar-benar dikirim ke kanvas oleh renderer unduhan dan termal.
    const texts = {};
    let lines = [];
    const ctx = new Proxy({fillText:t=>lines.push(String(t)),measureText:t=>({width:t.length*5})},
      {get:(obj,key)=>obj[key]??(()=>{})});
    global.document = {createElement:()=>({getContext:()=>ctx,toBlob:cb=>cb(new Blob())})};
    try {
      for(const mode of ["nota","surat-jalan","aneka"]) {
        lines=[];
        await createA4DocumentBlob({},trx,mode==="aneka"?"nota":mode,"image/jpeg",mode==="aneka");
        texts[mode]=lines.join(" ");
      }
      for(const mode of ["struk","surat-jalan"]) {
        lines=[];
        tuliskanStruk(ctx,{transaksi:trx,toko:{},mode},null);
        texts["termal"+mode]=lines.join(" ");
      }
    } finally { delete global.document; }
    return {...texts,label};
  };
  const initial = await documents(sale.id);
  for(const output of [initial.nota,initial.termalstruk]){
    for(const value of ["Alfa","Beta","Merah","AB","8.000","36.000","44.000"]) assert(output.includes(value),output);
  }
  for(const output of [initial["surat-jalan"],initial["termalsurat-jalan"],initial.label]){
    assert.match(output,/Beta.*Merah.*AB/is);
    assert.doesNotMatch(output,/8\.000|36\.000|44\.000|00000000/);
  }
  const details = (await getSale(frozen[1].transactionId)).items;
  assert.match(details[0].catatanHistori,/Nama saat transisi/);
  assert.match((await getSale(frozen[3].transactionId)).items[0].catatanHistori,/subtotal/);
  const manualRow = {...cart[1],quantity:3,harga:108000,satuanPesan:"setengah_gross",variantName:"Palsu",label:"A"};
  const manualCart = [manualRow,manualRow,{...manualRow,label:"B",harga:102000}];
  const manual = await request("transaksi","POST",1,{cart:manualCart,adjustStock:false,metode_pembayaran:"Belum Bayar",nama_pembeli:"Uji manual"},201);
  assert.equal(manual.channel,"POS");
  assert.equal(manual.items[0].variantName,"Merah");
  assert.equal(manual.items[2].subtotal,306000);
  const originalDocs = await documents(manual.id);
  assert.match(originalDocs.nota,/1½ Gross.*216\.000|216\.000.*1½ Gross/);
  assert.match(originalDocs.label,/>A<.*>B</s);
  assert.match(originalDocs.aneka,/Merah.*A.*Merah.*B/);
  const rows = () => db.transactionItem.findMany({where:{transactionId:manual.id},orderBy:{id:"asc"}});
  await request("packing","PATCH",2,{transactionItemId:manual.items[1].id,checked:true});
  const originals = await rows();
  const originalReport = await report();
  await patch(alfa.id,{nama_produk:"Alfa Baru",harga:5900,stok:99997,satuanHarga:"lusin"});
  await patch(beta.id,{nama_produk:"Beta Baru",harga:300000,stok:99997});
  await request("produk/[id]/variants","PATCH",1,{variantId:merah.id,name:"Biru",price:9999},200,{id:String(beta.id)});
  await del(beta.id);
  await option(beta.id,merah.id,409);
  assert.deepEqual(await read(),before);
  assert.deepEqual(await documents(sale.id),initial);
  assert.deepEqual(await documents(manual.id),originalDocs);
  assert.deepEqual(await report(),originalReport);
  const current = await getSale(sale.id);
  check(current);
  const status = (await get("status-pesanan")).find(i=>i.id===sale.id);
  assert.deepEqual(status.items.map(i=>i.product.nama_produk).sort(),["Alfa","Beta"]);
  assert.equal(status.items.reduce((s,r)=>s+r.subtotal,0),44000);
  assert.deepEqual(originalReport.filter(r=>[alfa.id,beta.id].includes(r.id)).map(r=>r.total_pendapatan),[8000,36000]);
  await request("pembayaran","POST",2,{transactionId:manual.id,nominal:10000,metode:"Tunai"},201);
  await request("transaksi","PATCH",2,{id:manual.id,status_pengiriman:"Dikirim"});
  assert.deepEqual(await rows(),originals);
  await request("transaksi","PATCH",1,{id:manual.id,cart:[...manualCart,cart[0]]});
  const corrected = await rows();
  assert.deepEqual(corrected.slice(0,3),originals);
  assert.equal(corrected[3].productName,"ALFA BARU");
  const debt = await getSale(manual.id);
  await del(alfa.id);
  await patch(alfa.id,{action:"arsipkan"});
  assert.deepEqual(await getSale(manual.id),debt);
  await patch(alfa.id,{action:"batalkanArsip"});
  assert.equal(debt.total_harga-debt.payments[0].nominal,952000);
  assert.deepEqual(await report(),originalReport);
  await request("pembayaran","POST",2,{transactionId:manual.id,nominal:952000,metode:"Tunai"},201);
  const group = (await report()).find(r=>r.id===alfa.id);
  assert.equal(group.total_pendapatan,16000);
  assert.deepEqual(group.rincian.map(i=>i.nama_produk).sort(),["ALFA BARU","Alfa"]);
  assert.deepEqual(await rows(),corrected);
  console.log("H1 koreksi, packing, status, laporan, cicilan, POS-08 dan POS-10 OK");
  // Satu koneksi menahan kunci awal agar urutan dua operasi nyata bisa diamati.
  async function concurrent(id,first,second) {
    const pending=[];
    await db.$transaction(async tx=>{
      if (id===null) await tx.$queryRaw`SELECT id FROM "StoreSetting" WHERE id=1 FOR UPDATE`;
      else await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${id} FOR UPDATE`;
      for (const operation of [first,second]) {
        pending.push(operation());
        let blocked=0;
        for (let attempt=0;attempt<100;attempt++){
          const [row]=await tx.$queryRaw`SELECT count(DISTINCT pid)::int AS n FROM pg_locks WHERE NOT granted`;
          blocked=row.n;
          if(blocked===pending.length) break;
          await new Promise(done=>setTimeout(done,10));
        }
        assert.equal(blocked,pending.length,"Kedua penulis harus menunggu kunci");
      }
    });
    return (await Promise.all(pending)).map(response=>response.status);
  }
  for (const kind of ["sale","request","cart","tarif","price"]) {
    for(const removeFirst of [false,true]){
      const p=await create("Konflik "+kind);
      const productId=p.id;
      const variant=await db.productVariant.create({data:{productId,name:"Satu"}});
      const variantId=variant.id;
      const items=[{productId,variantId,quantity:1}];
      const byVariant = ["cart","price","request"].includes(kind);
      const remove = () => byVariant
        ? call("produk/[id]/variants","DELETE",1,{variantId},{id:String(productId)})
        : call("produk","DELETE",1,{id:productId});
      const writer={
        sale:()=>call("transaksi","POST",1,{cart:[{...items[0],harga:1000}]}),
        request:()=>call("request-pesanan","POST",0,{customerName:"Uji paralel",phone:"00000000",items}),
        cart:()=>call("cart","PUT",5,{scope:"pos",items}),
        tarif:()=>call("pengrajin/[id]/tarif","PUT",1,{productId,tarif:100}, {id:String(worker.id)}),
        price:()=>call("harga-pelanggan","POST",1,{productId,variantId,customerName:"Uji paralel",price:100}),
      }[kind];
      const results=await concurrent(productId,...(removeFirst?[remove,writer]:[writer,remove]));
      assert.deepEqual(results,[removeFirst || !["sale","request"].includes(kind)?200:201,409],kind);
      const refTable={sale:"transactionItem",request:"orderRequestItem",cart:"userCartItem",tarif:"tarifPengrajin",price:"customerPrice"}[kind];
      assert.equal(await db[refTable].count({where:{productId}}),removeFirst?0:1);
      assert.equal(await db.productVariant.count({where:{id:variantId}}),removeFirst?0:1);
    }
  }
  const pair=await Promise.all([create("Pasangan A"),create("Pasangan B")]);
  const ordered=pair.map(p=>({productId:p.id,quantity:1,harga:1000})).sort((a,b)=>a.productId-b.productId);
  const reverse=[...ordered].reverse();
  assert.deepEqual(await concurrent(ordered[0].productId,
    ()=>call("cart","PUT",5,{scope:"pos",items:reverse}),
    ()=>call("transaksi","POST",1,{cart:ordered})),[200,201]);
  console.log("H1 dua urutan kunci, lima penulis dan urutan terbalik OK");
  const {setDatabase}=require("./uji-akses.cjs");
  const rollback = await create("Rollback",{gambar:shared.replace("shared","rollback")});
  const capture = () => Promise.all(["transaction","transactionItem","payment","product","customer","notification","activityLog"]
    .map(table=>db[table].findMany({orderBy:{id:"asc"}})));
  const state = await capture();
  const photos = removed.slice();
  for(const [table,action] of [["transaction","create"],["payment","create"],["product","update"],["product","delete"],["transactionItem","findFirst"]]){
    let interrupted=false;
    const broken=db.$extends({query:{[table]:{[action]:async({args,query})=>{
      await query(args);
      interrupted=true;
      throw Error("Gangguan sintetis");
    }}}});
    try {
      setDatabase(broken);
      if(["delete","findFirst"].includes(action)) await del(rollback.id,500);
      else await request("transaksi","POST",2,{cart:ordered,nama_pembeli:"Tidak boleh tersimpan"},500);
    } finally {setDatabase(db);}
    assert(interrupted,table+action);
    assert.deepEqual(removed,photos);
    assert.deepEqual(await capture(),state);
  }
  console.log("H1 rollback detail, pembayaran, stok, hapus dan pemeriksaan rujukan OK");
  return concurrent;
}
