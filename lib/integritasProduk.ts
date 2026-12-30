import type { MtoFields } from "@/lib/mto";
import { Prisma } from "@/lib/generated/prisma";
import { NextResponse } from "next/server";

type Tx = Prisma.TransactionClient;
type Reference = { productId: number; variantId?: number | null };
type Product = MtoFields & { fulfillment: string; stok: number; id: number; nama_produk: string; isArchived: boolean; posEnabled:boolean; catalogSlug:string | null };
type Variant = MtoFields & { id: number; productId: number; name: string };

export class ProductConflict extends Error {
  constructor(readonly status: number, message: string, readonly archived?: boolean) {
    super(message);
  }
}

export function productIdOf(value: unknown) {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new ProductConflict(400, "ID produk atau variasi tidak valid.");
  }
  return id;
}

export function productError(error: unknown) {
  if (error instanceof ProductConflict) {
    const isArchived = error.archived;
    return NextResponse.json({
      error: error.message,
      ...(isArchived !== undefined && { code: "PRODUCT_IN_USE", isArchived }),
    }, { status: error.status });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2003", "P2034"].includes(error.code)) {
    return NextResponse.json({ error: "Data produk berubah atau masih dipakai. Muat ulang dan periksa arsip." }, { status: 409 });
  }
}

// Semua penulis rujukan mengambil kunci induk lebih dahulu, termasuk tabel
// yang hanya menyimpan angka variantId. PostgreSQL menahan kunci sampai commit.
export async function lockProducts(tx: Tx, refs: readonly Reference[], master = false) {
  const ids = [...new Set(refs.map(r => productIdOf(r.productId)))];
  const products = new Map<number, Product>();
  const variants = new Map<number, Variant>();
  if (ids.length) {
    const rows = await tx.$queryRaw<Product[]>`
      SELECT id, nama_produk, "catalogSlug", "isArchived", "posEnabled", stok, fulfillment, "mtoStatus", "mtoMin", "mtoMax" FROM "Product"
      WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
    if (rows.length !== ids.length) {
      throw new ProductConflict(master ? 404 : 409, "Produk tidak ditemukan. Muat ulang daftar produk.");
    }
    for (const p of rows) products.set(p.id, p);
    const options = await tx.$queryRaw<Variant[]>`
      SELECT id, "productId", name, "mtoStatus", "mtoMin", "mtoMax" FROM "ProductVariant"
      WHERE "productId" IN (${Prisma.join(ids)}) ORDER BY "productId", id FOR UPDATE`;
    for (const v of options) variants.set(v.id, v);
    for (const r of refs) {
      if (r.variantId == null || r.variantId === 0) continue;
      if (variants.get(productIdOf(r.variantId))?.productId !== r.productId) {
        throw new ProductConflict(master ? 404 : 409, "Variasi tidak ditemukan pada produk ini.");
      }
    }
  }
  return { products, variants };
}

export function assertPosEnabled(catalog:Awaited<ReturnType<typeof lockProducts>>, refs:readonly Reference[]) {
  if (refs.some(ref=>!catalog.products.get(ref.productId)?.posEnabled)) {
    throw new ProductConflict(409,"Produk tidak lagi aktif untuk POS. Tinjau pilihan sebelum melanjutkan.");
  }
}

// Panggil sesudah lockProducts. Tanpa daftar kandidat, seluruh produk akan dihapus.
export async function assertRemovable(tx: Tx, product: Pick<Product, "id" | "isArchived">, removing?: number[]) {
  if (removing?.length === 0) return;
  const productId = product.id;
  // ID lama tanpa FK bisa salah induk. Periksa ID kandidat juga di luar produk ini.
  const variantIds = removing ?? (await tx.productVariant.findMany({
    where: { productId }, select: { id: true },
  })).map(v => v.id);
  const variant = { variantId: { in: variantIds } };
  const ref = removing ? variant : { OR: [{ productId }, variant] };
  // Nama variasi tanpa ID bisa ambigu. Label Aneka tidak menentukan ID varian.
  const ambiguous = { productId, variantName: { not: null } };
  const used =
    await tx.transactionItem.findFirst({ where: removing ? {
      OR: [variant, { ...ambiguous, variantId: null }, { ...ambiguous, variantId: 0 }],
    } : ref, select: { id: true } }) ||
    await tx.orderRequestItem.findFirst({ where: removing ? {
      OR: [variant, { ...ambiguous, variantId: 0 }],
    } : ref, select: { id: true } }) ||
    await tx.onlineOrderItem.findFirst({ where: removing ? {
      productId, variantId: { in: variantIds },
    } : { productId }, select: { id: true } }) ||
    await tx.userCartItem.findFirst({ where: ref, select: { id: true } }) ||
    await tx.productPrice.findFirst({ where: ref, select: { id: true } }) ||
    (!removing && await tx.productUnit.findFirst({where:{productId},select:{code:true}})) ||
    await tx.customerPrice.findFirst({ where: ref, select: { id: true } }) ||
    (!removing && await tx.tarifPengrajin.findFirst({ where: { productId }, select: { id: true } }));
  if (!used) return;
  const advice = product.isArchived
    ? "Produk sudah diarsipkan. Biarkan di arsip untuk menjaga riwayat."
    : "Pilih Arsipkan jika produk sudah tidak diproduksi.";
  throw new ProductConflict(409,
    (removing ? "Variasi masih dipakai. Pertahankan variasi ini. " : "Produk masih dipakai dan tidak dapat dihapus. ") + advice,
    product.isArchived);
}
