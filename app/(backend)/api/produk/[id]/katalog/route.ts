import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { lockProducts, ProductConflict, productError, productIdOf } from "@/lib/integritasProduk";
import { measureKeys, readMeasurements, readiness, slugOf, type CatalogProduct } from "@/lib/katalogRetail";
import { shopDays } from "@/lib/mtoServer";

type Context = {params:Promise<{id:string}>};
const headers = {"Cache-Control":"private, no-store"};
const allowed = ["version","categoryId","catalogSlug","catalogDescription","posEnabled","retailEnabled","variants",...measureKeys];
const variantAllowed = ["id","retailPublished",...measureKeys];
function fields(value:unknown, keys:readonly string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some(key=>!keys.includes(key))) {
    throw new ProductConflict(400,"Kolom katalog tidak sah.");
  }
  return value as Record<string,unknown>;
}
const shape = (p:CatalogProduct) => ({
  id:p.id,name:p.nama_produk,categoryId:p.categoryId,catalogSlug:p.catalogSlug,
  catalogDescription:p.catalogDescription,posEnabled:p.posEnabled,retailEnabled:p.retailEnabled,
  catalogSlugLocked:p.catalogSlugLocked,catalogVersion:p.catalogVersion,
  measurements:Object.fromEntries(measureKeys.map(key=>[key,p[key]])),
  photo:p.gambar,extraPhotos:p.gambarTambahan,
  variants:p.variants.map(v=>({id:v.id,name:v.name,photo:v.gambar,retailPublished:v.retailPublished,
    measurements:Object.fromEntries(measureKeys.map(key=>[key,v[key]]))})),
});
async function current(tx:Prisma.TransactionClient,id:number) {
  const product = await tx.product.findUnique({where:{id},include:{category:true,variants:{orderBy:[{order:"asc"},{id:"asc"}]},retailUnits:true}});
  if (!product) throw new ProductConflict(404,"Produk tidak ditemukan.");
  const prices = await tx.productPrice.findMany({where:{productId:id,channel:"RETAIL",unitCode:"pcs"}});
  const days = await shopDays(tx);
  return {product,ready:readiness(product,prices,days)};
}
function responseError(error:unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({error:"Slug katalog sudah dipakai produk lain."},{status:409,headers});
  }
  const res = productError(error) ?? NextResponse.json({error:"Gagal mengelola katalog produk."},{status:500});
  res.headers.set("Cache-Control",headers["Cache-Control"]);
  return res;
}
async function prepare(request:Request,context:Context) {
  const auth = await requireRole(request,["Owner"]);
  if (!auth.ok) {
    auth.response.headers.set("Cache-Control",headers["Cache-Control"]);
    return {error:auth.response} as const;
  }
  try {
    if (new URL(request.url).search) throw new ProductConflict(400,"Parameter tidak didukung.");
    return {id:productIdOf((await context.params).id),actor:actorFromUser(auth.user)} as const;
  } catch(error) { return {error:responseError(error)} as const; }
}
export async function GET(request:Request,context:Context) {
  const input = await prepare(request,context);
  if ("error" in input) return input.error;
  try {
    const {product,ready} = await prisma.$transaction(tx=>current(tx,input.id));
    return NextResponse.json({product:shape(product),readiness:ready},{headers});
  } catch(error) { return responseError(error); }
}
export async function PUT(request:Request,context:Context) {
  const input = await prepare(request,context);
  if ("error" in input) return input.error;
  try {
    const body = fields(await request.json().catch(()=>null),allowed);
    if (!Number.isInteger(body.version) || (body.version as number) < 0) throw new ProductConflict(400,"Versi katalog tidak sah.");
    if (body.variants !== undefined && !Array.isArray(body.variants)) throw new ProductConflict(400,"Daftar variasi tidak sah.");
    for (const key of ["posEnabled","retailEnabled"]) {
      if (body[key] !== undefined && typeof body[key] !== "boolean") throw new ProductConflict(400,"Pilihan kanal tidak sah.");
    }
    const result = await prisma.$transaction(async tx=>{
      await lockProducts(tx,[{productId:input.id}],true);
      const before = (await current(tx,input.id)).product;
      if (before.catalogVersion !== body.version) throw new ProductConflict(409,"Katalog sudah berubah. Muat ulang sebelum menyimpan.");
      const categoryId = body.categoryId === undefined ? before.categoryId : body.categoryId === null ? null : productIdOf(body.categoryId);
      if (categoryId !== null && categoryId !== before.categoryId) {
        const category = await tx.catalogCategory.findUnique({where:{id:categoryId}});
        if (!category?.active) throw new ProductConflict(400,"Pilih kategori katalog aktif.");
      }
      const catalogSlug = body.catalogSlug === undefined ? before.catalogSlug : body.catalogSlug === null ? null : slugOf(body.catalogSlug);
      if (before.catalogSlugLocked && catalogSlug !== before.catalogSlug) throw new ProductConflict(409,"Slug yang pernah diterbitkan tidak dapat diubah.");
      const catalogDescription = body.catalogDescription === undefined ? before.catalogDescription : body.catalogDescription;
      if (catalogDescription !== null && (typeof catalogDescription !== "string" || catalogDescription.length > 10000)) {
        throw new ProductConflict(400,"Deskripsi katalog tidak sah atau terlalu panjang.");
      }
      const measurements = readMeasurements(body,before);
      const variants = (body.variants as unknown[] | undefined)?.map(row=>{
        const value = fields(row,variantAllowed);
        const id = productIdOf(value.id);
        const old = before.variants.find(v=>v.id===id);
        if (!old) throw new ProductConflict(404,"Variasi bukan milik produk.");
        if (value.retailPublished !== undefined && typeof value.retailPublished !== "boolean") {
          throw new ProductConflict(400,"Pilihan terbit variasi tidak sah.");
        }
        return {id,measurements:readMeasurements(value,old),
          retailPublished:value.retailPublished === undefined ? old.retailPublished : value.retailPublished as boolean};
      }) ?? [];
      if (new Set(variants.map(v=>v.id)).size !== variants.length) throw new ProductConflict(400,"Variasi tidak boleh berulang.");
      await tx.product.update({where:{id:input.id},data:{
        categoryId,catalogSlug,catalogDescription, ...measurements,
        posEnabled:body.posEnabled === undefined ? before.posEnabled : body.posEnabled as boolean,
        retailEnabled:body.retailEnabled === undefined ? before.retailEnabled : body.retailEnabled as boolean,
        catalogVersion:{increment:1},
      }});
      for (const row of variants) await tx.productVariant.update({where:{id:row.id},data:{
        ...row.measurements,retailPublished:row.retailPublished,
      }});
      let after = await current(tx,input.id);
      const newlyPublished = after.ready.options.filter(option=>option.published &&
        (!before.retailEnabled || (option.variantId !== null &&
          !before.variants.find(v=>v.id===option.variantId)?.retailPublished)));
      if (newlyPublished.some(option=>!option.publishable)) {
        throw new ProductConflict(400,"Pilihan yang diterbitkan belum siap. Periksa alasan kesiapan.");
      }
      if (!before.retailEnabled && after.product.retailEnabled && !after.ready.options.some(option=>option.visible)) {
        throw new ProductConflict(400,"Terbitkan setidaknya satu pilihan yang siap.");
      }
      if (after.product.retailEnabled && after.ready.options.some(option=>option.visible) && !after.product.catalogSlugLocked) {
        await tx.product.update({where:{id:input.id},data:{catalogSlugLocked:true}});
        after = await current(tx,input.id);
      }
      await tx.activityLog.create({data:{entity:"Katalog Produk",entityId:String(input.id),action:"UPDATE",
        title:"Katalog produk diperbarui",description:before.nama_produk,actorId:input.actor.id,
        actorName:input.actor.name,actorRole:input.actor.role,
        metadata:{version:after.product.catalogVersion,before:shape(before),after:shape(after.product)}}});
      return after;
    });
    return NextResponse.json({product:shape(result.product),readiness:result.ready},{headers});
  } catch(error) { return responseError(error); }
}
