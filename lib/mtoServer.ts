import { availability, defaultDays, orderable, positive, sameMto, validFields, type MtoFields, type MtoProduct } from "@/lib/mto";
import { ProductConflict, type lockProducts } from "@/lib/integritasProduk";
import type { Prisma } from "@/lib/generated/prisma";
import { isRetailReviewProduct } from "@/lib/retailReviewProducts";

const invalid = (text: string) => new ProductConflict(400, text);
type Input = Record<string, unknown>;
const protectedKeys = ["fulfillment","mtoMin","mtoMax","mtoStatus","mtoStockUnknown","confirmStock","mto"];
export function ownerFields(data: Input, role: string) {
  const retailKeys = ["retail","retailPrices","retailUnits","retailPrice","hargaRetail","prices","units","unitCode","factor","pcsFactor","channel","amount","mode","version","rules"];
  const catalogKeys = ["categoryId","category","catalogSlug","catalogDescription","weightGrams","lengthMm","widthMm","heightMm","posEnabled","retailEnabled","retailPublished","catalogSlugLocked","catalogVersion","readiness"];
  const rows = [data, ...(Array.isArray(data.variants) ? data.variants : [])];
  if (rows.some(row => row && typeof row === "object" && retailKeys.some(key => key in row))) {
    throw new ProductConflict(role === "Owner" ? 400 : 403, "Gunakan pengaturan khusus harga retail.");
  }
  if (rows.some(row => row && typeof row === "object" && catalogKeys.some(key => key in row))) {
    throw new ProductConflict(role === "Owner" ? 400 : 403, "Gunakan pengaturan khusus katalog produk.");
  }
  if (role === "Owner") return;
  if (rows.some(row =>
    row && typeof row === "object" && protectedKeys.some(key => key in row))) {
    throw new ProductConflict(403, "Pengaturan produksi hanya dapat diubah Owner.");
  }
}

export function settings(data: MtoFields, old?: MtoFields) {
  const config = {
    mtoStatus: data.mtoStatus === undefined ? old?.mtoStatus ?? null : data.mtoStatus,
    mtoMin: data.mtoMin === undefined ? old?.mtoMin ?? null : data.mtoMin,
    mtoMax: data.mtoMax === undefined ? old?.mtoMax ?? null : data.mtoMax,
  };
  if ((data.mtoMin === undefined) !== (data.mtoMax === undefined) || !validFields(config)) {
    throw invalid("Periksa status dan rentang hari produksi. Pre-order perlu rentang khusus.");
  }
  return config;
}

export function validateOption(parent: MtoProduct, variant: MtoFields) {
  if (parent.fulfillment === "MTO" && parent.mtoStatus === "PRE_ORDER" &&
      variant.mtoMin != null && (variant.mtoMin < parent.mtoMin! || variant.mtoMax! < parent.mtoMax!)) {
    throw invalid("Waktu varian tidak boleh lebih cepat dari pre-order produk.");
  }
}

export function productFields(data: Input, old?: MtoProduct & { stok: number; mtoStockUnknown: boolean }) {
  const fulfillment = data.fulfillment === undefined ? old?.fulfillment ?? "LEGACY" : data.fulfillment;
  if (fulfillment === "LEGACY") {
    const stok = data.stok === undefined ? old?.stok : Number(data.stok);
    if (stok == null || !Number.isInteger(stok) || stok > 2147483647 || stok < -2147483648 ||
        (data.stok !== undefined && typeof data.stok !== "number" &&
          !(typeof data.stok === "string" && /^-?\d+$/.test(data.stok)))) throw invalid("Isi stok produk.");
    if (old?.fulfillment === "MTO" && (data.confirmStock !== true || data.stok === undefined || stok < 0)) {
      throw invalid("Periksa dan konfirmasi stok untuk kembali ke mode stok.");
    }
    return { fulfillment, stok, mtoStockUnknown: false, mtoStatus:null, mtoMin:null, mtoMax:null };
  }
  if (fulfillment !== "MTO") throw invalid("Mode produk tidak dikenal.");
  const config = settings(data, old);
  if (!config.mtoStatus || (old?.fulfillment !== "MTO" && !data.mtoStatus)) throw invalid("Pilih status MTO.");
  return { fulfillment, stok: old?.stok ?? 0, mtoStockUnknown: old?.mtoStockUnknown ?? true, ...config };
}

export async function shopDays(tx: Prisma.TransactionClient, lock = false) {
  const row = lock
    ? (await tx.$queryRaw<typeof defaultDays[]>`SELECT "mtoMin","mtoMax" FROM "StoreSetting" WHERE id=1 FOR SHARE`)[0]
    : await tx.storeSetting.findUnique({ where: {id:1}, select:{ mtoMin:true, mtoMax:true } });
  return row ?? defaultDays;
}

type Catalog = Awaited<ReturnType<typeof lockProducts>>;
type Reference = { productId: number; variantId?: number | null; mto?: unknown };
export function checkSelection(catalog: Catalog, row: Reference, days: typeof defaultDays, inquiry = false) {
  const product = catalog.products.get(row.productId)!;
  if (isRetailReviewProduct(product.catalogSlug)) {
    throw new ProductConflict(409, "Produk uji hanya untuk pratinjau retail dan tidak dapat dipesan.");
  }
  const variant = row.variantId ? catalog.variants.get(row.variantId) : undefined;
  let quote = availability(product, variant, days);
  if (quote && !variant) {
    const options = [...catalog.variants.values()].filter(v => v.productId === product.id);
    if (options.length) {
      if (!inquiry && row.mto != null && orderable(quote)) throw invalid("Pilih variasi produk yang tersedia.");
      if (!inquiry || !options.some(v => orderable(availability(product,v,days)))) {
        throw new ProductConflict(409, "Pilihan berubah. Periksa variasi produk.");
      }
      quote = undefined;
    }
  }
  if (product.isArchived || !orderable(quote) || !sameMto(row.mto, quote)) {
    throw new ProductConflict(409, "Pilihan atau waktu produksi berubah. Muat ulang dan tinjau pesanan.");
  }
  return quote;
}

export function quantity(value: unknown) {
  const n = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!positive(n)) throw invalid("Jumlah harus bilangan bulat positif dalam batas yang dapat disimpan.");
  return n;
}
export function amount(value: number) {
  if (value !== 0 && !positive(value)) throw invalid("Nilai harga atau total di luar batas yang dapat disimpan.");
  return value;
}
