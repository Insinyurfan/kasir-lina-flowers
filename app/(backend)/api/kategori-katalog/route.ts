import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { ProductConflict, productError, productIdOf } from "@/lib/integritasProduk";
import { slugOf } from "@/lib/katalogRetail";

const headers = {"Cache-Control":"private, no-store"};
const fail = (error:unknown) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({error:"Nama atau slug kategori sudah dipakai."},{status:409,headers});
  }
  return productError(error) ?? NextResponse.json({error:"Gagal mengelola kategori katalog."},{status:500,headers});
};
function fields(value:unknown, allowed:string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some(key=>!allowed.includes(key))) {
    throw new ProductConflict(400,"Kolom kategori tidak sah.");
  }
  return value as Record<string,unknown>;
}
function nameOf(value:unknown) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 120) {
    throw new ProductConflict(400,"Nama kategori wajib diisi, maksimal 120 karakter.");
  }
  return value.trim();
}
async function authorize(request:Request) {
  const auth = await requireRole(request,["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control",headers["Cache-Control"]);
  return auth;
}
export async function GET(request:Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  if (new URL(request.url).search) return NextResponse.json({error:"Parameter tidak didukung."},{status:400,headers});
  const rows = await prisma.catalogCategory.findMany({orderBy:{name:"asc"},include:{_count:{select:{products:true}}}});
  return NextResponse.json(rows,{headers});
}
export async function POST(request:Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new ProductConflict(400,"Parameter tidak didukung.");
    const body = fields(await request.json().catch(()=>null),["name","slug"]);
    const name = nameOf(body.name);
    const slug = slugOf(body.slug);
    const actor = actorFromUser(auth.user);
    const row = await prisma.$transaction(async tx=>{
      const category = await tx.catalogCategory.create({data:{name,slug}});
      await tx.activityLog.create({data:{entity:"Kategori Katalog",entityId:String(category.id),action:"TAMBAH",
        title:"Kategori katalog ditambahkan",description:name,actorId:actor.id,actorName:actor.name,actorRole:actor.role,
        metadata:{after:{name,slug,active:true}}}});
      return category;
    });
    return NextResponse.json(row,{status:201,headers});
  } catch(error) { return fail(error); }
}
async function change(request:Request, remove:boolean) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new ProductConflict(400,"Parameter tidak didukung.");
    const body = fields(await request.json().catch(()=>null),remove ? ["id","version"] : ["id","version","name","slug","active"]);
    const id = productIdOf(body.id);
    if (!Number.isInteger(body.version) || (body.version as number) < 0) throw new ProductConflict(400,"Versi kategori tidak sah.");
    const actor = actorFromUser(auth.user);
    const row = await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM "CatalogCategory" WHERE id=${id} FOR UPDATE`;
      const before = await tx.catalogCategory.findUnique({where:{id}});
      if (!before) throw new ProductConflict(404,"Kategori tidak ditemukan.");
      if (before.version !== body.version) throw new ProductConflict(409,"Kategori sudah berubah. Muat ulang.");
      if (remove) {
        if (await tx.product.count({where:{categoryId:id}})) throw new ProductConflict(409,"Kategori masih dipakai produk. Nonaktifkan kategori.");
        await tx.catalogCategory.delete({where:{id}});
      } else {
        if (body.active !== undefined && typeof body.active !== "boolean") throw new ProductConflict(400,"Status kategori tidak sah.");
        if (body.name === undefined && body.slug === undefined && body.active === undefined) throw new ProductConflict(400,"Tidak ada perubahan kategori.");
        await tx.catalogCategory.update({where:{id},data:{
          ...(body.name !== undefined && {name:nameOf(body.name)}),
          ...(body.slug !== undefined && {slug:slugOf(body.slug)}),
          ...(body.active !== undefined && {active:body.active as boolean}),
          version:{increment:1},
        }});
      }
      const after = remove ? null : await tx.catalogCategory.findUniqueOrThrow({where:{id}});
      await tx.activityLog.create({data:{entity:"Kategori Katalog",entityId:String(id),action:remove?"HAPUS":"UPDATE",
        title:"Kategori katalog diperbarui",description:before.name,actorId:actor.id,actorName:actor.name,actorRole:actor.role,
        metadata:{before,after}}});
      return after;
    });
    return NextResponse.json(row,{headers});
  } catch(error) { return fail(error); }
}
export const PATCH = (request:Request) => change(request,false);
export const DELETE = (request:Request) => change(request,true);
