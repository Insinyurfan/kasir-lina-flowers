/* eslint-disable @typescript-eslint/no-require-imports -- Suite dipanggil oleh PostgreSQL sementara. */
module.exports = async ({ db, get, post, patch, request, assert }) => {
  const route = "aturan-kemasan-retail";
  const catalog = await get("katalog-retail");
  const product = catalog[0];
  const option = product.options[0];
  assert(product && option);
  const input = { productId: product.id, variantId: option.id, maxPieces: 1, tareGrams: 30,
    lengthMm: 250, widthMm: 180, heightMm: 100, active: true };
  assert.deepEqual((await get(route,1)).rules, []);
  await get(route,0,401);
  await get(route,2,403);
  await post(route,2,input,403);
  await post(route,3,input,403);
  await post(route,1,{...input,variantId:2147483647},400);
  await post(route,1,{...input,lengthMm:0},400);
  await post(route,1,{...input,price:1},400);
  assert.equal(await db.retailPackingRule.count(),0);
  const created = await post(route,1,input,201);
  assert.equal(created.version,0);
  await post(route,1,input,409);
  await patch(route,2,{...input,id:created.id,version:0},403);
  await patch(route,1,{...input,id:created.id,version:1},409);
  await patch(route,1,{...input,id:created.id,version:0,productId:2147483647},400);
  const changed = await patch(route,1,{...input,id:created.id,version:0,tareGrams:40});
  assert.equal(changed.version,1);
  assert.equal(changed.tareGrams,40);
  await patch(route,1,{...input,id:created.id,version:0},409);
  const logs = await db.activityLog.findMany({where:{entity:"Aturan Kemasan Retail"}});
  assert.equal(logs.length,2);
  assert(!JSON.stringify(logs).includes("Alamat privat"));

  const destination = { recipientName:"Pembeli Uji", phone:"081234567890", address:"Jalan Uji nomor 1",
    province:"DKI Jakarta", city:"Jakarta", district:"Gambir", postalCode:"10110",
    latitude:"-6.17", longitude:"106.83" };
  const payload = {rows:[{productId:product.id,variantId:option.id,quantity:2}],destination};
  const originalKey = process.env.BITESHIP_API_KEY;
  const originalIpLimit = process.env.RETAIL_QUOTE_IP_PER_MINUTE;
  const originalGlobalLimit = process.env.RETAIL_QUOTE_GLOBAL_PER_HOUR;
  const originalSecret = process.env.SESSION_SECRET;
  const originalFetch = global.fetch;
  let calls = 0;
  try {
    delete process.env.BITESHIP_API_KEY;
    global.fetch = async () => { calls++; throw Error("Tidak boleh menghubungi provider"); };
    await request("ongkir-retail","POST",0,{...payload,subtotal:1},400);
    await request("ongkir-retail","POST",0,{...payload,rows:[{...payload.rows[0],price:1}]},400);
    await request("ongkir-retail","POST",0,{...payload,rows:[payload.rows[0],payload.rows[0]]},400);
    const missing = await post("ongkir-retail",0,payload);
    assert.equal(missing.status,"EVALUATED");
    assert.equal(missing.parcelCount,2);
    assert.equal(missing.regular.status,"UNAVAILABLE");
    assert.equal(missing.instant.status,"NOT_READY");
    assert.equal(calls,0);
    assert(!JSON.stringify(missing).includes("081234567890"));
    assert(!JSON.stringify(missing).includes("Alamat privat"));
    const hidden = await db.product.findUniqueOrThrow({where:{id:product.id}});
    await db.product.update({where:{id:product.id},data:{retailEnabled:false}});
    await post("ongkir-retail",0,payload,409);
    await db.product.update({where:{id:product.id},data:{retailEnabled:hidden.retailEnabled}});
    process.env.BITESHIP_API_KEY = "biteship_test.fake";
    process.env.RETAIL_QUOTE_IP_PER_MINUTE = "1";
    process.env.RETAIL_QUOTE_GLOBAL_PER_HOUR = "1";
    global.fetch = async (_url, init) => {
      calls++;
      const body = JSON.parse(init.body);
      assert.equal(body.couriers,"sicepat");
      assert.equal(body.items.length,1);
      return {ok:true,json:async()=>({success:true,pricing:[{
        courier_code:"sicepat",courier_name:"SiCepat",courier_service_code:"reg",
        courier_service_name:"REG",available_collection_method:["pickup"],currency:"IDR",price:15000,
      }]})};
    };
    const quoted = await post("ongkir-retail",0,payload);
    assert.equal(calls,2);
    assert.equal(quoted.regular.status,"READY");
    assert.equal(quoted.regular.options[0].price,30000);
    assert.equal(quoted.requiresRecheckBeforeBilling,true);
    assert(!JSON.stringify(quoted).includes("biteship_test.fake"));
    await post("ongkir-retail",0,payload,429);
    assert.equal(calls,2);
    const {load} = require("./uji-akses.cjs");
    const {reserveRetailQuoteBudget} = load("@/lib/retailQuoteBudget");
    await assert.rejects(reserveRetailQuoteBudget("ip-baru",new Date(Date.now()+60_000)),
      error => error.status===429);
    await reserveRetailQuoteBudget("ip-baru",new Date(Date.now()+2*3_600_000));
    delete process.env.SESSION_SECRET;
    await assert.rejects(reserveRetailQuoteBudget("ip-lain",new Date(Date.now()+3*3_600_000)),
      error => error.status===503);
    process.env.SESSION_SECRET=originalSecret;
    await patch(route,1,{...input,id:created.id,version:1,active:false});
    const inactive = await post("ongkir-retail",0,payload);
    assert.equal(inactive.status,"NOT_READY");
    assert.equal(calls,2);
    console.log("Aturan kemasan dan ongkir publik: akses, versi, harga server, privasi, multi paket OK");
  } finally {
    if (originalKey === undefined) delete process.env.BITESHIP_API_KEY;
    else process.env.BITESHIP_API_KEY = originalKey;
    if (originalIpLimit === undefined) delete process.env.RETAIL_QUOTE_IP_PER_MINUTE;
    else process.env.RETAIL_QUOTE_IP_PER_MINUTE = originalIpLimit;
    if (originalGlobalLimit === undefined) delete process.env.RETAIL_QUOTE_GLOBAL_PER_HOUR;
    else process.env.RETAIL_QUOTE_GLOBAL_PER_HOUR = originalGlobalLimit;
    if (originalSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = originalSecret;
    global.fetch = originalFetch;
  }
};
