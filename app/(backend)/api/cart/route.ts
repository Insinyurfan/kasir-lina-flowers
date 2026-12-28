import { amount, checkSelection, quantity as readQuantity, shopDays } from "@/lib/mtoServer";
import { availability, orderable, sameMto, type Mto } from "@/lib/mto";
import { assertPosEnabled, lockProducts, productError } from "@/lib/integritasProduk";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { computeCartRowId, hitungHargaSatuan } from "@/lib/satuan";
import { requireUser } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

type CartScope = "produk" | "pos";

type CartPayloadItem = {
  mto?: Mto;
  id?: number | string;
  productId?: number;
  variantId?: number | null;
  label?: string | null;
  quantity?: number;
  harga?: number;
  hargaAwal?: number;
  hargaBase?: number;
  hargaBaseAsli?: number;
  satuanPesan?: string;
};

function checkScope(scope: unknown, role: string, mismatch: boolean) {
  if (mismatch || (scope !== "produk" && scope !== "pos")) {
    return NextResponse.json({ error: "Keranjang tidak valid." }, { status: 400 });
  }
  if (role === "Tamu" && scope !== "produk") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
}

async function guestCart(userId: number) {
  const rows = await prisma.userCartItem.findMany({
    where: { cart: { userId, scope: "produk" } },
    include: { product: { include:{ variants:true } } },
    orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
  });
  const days = await shopDays(prisma);
  const items = rows.map(({product:p, quantity}) => {
    const mto = availability(p,undefined,days);
    const ready = mto ? orderable(mto) && (!p.variants.length || p.variants.some(v=>orderable(availability(p,v,days)))) : p.stok>0;
    if (p.isArchived || !ready) return { id:computeCartRowId(p.id,null,"pcs"), productId:p.id,
      nama_produk:"Pilihan tidak tersedia", quantity, tersedia:false };
    return { id:computeCartRowId(p.id,null,"pcs"), productId:p.id, nama_produk:p.nama_produk,
      gambar:p.gambar, barcode:p.barcode, quantity, tersedia:true, ...(!p.variants.length && {mto}) };
  });
  return NextResponse.json({items});
}

type QueryClient = Pick<typeof prisma, "$queryRaw" | "$executeRaw">;

const getOrCreateCartId = async (client: QueryClient, userId: number, scope: CartScope) => {
  const existing = await client.$queryRaw<Array<{ id: number }>>`
    SELECT "id" FROM "UserCart" WHERE "userId" = ${userId} AND "scope" = ${scope} LIMIT 1
  `;

  if (existing[0]?.id) return existing[0].id;

  const created = await client.$queryRaw<Array<{ id: number }>>`
    INSERT INTO "UserCart" ("userId", "scope", "createdAt", "updatedAt")
    VALUES (${userId}, ${scope}, NOW(), NOW())
    ON CONFLICT ("userId", "scope") DO UPDATE SET "updatedAt" = NOW()
    RETURNING "id"
  `;

  return created[0].id;
};

