import { ownerFields, productFields, settings, shopDays, validateOption } from "@/lib/mtoServer";
import { availability, orderable, type MtoFields } from "@/lib/mto";
import { hapusProduk } from "@/lib/hapusProduk";
import { ProductConflict, assertRemovable, lockProducts, productError, productIdOf } from "@/lib/integritasProduk";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { bacaFoto, bacaGaleri, bersihkanFoto, DataProdukError, semuaFoto } from "@/lib/fotoProdukServer";
import { actorFromUser, requireRole, requireUser, singleMode, invalidMode } from "@/lib/apiAuth";
import { normalisasiNamaProduk } from "@/lib/namaProduk";
import { isRetailReviewProduct } from "@/lib/retailReviewProducts";

export const dynamic = 'force-dynamic';

const varianProduk = {
  select: { mtoStatus:true, mtoMin:true, mtoMax:true, id: true, name: true, priceModifier: true, gambar: true },
  orderBy: { order: "asc" },
} as const;

type VarianLama = MtoFields & { id: number; name: string; gambar: string | null; priceModifier: number | null };

// Ambil nilai apa adanya agar Owner tetap bisa memperbaiki data lama yang tidak valid.
function auditMto(row: MtoFields) {
  return { mtoStatus:row.mtoStatus, mtoMin:row.mtoMin, mtoMax:row.mtoMax };
}
function auditOptions(rows: VarianLama[]) {
  return rows.map(row=>({ id:row.id, ...auditMto(row) }));
}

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
      ...settings(v, asal),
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
    const mode = singleMode(new URL(request.url).searchParams, ["public", "arsip", "tamu", "pos"]);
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
          catalogSlug: true,
          nama_produk: true,
          stok: true, fulfillment:true, mtoStatus:true, mtoMin:true, mtoMax:true,
          barcode: mode === "tamu",
          gambar: true,
          gambarTambahan: true,
          gambarPosX: true,
          gambarPosY: true,
          variants: {
            select: { id: true, name: true, gambar: true, mtoStatus:true, mtoMin:true, mtoMax:true },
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
      const days = await shopDays(prisma);
      return NextResponse.json(products.flatMap(p => {
        if (isRetailReviewProduct(p.catalogSlug)) return [];
        const mto = availability(p, undefined, days);
        if (mto?.status === "HIDDEN") return [];
        const variants = p.variants.flatMap(v => {
          const option = availability(p, v, days);
          return option?.status === "HIDDEN" ? [] : [{
            id: v.id, name: v.name, gambar: v.gambar, ...(option && {mto:option}),
          }];
        });
        if (p.variants.length && !variants.length) return [];
        const tersedia = mto ? orderable(mto) && (!variants.length || variants.some(v=>orderable(v.mto))) : p.stok > 0;
        return [{
          id:p.id, nama_produk:p.nama_produk, gambar:p.gambar, gambarTambahan:p.gambarTambahan,
          gambarPosX:p.gambarPosX, gambarPosY:p.gambarPosY, ...(mode==="tamu" && {barcode:p.barcode}),
          variants, tersedia, mto,
        }];
      }));
    }

    const products = await prisma.product.findMany({
      where: { isArchived: showArsip, ...(mode === "pos" && {posEnabled:true}) },
      orderBy: { id: "desc" },
      include: {
        variants: varianProduk
      }
    });
    const days = await shopDays(prisma);
    return NextResponse.json(products.map(p => ({
      ...p, mto: availability(p, undefined, days),
      variants:p.variants.map(v=>({...v,mto:availability(p,v,days)})),
    })));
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
    ownerFields(data, auth.user.role);

    let finalBarcode = data.barcode;
    if (!finalBarcode || finalBarcode.trim() === "") {
      finalBarcode = `LINA-${Date.now().toString().slice(-6)}`;
    }

    const config = productFields(data);
    const variants = bacaVarian(data.variants ?? []);
    for (const variant of variants) validateOption(config, variant);
    const newProduct = await prisma.product.create({
      data: {
        nama_produk: normalisasiNamaProduk(data.nama_produk),
        harga: Number(data.harga),
        satuanHarga: data.satuanHarga || "pcs",
        ...config,
        barcode: finalBarcode,
        ...bacaGaleri(data),
        gambarPosX: data.gambarPosX != null ? Math.max(0, Math.min(100, Number(data.gambarPosX))) : 50,
        gambarPosY: data.gambarPosY != null ? Math.max(0, Math.min(100, Number(data.gambarPosY))) : 50,
        variants: { create: variants },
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
      description: config.fulfillment === "MTO"
        ? `${actor.name} menambahkan produk MTO ${newProduct.nama_produk}.`
        : `${actor.name} menambahkan produk ${newProduct.nama_produk} dengan stok ${newProduct.stok}.`,
      actor,
      metadata: {
        harga: newProduct.harga,
        ...config,
        variants:auditOptions(newProduct.variants),
        barcode: newProduct.barcode,
      },
    });
    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    return productError(error) ?? NextResponse.json({ error: "Gagal membuat produk" }, { status: 500 });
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
    ownerFields(data, auth.user.role);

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

    const id = productIdOf(data.id);
    const { before, fotoLama, updatedProduct } = await prisma.$transaction(async tx => {
      await lockProducts(tx, [{ productId: id }], true);
      const before = await tx.product.findUniqueOrThrow({
        where: { id: Number(data.id) },
        include: { variants: varianProduk },
      });
      if (normalisasiNamaProduk(data.nama_produk) !== before.nama_produk &&
          await tx.transactionItem.findFirst({ where: { productId: id, nameSource: null }, select: { id: true } })) {
        throw new ProductConflict(409, "Amankan nama pada riwayat lama sebelum mengganti nama produk.");
      }
      const fotoLama = semuaFoto(before);
      const variants = isOwner && data.variants !== undefined
        ? bacaVarian(data.variants, before.variants, fotoLama)
        : undefined;

      const config = productFields(data, before);
      for (const variant of variants ?? before.variants) validateOption(config, variant);
      const removed = variants && before.variants.filter(v => !variants.some(item => item.id === v.id)).map(v => v.id);
      if (removed) await assertRemovable(tx, before, removed);

      const finalBarcode = isOwner && data.barcode !== undefined
        ? data.barcode?.trim() || `LINA-${Date.now().toString().slice(-6)}`
        : before.barcode;

      const updatedProduct = await tx.product.update({
        where: { id: Number(data.id) },
        data: {
          nama_produk: normalisasiNamaProduk(data.nama_produk),
          // Hindari menimpa perubahan paralel Owner dengan nilai sebelum edit Admin.
          ...(isOwner && {
            harga: data.harga === undefined ? before.harga : Number(data.harga),
            satuanHarga: data.satuanHarga || before.satuanHarga || "pcs",
            barcode: finalBarcode,
          }),
          ...config,
          ...bacaGaleri(data, before),
          gambarPosX: data.gambarPosX != null ? Math.max(0, Math.min(100, Number(data.gambarPosX))) : (before?.gambarPosX ?? 50),
          gambarPosY: data.gambarPosY != null ? Math.max(0, Math.min(100, Number(data.gambarPosY))) : (before?.gambarPosY ?? 50),
          // Pertahankan id untuk keranjang, pesanan, dan harga pelanggan.
          variants: variants && {
            deleteMany: { id: { in: removed } },
            update: variants.flatMap(({ id, ...fields }) => id ? [{ where: { id }, data: fields }] : []),
            create: variants.filter(v => !v.id),
          },
        },
        include: {
          variants: varianProduk
        }
      });
      return { before, fotoLama, updatedProduct };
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
              stok: before.stok, fulfillment:before.fulfillment, ...auditMto(before),
              variants:auditOptions(before.variants),
              barcode: before.barcode,
              punyaGambar: Boolean(before.gambar),
            }
          : null,
        sesudah: {
          nama_produk: updatedProduct.nama_produk,
          harga: updatedProduct.harga,
          stok: updatedProduct.stok, fulfillment:updatedProduct.fulfillment, ...auditMto(updatedProduct),
          variants:auditOptions(updatedProduct.variants),
          barcode: updatedProduct.barcode,
          punyaGambar: Boolean(updatedProduct.gambar),
        },
      },
    });
    return NextResponse.json(updatedProduct);
  } catch (error) {
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    return productError(error) ?? NextResponse.json({ error: "Gagal memperbarui produk" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  return hapusProduk(request);
}
