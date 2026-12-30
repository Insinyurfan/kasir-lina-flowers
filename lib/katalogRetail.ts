import type { Prisma, ProductPrice } from "@/lib/generated/prisma";
import { availability, type Mto } from "@/lib/mto";
import { checkUnits, retailAmount, type PriceRule } from "@/lib/hargaRetail";
import { ProductConflict } from "@/lib/integritasProduk";

export type Measurements = { weightGrams:number | null; lengthMm:number | null; widthMm:number | null; heightMm:number | null };
export const measureKeys = ["weightGrams","lengthMm","widthMm","heightMm"] as const;
export const emptyMeasures = (): Measurements => ({weightGrams:null,lengthMm:null,widthMm:null,heightMm:null});

export function readMeasurements(input: Record<string,unknown>, old: Measurements = emptyMeasures()): Measurements {
  const result = Object.fromEntries(measureKeys.map(key=>[key,input[key] === undefined ? old[key] : input[key]])) as Measurements;
  const values = measureKeys.map(key=>result[key]);
  if (values.every(value=>value === null)) return result;
  if (values.some((value,index)=>typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > (index ? 1000000 : 10000000))) {
    throw new ProductConflict(400,"Isi keempat ukuran dengan bilangan bulat positif (gram dan milimeter), atau kosongkan semuanya.");
  }
  return result;
}

export function slugOf(value: unknown) {
  if (typeof value !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 120) {
    throw new ProductConflict(400,"Slug harus huruf kecil, angka dan tanda hubung, maksimal 120 karakter.");
  }
  return value;
}

export type CatalogProduct = Prisma.ProductGetPayload<{include:{category:true,variants:true,retailUnits:true}}>;
export type ReadyOption = {
  variantId:number | null; name:string; published:boolean; displayIssues:string[]; orderIssues:string[];
  publishable:boolean; visible:boolean; buyable:boolean; price:number | null; photo:string | null;
  measurements:Measurements; mto:Mto | undefined; catalogNotes:string[];
};

export function readiness(product: CatalogProduct, prices: ProductPrice[], days: {mtoMin:number;mtoMax:number}) {
  const parent = prices.find(row=>row.variantId === null);
  const rule = (row?: ProductPrice): PriceRule | undefined => row && ({variantId:row.variantId,mode:row.mode as PriceRule["mode"],amount:row.amount});
  const unitIssue = checkUnits(product.satuanHarga,product.retailUnits);
  const options = (product.variants.length ? product.variants : [null]).map((variant): ReadyOption=>{
    const variantId = variant?.id ?? null;
    const displayIssues:string[] = [];
    const orderIssues:string[] = [];
    const catalogNotes:string[] = [];
    if (!product.nama_produk.trim()) displayIssues.push("Nama produk belum diisi.");
    if (!product.categoryId || !product.category?.active) catalogNotes.push("Kategori katalog aktif belum dipilih.");
    if (!product.catalogSlug) displayIssues.push("Slug katalog belum diisi.");
    if (!product.catalogDescription?.trim()) catalogNotes.push("Deskripsi katalog belum diisi.");
    const photo = variant?.gambar || product.gambar || product.gambarTambahan[0] || null;
    if (!photo) displayIssues.push("Foto produk atau varian belum tersedia.");
    const measurements = variant?.weightGrams == null ? Object.fromEntries(measureKeys.map(key=>[key,product[key]])) as Measurements
      : Object.fromEntries(measureKeys.map(key=>[key,variant[key]])) as Measurements;
    if (measureKeys.some(key=>measurements[key] == null)) catalogNotes.push("Berat atau dimensi per pcs belum diukur; checkout memerlukan profil paket yang cocok.");
    if (unitIssue) displayIssues.push(unitIssue);
    const price = unitIssue ? null : retailAmount(rule(prices.find(row=>row.variantId===variantId)),rule(parent));
    if (price === null) displayIssues.push("Harga retail per pcs belum aktif.");
    const mto = availability(product,variant ?? undefined,days);
    if (product.isArchived) displayIssues.push("Produk diarsipkan.");
    if (mto?.status === "HIDDEN") displayIssues.push("Pilihan disembunyikan.");
    if (mto?.status === "UNAVAILABLE" || (!mto && product.fulfillment === "LEGACY" && product.stok <= 0)) {
      orderIssues.push("Pilihan sementara tidak tersedia.");
    }
    const published = product.retailEnabled && (variant ? variant.retailPublished : true);
    const publishable = displayIssues.length === 0;
    const visible = published && publishable;
    return {variantId,name:variant?.name ?? product.nama_produk,published,displayIssues,orderIssues,catalogNotes,
      publishable,visible,buyable:visible && orderIssues.length===0,price,photo,measurements,mto};
  });
  return {productId:product.id,version:product.catalogVersion,retailEnabled:product.retailEnabled,
    posEnabled:product.posEnabled,options};
}