const getCartItems = async (userId: number, scope: CartScope) => {
  // Catatan: ci."priceOverride" menyimpan HARGA DASAR yang sudah disesuaikan (per satuanHarga).
  // Harga per satuan pesan (harga & hargaAwal) dihitung ulang di JS agar konsisten dengan client.
  const rows = await prisma.$queryRaw<
    Array<{
      id: number;
      productId: number;
      variantId: number | null;
      variantName: string | null;
      label: string | null;
      nama_produk: string;
      hargaBase: number;
      hargaBaseAsli: number;
      satuanHarga: string;
      satuanPesan: string;
      quantity: number;
      stok: number;
      mto: Mto | null;
      barcode: string | null;
      gambar: string | null;
    }>
  >`
    SELECT
      CASE WHEN ci."variantId" IS NOT NULL THEN p."id" * 1000000 + ci."variantId" ELSE p."id" END AS "id",
      p."id" AS "productId",
      ci."variantId",
      v."name" AS "variantName",
      ci."label",
      p."nama_produk",
      COALESCE(ci."priceOverride", v."priceModifier", p."harga")::int AS "hargaBase",
      COALESCE(v."priceModifier", p."harga")::int AS "hargaBaseAsli",
      COALESCE(p."satuanHarga", 'pcs') AS "satuanHarga",
      COALESCE(ci."satuanPesan", 'pcs') AS "satuanPesan",
      ci.mto,
      CASE WHEN p.fulfillment = 'LEGACY' AND ci.mto IS NULL AND NOT (${scope} = 'pos' AND p."posEnabled" = false)
        THEN LEAST(ci."quantity", p."stok")
        ELSE ci."quantity" END AS "quantity",
      p."stok"::int AS "stok",
      p."barcode",
      COALESCE(v."gambar", p."gambar") AS "gambar"
    FROM "UserCart" c
    JOIN "UserCartItem" ci ON ci."cartId" = c."id"
    JOIN "Product" p ON p."id" = ci."productId"
    LEFT JOIN "ProductVariant" v ON v."id" = ci."variantId" AND v."productId" = p."id"
    WHERE c."userId" = ${userId}
      AND c."scope" = ${scope}
      AND (p.fulfillment <> 'LEGACY' OR ci.mto IS NOT NULL OR p."stok" > 0
        OR (${scope} = 'pos' AND p."posEnabled" = false))
    ORDER BY ci."updatedAt" ASC, ci."id" ASC
  `;

  const products = await prisma.product.findMany({
    where:{id:{in:rows.map(r=>r.productId)}},include:{variants:true},
  });
  const days = await shopDays(prisma);
  return rows.map(row => {
    const p = products.find(p=>p.id===row.productId);
    const variant = p?.variants.find(v=>v.id===row.variantId);
    const current = p && availability(p,variant,days);
    const stale = !p || p.isArchived || (scope === "pos" && !p.posEnabled) || (row.variantId && !variant) ||
      (current && p.variants.length && !variant) || !orderable(current) || !sameMto(row.mto,current);
    return {
      ...row, stale:Boolean(stale), current,
      // Id baris ikut satuan pesan + kode pelanggan (label) agar tetap baris terpisah.
      id: computeCartRowId(row.productId, row.variantId, row.satuanPesan, row.label),
      harga: hitungHargaSatuan(row.hargaBase, row.satuanHarga, row.satuanPesan),
      hargaAwal: hitungHargaSatuan(row.hargaBaseAsli, row.satuanHarga, row.satuanPesan),
    };
  });
};

