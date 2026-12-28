import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { readiness } from "@/lib/katalogRetail";
import { shopDays } from "@/lib/mtoServer";

export async function GET(request:Request) {
  const headers = {"Cache-Control":"no-store"};
  if (new URL(request.url).search) return NextResponse.json({error:"Parameter tidak didukung."},{status:400,headers});
  try {
    const rows = await prisma.$transaction(async tx=>{
      const products = await tx.product.findMany({where:{isArchived:false,retailEnabled:true},orderBy:{id:"desc"},
        include:{category:true,variants:{orderBy:[{order:"asc"},{id:"asc"}]},retailUnits:true}});
      const days = await shopDays(tx);
      const prices = await tx.productPrice.findMany({where:{productId:{in:products.map(p=>p.id)},channel:"RETAIL",unitCode:"pcs"}});
      return products.flatMap(product=>{
      const ready = readiness(product,prices.filter(price=>price.productId===product.id),days);
      const options = ready.options.filter(option=>option.visible).map(option=>({
        id:option.variantId,name:option.name,photo:option.photo,price:option.price,
        available:option.buyable,
        status:option.mto?.status ?? (option.buyable ? "AVAILABLE" : "UNAVAILABLE"),
        estimate:option.mto ? {min:option.mto.min,max:option.mto.max} : null,
      }));
      if (!options.length) return [];
      return [{id:product.id,slug:product.catalogSlug,name:product.nama_produk,
        description:product.catalogDescription,category:product.category && {
          name:product.category.name,slug:product.category.slug,
        },photo:product.gambar,photos:product.gambarTambahan,options}];
      });
    },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
    return NextResponse.json(rows,{headers});
  } catch {
    return NextResponse.json({error:"Katalog belum tersedia."},{status:500,headers});
  }
}
