import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { bersihkanFoto, semuaFoto } from "@/lib/fotoProdukServer";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole } from "@/lib/apiAuth";

// Method DELETE: Untuk dipanggil frontend saat menekan tombol "Hapus"
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const { id: idParam } = await params;
    const id = Number(idParam);
    const product = await prisma.product.delete({
      where: { id },
      include: { variants: { select: { gambar: true } } },
    });
    await bersihkanFoto(semuaFoto(product));

    await recordActivityLog({
      action: "HAPUS",
      entity: "Produk",
      entityId: id,
      title: `Produk dihapus: ${product?.nama_produk || `ID ${id}`}`,
      description: `${actor.name} menghapus produk ${product?.nama_produk || `ID ${id}`}.`,
      actor,
      metadata: product
        ? {
            nama_produk: product.nama_produk,
            harga: product.harga,
            stok: product.stok,
            barcode: product.barcode,
          }
        : null,
    });

    return NextResponse.json({ message: "Produk berhasil dihapus" });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus produk" },
      { status: 500 }
    );
  }
}
