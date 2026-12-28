import { ownerFields, settings, validateOption } from "@/lib/mtoServer";
import { assertRemovable, lockProducts, productError, productIdOf } from "@/lib/integritasProduk";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { bacaFoto, bersihkanFoto, DataProdukError } from "@/lib/fotoProdukServer";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole } from "@/lib/apiAuth";

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const { id } = await params;
    const variants = await prisma.productVariant.findMany({
      where: { productId: Number(id) },
      orderBy: { order: "asc" },
    });
    return NextResponse.json(variants);
  } catch {
    return NextResponse.json({ error: "Gagal memuat varian produk" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const { id } = await params;
    const data = await request.json();
    ownerFields(data, auth.user.role);
    const productId = Number(id);

    // Check jika produk ada
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: "Produk tidak ditemukan" }, { status: 404 });
    }

    // Check jika variant name sudah ada
    const existingVariant = await prisma.productVariant.findFirst({
      where: { productId, name: data.name?.trim() },
    });
    if (existingVariant) {
      return NextResponse.json({ error: "Varian dengan nama ini sudah ada" }, { status: 400 });
    }

    // Get highest order number
    const lastVariant = await prisma.productVariant.findFirst({
      where: { productId },
      orderBy: { order: "desc" },
    });
    const nextOrder = (lastVariant?.order ?? -1) + 1;

    const newVariant = await prisma.$transaction(async tx => {
      const { products } = await lockProducts(tx, [{ productId }], true);
      validateOption(products.get(productId)!, settings(data));
      return tx.productVariant.create({
        data: {
          productId,
          name: data.name?.trim(),
          gambar: bacaFoto(data.gambar),
          priceModifier: Number(data.price) || 0,
          order: nextOrder,
          ...settings(data),
        },
      });
    });

    await recordActivityLog({
      action: "TAMBAH",
      entity: "Varian Produk",
      entityId: newVariant.id.toString(),
      title: `Varian ditambahkan: ${product.nama_produk} - ${newVariant.name}`,
      description: `${actor.name} menambahkan varian ${newVariant.name} ke produk ${product.nama_produk}.`,
      actor,
      metadata: {
        productId,
        variantName: newVariant.name,
        ...settings({},newVariant),
        priceModifier: newVariant.priceModifier,
      },
    });

    return NextResponse.json(newVariant, { status: 201 });
  } catch (error) {
    const response = productError(error);
    if (response) return response;
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Error creating variant:", error);
    return NextResponse.json({ error: "Gagal membuat varian produk" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;

    const { id } = await params;
    const data = await request.json();
    ownerFields(data, auth.user.role);
    const productId = Number(id);

    // Check duplicate name jika mengubah name
    if (data.name) {
      const existingVariant = await prisma.productVariant.findFirst({
        where: {
          productId,
          name: data.name.trim(),
          id: { not: Number(data.variantId) },
        },
      });
      if (existingVariant) {
        return NextResponse.json({ error: "Varian dengan nama ini sudah ada" }, { status: 400 });
      }
    }

    const where = { id: Number(data.variantId), productId };
    const { before, updatedVariant } = await prisma.$transaction(async tx => {
      const { products } = await lockProducts(tx, [{ productId, variantId: productIdOf(data.variantId) }], true);
      const before = await tx.productVariant.findUniqueOrThrow({ where });
      const config = settings(data, before);
      validateOption(products.get(productId)!, config);
      const updatedVariant = await tx.productVariant.update({
        where,
        data: {
          name: data.name?.trim(),
          ...config,
          gambar: data.gambar === undefined ? undefined : bacaFoto(data.gambar, before.gambar ? [before.gambar] : []),
          priceModifier: data.price === undefined ? undefined : Number(data.price) || 0,
        },
      });
      return { before, updatedVariant };
    });
    if (before.gambar && before.gambar !== updatedVariant.gambar) await bersihkanFoto([before.gambar]);

    await recordActivityLog({
      actor: actorFromUser(auth.user), action:"UPDATE", entity:"Varian Produk", entityId:where.id,
      title:"Perubahan variasi produk", description: updatedVariant.name,
      metadata:{ sebelum:{mtoStatus:before.mtoStatus,mtoMin:before.mtoMin,mtoMax:before.mtoMax}, sesudah:settings({}, updatedVariant) },
    });
    return NextResponse.json(updatedVariant);
  } catch (error) {
    const response = productError(error);
    if (response) return response;
    if (error instanceof DataProdukError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Error updating variant:", error);
    return NextResponse.json({ error: "Gagal memperbarui varian produk" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const { id } = await params;
    const data = await request.json().catch(() => null);
    const productId = productIdOf(id);
    const variantId = productIdOf(data?.variantId);
    const { product, variant } = await prisma.$transaction(async tx => {
      const { products } = await lockProducts(tx, [{ productId, variantId }], true);
      const product = products.get(productId)!;
      await assertRemovable(tx, product, [variantId]);
      const variant = await tx.productVariant.delete({ where: { id: variantId, productId } });
      return { product, variant };
    });
    if (variant.gambar) await bersihkanFoto([variant.gambar]);

    await recordActivityLog({
      action: "HAPUS",
      entity: "Varian Produk",
      entityId: data.variantId,
      title: `Varian dihapus: ${product?.nama_produk} - ${variant.name}`,
      description: `${actor.name} menghapus varian ${variant.name} dari produk ${product?.nama_produk}.`,
      actor,
      metadata: {
        productId,
        variantName: variant.name,
        priceModifier: variant.priceModifier,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "Gagal menghapus varian produk" }, { status: 500 });
  }
}
