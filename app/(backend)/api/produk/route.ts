import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { bacaFoto, bacaGaleri, bersihkanFoto, DataProdukError, semuaFoto } from "@/lib/fotoProdukServer";
import { actorFromUser, requireRole, requireUser, singleMode, invalidMode } from "@/lib/apiAuth";
import { normalisasiNamaProduk } from "@/lib/namaProduk";

export const dynamic = 'force-dynamic';

const varianProduk = {
  select: { id: true, name: true, priceModifier: true, gambar: true },
  orderBy: { order: "asc" },
} as const;

type VarianLama = { id: number; name: string; gambar: string | null; priceModifier: number | null };

function bacaVarian(input: unknown, lama: VarianLama[] = [], fotoLama: string[] = []) {
  if (!Array.isArray(input)) throw new DataProdukError("Daftar variasi tidak valid.");
  const nama = new Set<string>();
  const ids = new Set<number>();
  return input.filter(v => typeof v?.name === "string" && v.name.trim()).map((v, order) => {
    const name = v.name.trim();
    // Form lama belum mengirim id. Cocokkan nama supaya keranjang tetap terhubung.
    const asal = lama.find(item => v.id != null ? item.id === v.id : item.name === name);
    if (v.id != null && !asal) throw new DataProdukError("Variasi sudah berubah. Muat ulang produk.");
    if (nama.has(name) || (asal && ids.has(asal.id))) throw new DataProdukError("Variasi tidak boleh sama.");
    nama.add(name);
    if (asal) ids.add(asal.id);
    return {
      id: asal?.id,
      name,
      gambar: v.gambar === undefined ? asal?.gambar ?? null : bacaFoto(v.gambar, fotoLama),
      priceModifier: v.priceModifier == null ? asal?.priceModifier ?? null : Number(v.priceModifier),
      order,
    };
  });
}

