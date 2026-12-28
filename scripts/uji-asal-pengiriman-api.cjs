module.exports = async ({ db, call, get, post, patch, assert }) => {
  const route = "asal-pengiriman-retail";
  const firstInput = { name: "Rumah Uji", contactName: "Kontak Uji", phone: "081234567890",
    address: "Alamat privat uji 1", province: "DKI Jakarta", city: "Jakarta Pusat", district: "Gambir",
    postalCode: "10110", latitude: -6.1, longitude: 106.8, pickupNotes: "Pintu samping privat",
    active: true, isDefault: true };
  assert.deepEqual(await get(route,1),[]);
  await get(route,0,401);
  await get(route,2,403);
  await get(route,3,403);
  await post(route,2,firstInput,403);
  await post(route,3,firstInput,403);
  await post(route,1,{...firstInput,latitude:null},400);
  assert.equal(await db.retailShippingOrigin.count(),0);
  const first = await post(route,1,firstInput,201);
  assert.equal(first.isDefault,true);
  const secondInput = {...firstInput,name:"Jakarta Kota Uji",address:"Alamat privat uji 2",
    latitude:null,longitude:null,pickupNotes:null,isDefault:false};
  const second = await post(route,1,secondInput,201);
  await patch(route,2,{...secondInput,id:second.id,version:0},403);
  await patch(route,1,{...firstInput,id:first.id,version:0,active:false,isDefault:false},409);
  assert.equal((await db.retailShippingOrigin.findUniqueOrThrow({where:{id:first.id}})).isDefault,true);
  const moved = await patch(route,1,{...secondInput,id:second.id,version:0,isDefault:true});
  assert.equal(moved.version,1);
  const before = await db.retailShippingOrigin.findUniqueOrThrow({where:{id:first.id}});
  assert.equal(before.isDefault,false);
  assert.equal(before.version,1);
  await patch(route,1,{...secondInput,id:second.id,version:0,isDefault:true},409);
  await patch(route,1,{...secondInput,id:second.id,version:1,active:false,isDefault:false},409);
  const responses = await Promise.all([
    call(route,"PATCH",1,{...secondInput,id:second.id,version:1,name:"Versi A",isDefault:true}),
    call(route,"PATCH",1,{...secondInput,id:second.id,version:1,name:"Versi B",isDefault:true}),
  ]);
  assert.deepEqual(responses.map(response=>response.status).sort(),[200,409]);
  assert.equal((await db.retailShippingOrigin.findMany({where:{isDefault:true}})).length,1);
  const logs = await db.activityLog.findMany({where:{entity:"Asal Pengiriman Retail"}});
  assert(logs.length >= 3);
  assert(!JSON.stringify(logs).includes("Alamat privat uji"));
  assert(!JSON.stringify(logs).includes("081234567890"));
  assert(!JSON.stringify(logs).includes("Pintu samping privat"));
  assert.equal((await get(route,1)).length,2);
  console.log("Master asal retail: hak Owner, default tunggal, versi, audit privat OK");
};
