import "server-only";
import prisma from "@/lib/prisma";
import manifest from "@/scripts/retail-gallery-manifest.json";
import { productPriceOptions } from "@/scripts/retail-gallery-pricing.cjs";

export async function getRetailGalleryPreview() {
  const ids = manifest.productIds;
  const [products, prices, logs] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: ids } }, include: { variants: true } }),
    prisma.productPrice.findMany({ where: { productId: { in: ids }, channel: "RETAIL", unitCode: "pcs" } }),
    prisma.activityLog.findMany({ where: { entity: "RetailGallerySeed", entityId: { in: ids.map(String) } },
      select: { entityId: true, createdAt: true } }),
  ]);
  const byId = new Map(products.map((row) => [row.id, row]));
  const seeded = new Map(logs.map((row) => [Number(row.entityId), row.createdAt]));
  return ids.map((id) => {
    const product = byId.get(id);
    if (!product) return { id, name: "Produk tidak ditemukan", status: "HILANG", slug: null, options: [] };
    const options = productPriceOptions(product).map((option) => ({
      ...option,
      name: option.variantId === null ? product.nama_produk : product.variants.find((row) => row.id === option.variantId)?.name ?? "Varian tidak ditemukan",
      currentRetail: prices.find((row) => row.productId === id && row.variantId === option.variantId)?.amount ?? null,
    }));
    return { id, name: product.nama_produk, slug: product.catalogSlug,
      status: product.isArchived ? "ARSIP" : seeded.has(id) ? "DIINISIALISASI" : "PRATINJAU",
      basis: product.satuanHarga, sourceBase: product.harga, initializedAt: seeded.get(id) ?? null, options };
  });
}