export async function GET(request: Request) {
  try {
    const mode = singleMode(new URL(request.url).searchParams, ["public", "arsip", "tamu"]);
    if (mode === false) return invalidMode();
    const showArsip = mode === "arsip";
    if (mode !== "public") {
      const auth = mode === "tamu" ? await requireUser(request) : await requireRole(request, ["Owner", "Admin"]);
      if (!auth.ok) return auth.response;
    }
    if (mode === "public" || mode === "tamu") {
      const products = await prisma.product.findMany({
        where: { isArchived: false },
        orderBy: { id: "desc" },
        select: {
          id: true,
          nama_produk: true,
          stok: true,
          barcode: mode === "tamu",
          gambar: true,
          gambarTambahan: true,
          gambarPosX: true,
          gambarPosY: true,
          variants: {
            select: { id: true, name: true, gambar: true },
            orderBy: { order: "asc" }
          },
        },
      });

      // Katalog publik sengaja TIDAK membawa harga, `priceModifier`, maupun
      // angka stok. Harga di toko ini ditentukan per pelanggan lewat negosiasi,
      // jadi mengirimnya ke browser sama saja membocorkannya — tidak menampilkan
      // di layar tidak menolong bila datanya tetap ada di respons dan bisa
      // dibaca lewat DevTools. Yang dibagikan hanya `tersedia`, secukupnya
      // untuk menandai produk habis tanpa mengungkap jumlahnya.
      // Harga tetap dihitung server saat pesanan masuk (POST /api/request-pesanan),
      // jadi menghapusnya di sini tidak memutus alur pemesanan.
      return NextResponse.json(
        products.map(({ stok, ...product }) => ({ ...product, tersedia: stok > 0 }))
      );
    }

    const products = await prisma.product.findMany({
      where: { isArchived: showArsip },
      orderBy: { id: "desc" },
      include: {
        variants: varianProduk
      }
    });
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "Gagal memuat produk" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    if (new URL(request.url).search) return invalidMode();
    const data = await request.json();

    let finalBarcode = data.barcode;
    if (!finalBarcode || finalBarcode.trim() === "") {
      finalBarcode = `LINA-${Date.now().toString().slice(-6)}`;
    }

    const newProduct = await prisma.product.create({
      data: {
        nama_produk: normalisasiNamaProduk(data.nama_produk),
        harga: Number(data.harga),
        satuanHarga: data.satuanHarga || "pcs",
        stok: Number(data.stok),
        barcode: finalBarcode,
        ...bacaGaleri(data),
        gambarPosX: data.gambarPosX != null ? Math.max(0, Math.min(100, Number(data.gambarPosX))) : 50,
        gambarPosY: data.gambarPosY != null ? Math.max(0, Math.min(100, Number(data.gambarPosY))) : 50,
        variants: { create: bacaVarian(data.variants ?? []) },
      },
      include: {
        variants: varianProduk
      }
    });
    await recordActivityLog({
      action: "TAMBAH",
      entity: "Produk",
      entityId: newProduct.id,
      title: `Produk ditambahkan: ${newProduct.nama_produk}`,
      description: `${actor.name} menambahkan produk ${newProduct.nama_produk} dengan stok ${newProduct.stok}.`,
      actor,
      metadata: {
        harga: newProduct.harga,
        stok: newProduct.stok,
        barcode: newProduct.barcode,
      },
    });
    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Gagal membuat produk" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    // Pembatasan peran (server-side): Admin boleh ubah data non-harga + arsip/pulihkan;
    // harga, satuan harga, dan variasi hanya Owner.
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);
    const isOwner = auth.user.role === "Owner";

    if (new URL(request.url).search) return invalidMode();
    const data = await request.json();

    if (data.action !== undefined && !["arsipkan", "batalkanArsip"].includes(data.action)) return invalidMode();
    if (!isOwner && ["harga", "satuanHarga", "barcode", "variants"].some(key => key in data)) {
      return NextResponse.json({ error: "Kolom ini hanya dapat diubah Owner." }, { status: 403 });
    }
    if (data.action === "arsipkan" || data.action === "batalkanArsip") {
      const isArchived = data.action === "arsipkan";
      const updated = await prisma.product.update({
        where: { id: Number(data.id) },
        data: { isArchived },
      });
      const actionLabel = isArchived ? "diarsipkan" : "dipulihkan dari arsip";
      await recordActivityLog({
        action: isArchived ? "ARSIP" : "PULIHKAN",
        entity: "Produk",
        entityId: updated.id,
        title: `Produk ${actionLabel}: ${updated.nama_produk}`,
        description: `${actor.name} ${actionLabel} produk ${updated.nama_produk}.`,
        actor,
        metadata: { isArchived },
      });
      return NextResponse.json(updated);
    }

    const before = await prisma.product.findUnique({
      where: { id: Number(data.id) },
      include: { variants: varianProduk },
    });
    if (!before) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    const fotoLama = semuaFoto(before);
    const variants = isOwner && data.variants !== undefined
      ? bacaVarian(data.variants, before.variants, fotoLama)
      : undefined;

    const finalBarcode = isOwner && data.barcode !== undefined
      ? data.barcode?.trim() || `LINA-${Date.now().toString().slice(-6)}`
      : before.barcode;

    const updatedProduct = await prisma.product.update({
      where: { id: Number(data.id) },
      data: {
        nama_produk: normalisasiNamaProduk(data.nama_produk),
        // Hindari menimpa perubahan paralel Owner dengan nilai sebelum edit Admin.
        ...(isOwner && {
          harga: Number(data.harga),
          satuanHarga: data.satuanHarga || before.satuanHarga || "pcs",
          barcode: finalBarcode,
        }),
        stok: Number(data.stok),
        ...bacaGaleri(data, before),
        gambarPosX: data.gambarPosX != null ? Math.max(0, Math.min(100, Number(data.gambarPosX))) : (before?.gambarPosX ?? 50),
        gambarPosY: data.gambarPosY != null ? Math.max(0, Math.min(100, Number(data.gambarPosY))) : (before?.gambarPosY ?? 50),
        // Pertahankan id untuk keranjang, pesanan, dan harga pelanggan.
        variants: variants && {
          deleteMany: { id: { in: before.variants.filter(v => !variants.some(item => item.id === v.id)).map(v => v.id) } },
          update: variants.flatMap(({ id, ...fields }) => id ? [{ where: { id }, data: fields }] : []),
          create: variants.filter(v => !v.id),
        },
      },
      include: {
        variants: varianProduk
      }
    });
    await bersihkanFoto(fotoLama, semuaFoto(updatedProduct));
    await recordActivityLog({
      action: "UPDATE",
      entity: "Produk",
      entityId: updatedProduct.id,
      title: `Produk diperbarui: ${updatedProduct.nama_produk}`,
      description: `${actor.name} memperbarui data produk ${updatedProduct.nama_produk}.`,
      actor,
      metadata: {
        sebelum: before
          ? {
              nama_produk: before.nama_produk,
              harga: before.harga,
              stok: before.stok,
              barcode: before.barcode,
              punyaGambar: Boolean(before.gambar),
            }
          : null,
        sesudah: {
          nama_produk: updatedProduct.nama_produk,
          harga: updatedProduct.harga,
          stok: updatedProduct.stok,
          barcode: updatedProduct.barcode,
          punyaGambar: Boolean(updatedProduct.gambar),
        },
      },
    });
    return NextResponse.json(updatedProduct);
  } catch (error) {
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Gagal memperbarui produk" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    // Hapus permanen bersifat destruktif → hanya Owner (dicek di server, bukan cuma UI).
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    if (new URL(request.url).search) return invalidMode();
    const data = await request.json();
    const { id } = data;
    const product = await prisma.product.findUnique({ where: { id: Number(id) }, include: { variants: varianProduk } });

    await prisma.$transaction(async (tx) => {
      await tx.orderRequestItem.deleteMany({ where: { productId: Number(id) } });
      await tx.transactionItem.deleteMany({ where: { productId: Number(id) } });
      await tx.product.delete({ where: { id: Number(id) } });
    });

    await bersihkanFoto(semuaFoto(product));
    await recordActivityLog({
      action: "HAPUS",
      entity: "Produk",
      entityId: id,
      title: `Produk dihapus: ${product?.nama_produk || `ID ${id}`}`,
      description: `${actor.name} menghapus produk ${product?.nama_produk || `ID ${id}`} secara permanen.`,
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
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus produk" }, { status: 500 });
  }
}