const getCartMeta = async (userId: number, scope: CartScope) => {
  const rows = await prisma.$queryRaw<
    Array<{
      customerName: string | null;
      paymentMethod: string | null;
      sessionActive: boolean;
    }>
  >`
    SELECT
      "customerName",
      "paymentMethod",
      "sessionActive"
    FROM "UserCart"
    WHERE "userId" = ${userId}
      AND "scope" = ${scope}
    LIMIT 1
  `;

  return (
    rows[0] || {
      customerName: null,
      paymentMethod: null,
      sessionActive: false,
    }
  );
};

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const userId = auth.user.id;
  const scope = searchParams.get("scope") as CartScope;
  const invalid = checkScope(scope, auth.user.role, searchParams.getAll("scope").length !== 1 ||
    searchParams.getAll("userId").some(id => id !== String(userId)));
  if (invalid) return invalid;

  try {
    if (auth.user.role === "Tamu") return await guestCart(userId);
    const items = await getCartItems(userId, scope);
    const meta = await getCartMeta(userId, scope);
    return NextResponse.json({ items, ...meta });
  } catch {
    return NextResponse.json({ error: "Gagal memuat keranjang." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireUser(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json();
    const userId = auth.user.id;
    const scope = payload?.scope;
    const invalid = checkScope(scope, auth.user.role, new URL(request.url).searchParams.size > 0 ||
      (payload?.userId !== undefined && payload.userId !== userId));
    if (invalid) return invalid;

    if (!Array.isArray(payload.items)) return NextResponse.json({ error: "Item tidak valid." }, { status: 400 });
    const items = payload.items as CartPayloadItem[];
    const guest = auth.user.role === "Tamu";
    if (guest) {
      const invalidItems = () => NextResponse.json({ error: "Sesuaikan produk atau jumlah pesanan." }, { status: 400 });
      const ids = items.map(item => Number(item?.productId));
      if (new Set(ids).size !== ids.length || items.some(item =>
        !Number.isSafeInteger(item?.productId) || Number(item.productId) < 1 ||
        !Number.isSafeInteger(item.quantity) || Number(item.quantity) < 1 ||
        Object.keys(item).some(key => !["productId", "quantity"].includes(key))
      ) || Object.keys(payload).some(key => !["userId", "scope", "items"].includes(key))) return invalidItems();
    }
    const customerName =
      typeof payload.customerName === "string" && payload.customerName.trim()
        ? payload.customerName.trim()
        : null;
    const paymentMethod =
      typeof payload.paymentMethod === "string" && payload.paymentMethod.trim()
        ? payload.paymentMethod.trim()
        : null;
    const sessionActive = Boolean(payload.sessionActive);
    const normalizedItems = items
      .map((item) => {
        const productId = Number(item.productId);
        const variantId = item.variantId != null ? Number(item.variantId) : null;
        const quantity = readQuantity(item.quantity);
        const label = typeof item.label === "string" && item.label.trim() ? item.label.trim().toUpperCase() : null;
        // Simpan HARGA DASAR yang sudah disesuaikan (per satuanHarga) bila berbeda dari harga katalog.
        const hargaBase = Number(item.hargaBase);
        const hargaBaseAsli = Number(item.hargaBaseAsli);
        const satuanPesan = typeof item.satuanPesan === "string" && item.satuanPesan ? item.satuanPesan : "pcs";

        return {
          productId,
          mto: item.mto,
          variantId: variantId === 0 ? null : variantId,
          label,
          quantity,
          satuanPesan,
          priceOverride:
            scope === "pos" && Number.isFinite(hargaBase) && Number.isFinite(hargaBaseAsli) && hargaBase !== hargaBaseAsli
              ? amount(hargaBase)
              : null,
        };
      })
      .filter((item) => Number.isInteger(item.productId) && item.productId > 0 && item.quantity > 0);

    if (normalizedItems.length !== items.length) {
      return NextResponse.json({ error: "Isi keranjang tidak valid." }, { status: 400 });
    }
    const rejected = await prisma.$transaction(async (tx) => {
      const catalog = await lockProducts(tx, normalizedItems);
      if (scope === "pos") assertPosEnabled(catalog,normalizedItems);
      const days = await shopDays(tx,true);
      for (const row of normalizedItems) {
        const p = catalog.products.get(row.productId)!;
        if (guest && p.fulfillment==="LEGACY" && row.quantity>p.stok) {
          return NextResponse.json({error:"Sesuaikan produk atau jumlah pesanan."},{status:400});
        }
        if (guest && !p.isArchived && p.fulfillment==="MTO" && ![...catalog.variants.values()].some(v=>v.productId===p.id)) {
          row.mto = availability(p,undefined,days);
        }
        row.mto = checkSelection(catalog,row,days,guest);
      }
      const cartId = await getOrCreateCartId(tx, userId, scope);

      await tx.$executeRaw`DELETE FROM "UserCartItem" WHERE "cartId" = ${cartId}`;

      // Catatan: baris item lama sudah dihapus di atas (DELETE), jadi INSERT langsung.
      // Tidak pakai ON CONFLICT karena tidak ada unique constraint (cartId, productId)
      // dan satu produk bisa punya beberapa baris untuk variasi berbeda.
      for (const item of normalizedItems) {
        await tx.$executeRaw`
          INSERT INTO "UserCartItem" ("cartId", "productId", "variantId", "label", mto, "quantity", "priceOverride", "satuanPesan", "createdAt", "updatedAt")
          VALUES (${cartId}, ${item.productId}, ${item.variantId}, ${item.label}, ${item.mto ? JSON.stringify(item.mto) : null}::jsonb, ${item.quantity}, ${item.priceOverride}, ${item.satuanPesan}, NOW(), NOW())
        `;
      }

      await tx.$executeRaw`
        UPDATE "UserCart"
        SET
          "customerName" = ${customerName},
          "paymentMethod" = ${paymentMethod},
          "sessionActive" = ${sessionActive},
          "updatedAt" = NOW()
        WHERE "id" = ${cartId}
      `;
    });

    if (rejected) return rejected;
    if (guest) return await guestCart(userId);
    const savedItems = await getCartItems(userId, scope);
    const meta = await getCartMeta(userId, scope);
    return NextResponse.json({ items: savedItems, ...meta });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "Gagal menyimpan keranjang." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireUser(request);
    if (!auth.ok) return auth.response;

    const payload = await request.json().catch(() => ({}));
    const userId = auth.user.id;
    const scope = payload?.scope;
    const invalid = checkScope(scope, auth.user.role, new URL(request.url).searchParams.size > 0 ||
      (payload?.userId !== undefined && payload.userId !== userId));
    if (invalid) return invalid;

    const existing = await prisma.$queryRaw<Array<{ id: number }>>`
      SELECT "id" FROM "UserCart" WHERE "userId" = ${userId} AND "scope" = ${scope} LIMIT 1
    `;

    if (existing[0]?.id) {
      await prisma.$executeRaw`DELETE FROM "UserCartItem" WHERE "cartId" = ${existing[0].id}`;
      await prisma.$executeRaw`
        UPDATE "UserCart"
        SET
          "customerName" = NULL,
          "paymentMethod" = NULL,
          "sessionActive" = false,
          "updatedAt" = NOW()
        WHERE "id" = ${existing[0].id}
      `;
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus keranjang." }, { status: 500 });
  }
}
