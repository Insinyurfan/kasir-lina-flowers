import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { bersihkanFoto, semuaFoto } from "@/lib/fotoProdukServer";
import { assertRemovable, lockProducts, productError, productIdOf } from "@/lib/integritasProduk";

export async function hapusProduk(request: Request, params?: Promise<{ id: string }>) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
    const id = productIdOf(params ? (await params).id : (await request.json().catch(() => null))?.id);
    const product = await prisma.$transaction(async tx => {
      const { products } = await lockProducts(tx, [{ productId: id }], true);
      await assertRemovable(tx, products.get(id)!);
      return tx.product.delete({
        where: { id }, include: { variants: { select: { gambar: true } } },
      });
    });
    await bersihkanFoto(semuaFoto(product));
    const actor = actorFromUser(auth.user);
    await recordActivityLog({
      action: "HAPUS", entity: "Produk", entityId: id,
      title: `Produk dihapus: ${product.nama_produk}`,
      description: `${actor.name} menghapus produk ${product.nama_produk} secara permanen.`,
      actor, metadata: { nama_produk: product.nama_produk, harga: product.harga, stok: product.stok, barcode: product.barcode },
    });
    return NextResponse.json(params ? { message: "Produk berhasil dihapus" } : { success: true });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "Penghapusan produk gagal. Silakan coba lagi." }, { status: 500 });
  }
}
