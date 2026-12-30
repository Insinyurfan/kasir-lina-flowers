import { faktorPcs } from "@/lib/satuan";
import { amount, checkSelection, quantity, shopDays } from "@/lib/mtoServer";
import type { Mto } from "@/lib/mto";
import { histori } from "@/lib/historiPenjualan";
import { assertPosEnabled, lockProducts, productError, ProductConflict } from "@/lib/integritasProduk";
import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole, requireStaff } from "@/lib/apiAuth";
import { diffTransactionItems } from "@/lib/transactionItems";
import {
  jumlahkanPembayaran,
  STATUS_BELUM_LUNAS,
  STATUS_LUNAS,
  turunkanStatus,
} from "@/lib/piutang";
import { rentangDariQuery } from "@/lib/waktu";

// Paksa Next.js agar TIDAK menyimpan cache untuk API ini
export const dynamic = 'force-dynamic';

const maskPhone = (value: string) => {
  if (value.length <= 6) return `${value.slice(0, 2)}****`;
  return `${value.slice(0, 4)}${"*".repeat(Math.max(4, value.length - 7))}${value.slice(-3)}`;
};
const pengirimanOrder = ["Diproses", "Siap Kirim", "Dikirim", "Selesai"];

const validShipping = (value: unknown) =>
  typeof value === "string" && [...pengirimanOrder, "Sedang Disiapkan", "Siap Dikirim"].includes(value);

const getPengirimanLevel = (status?: string) => {
  if (status === "Siap Dikirim") return 1;
  const index = pengirimanOrder.indexOf(status || "");
  return index === -1 ? 0 : index;
};

type CartItem = {
  mto?: Mto;
  id: number | string;
  productId?: number | string;
  variantId?: number | string | null;
  variantName?: string | null;
  label?: string | null; // kode pelanggan per baris (Aneka), terpisah dari variasi
  harga: number | string;
  hargaBase?: number | string; // harga dasar per satuanHarga (untuk patokan harga per pelanggan)
  quantity: number | string;
  satuanPesan?: string;
};

type TransactionPayload = {
  id?: number | string;
  cart?: CartItem[];
  metode_pembayaran?: string;
  nama_pembeli?: string;
  nama_kasir?: string;
  status?: string;
  status_pengiriman?: string;
  tanggal?: string;
  adjustStock?: boolean;
  actorId?: number | string;
  actorName?: string;
  actorRole?: string;
};

type NotificationRow = {
  id: number;
  transactionId: number | null;
  targetRole: string;
  senderRole: string;
  senderName: string | null;
  statusPengiriman: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
};

const calculateTotal = (cart: CartItem[]) =>
  amount(cart.reduce((total, item) => total + amount(Number(item.harga)) * quantity(item.quantity), 0));

const getNextTrxNumber = async (tx: Prisma.TransactionClient): Promise<number> => {
  const transactions = await tx.transaction.findMany({
    select: { id: true, trxNumber: true },
  });
  const usedNumbers = new Set(
    transactions.map((t) => (t.trxNumber !== null ? t.trxNumber : t.id))
  );
  let next = 1;
  while (usedNumbers.has(next)) next++;
  return next;
};

const resolveProductId = (item: CartItem) => Number(item.productId ?? item.id);

const mapCartToItems = (cart: CartItem[]) =>
  cart.map((item: CartItem) => ({
    productId: resolveProductId(item),
    variantId: item.variantId == null || Number(item.variantId) === 0 ? null : Number(item.variantId),
    variantName: item.variantName ?? null,
    label: item.label ?? null,
    basePrice: Number(item.harga),
    mto: item.mto,
    jumlah: Number(item.quantity),
    subtotal: Number(item.harga) * Number(item.quantity),
    satuanHarga: item.satuanPesan || "pcs",
    unitSource: item.satuanPesan ? "sale" : "default",
  }));

type Row = ReturnType<typeof mapCartToItems>[number];

function snapshotRow(row: Row, catalog: Awaited<ReturnType<typeof lockProducts>>) {
  if (!Number.isInteger(row.jumlah) || row.jumlah <= 0 || !Number.isInteger(row.basePrice)) {
    throw new ProductConflict(400, "Jumlah atau harga produk tidak valid.");
  }
  return {
    ...row,
    productName: catalog.products.get(row.productId)!.nama_produk,
    nameSource: "sale",
    pcsFactor: row.unitSource === "sale" ? faktorPcs(row.satuanHarga) : null,
    variantName: row.variantId ? catalog.variants.get(row.variantId)!.name : null,
  };
}

const resolveCustomerId = async (tx: Prisma.TransactionClient, namaPembeli?: string | null) => {
  const name = String(namaPembeli || "").trim().toUpperCase();
  if (name.length < 2 || name === "-") return null;
  const customer = await tx.customer.upsert({
    where: { name },
    update: {},
    create: { name },
    select: { id: true },
  });
  return customer.id;
};

const rememberCustomerPrices = async (
  namaPembeli: string | undefined | null,
  cart: CartItem[],
  customerId: number | null
) => {
  const customerName = String(namaPembeli || "").trim().toUpperCase();
  if (!customerName) return;
  for (const item of cart) {
    const base = Number(item.hargaBase);
    if (!Number.isFinite(base)) continue; // transaksi manual belum kirim hargaBase → dilewati
    const productId = resolveProductId(item);
    if (!Number.isInteger(productId) || productId <= 0) continue;
    const price = Math.max(0, Math.round(base));
    try {
      await prisma.$transaction(async tx => {
        await lockProducts(tx, [{ productId }]);
        await tx.customerPrice.upsert({
          where: { customerName_productId_variantId: { customerName, productId, variantId: 0 } },
          update: { price, ...(customerId ? { customerId } : {}) },
          create: { customerName, productId, variantId: 0, price, ...(customerId ? { customerId } : {}) },
        });
      });
    } catch {
      /* patokan harga best-effort; jangan gagalkan transaksi */
    }
  }
};

// Tambahkan kode pelanggan baru (label) ke master CustomerCode agar muncul di autocomplete.
const rememberCustomerCodes = async (cart: CartItem[]) => {
  const codes = new Set<string>();
  for (const item of cart) {
    const code = typeof item.label === "string" ? item.label.trim().toUpperCase() : "";
    if (code) codes.add(code);
  }
  for (const code of codes) {
    try {
      await prisma.customerCode.upsert({ where: { code }, update: {}, create: { code } });
    } catch {
      /* best-effort */
    }
  }
};

const getNotificationTargetRoles = async () => {
  try {
    const rows = await prisma.$queryRaw<Array<{ role: string }>>`
      SELECT DISTINCT role
      FROM "User"
      WHERE role IN ('Admin', 'Owner')
    `;
    const roles = rows.map((row) => row.role).filter(Boolean);
    return roles.length > 0 ? roles : ["Admin", "Owner"];
  } catch {
    return ["Admin", "Owner"];
  }
};

const transactionInclude = (includeProductImage = false) => ({
  items: {
    orderBy: { id: "asc" as const },
    include: {
      product: {
        select: {
          id: true,
          nama_produk: true,
          harga: true,
          satuanHarga: true,
          ...(includeProductImage ? { gambar: true } : {}),
        },
      },
    },
  },
  orderRequest: {
    select: {
      code: true,
      phone: true,
    },
  },
  // Dipakai frontend untuk menghitung sisa tagihan yang benar pada transaksi
  // yang dibayar sebagian — `total_harga` saja tidak cukup.
  payments: {
    select: { id: true, tanggal: true, nominal: true, metode: true },
    orderBy: { tanggal: "asc" as const },
  },
});

const attachNotifications = async <T extends { id: number }>(transactions: T[], targetRole: string) => {
  if (transactions.length === 0) return transactions.map((transaction) => ({ ...transaction, notifications: [] }));

  const rows = await prisma.notification.findMany({
    where: {
      targetRole, hidden: false,
      transactionId: {
        in: transactions.map((transaction) => transaction.id),
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const notificationsByTransaction = rows.reduce<Record<number, NotificationRow[]>>((result, notification) => {
    if (!notification.transactionId) return result;
    if (!result[notification.transactionId]) result[notification.transactionId] = [];
    result[notification.transactionId].push(notification);
    return result;
  }, {});

  return transactions.map((transaction) => ({
    ...transaction,
    notifications: notificationsByTransaction[transaction.id] || [],
  }));
};

const createNewOrderNotifications = async (transaction: {
  id: number;
  trxNumber?: number | null;
  nama_pembeli?: string | null;
  nama_kasir?: string | null;
  senderRole?: string | null;
  senderName?: string | null;
}) => {
  const trxNumber = `TRX-${String(transaction.trxNumber ?? transaction.id).padStart(4, "0")}`;
  const message = `Orderan baru ${trxNumber} - ${transaction.nama_pembeli || "Tanpa nama"}`;
  const senderRole = transaction.senderRole || "Kasir";
  const senderName = transaction.senderName || transaction.nama_kasir || null;
  const targetRoles = (await getNotificationTargetRoles()).filter((targetRole) => targetRole !== senderRole);

  for (const targetRole of targetRoles) {
    await prisma.$executeRaw`
      INSERT INTO "Notification" ("transactionId", "targetRole", "senderRole", "senderName", "statusPengiriman", message, "isRead", "hidden", "createdAt")
      VALUES (${transaction.id}, ${targetRole}, ${senderRole}, ${senderName}, 'Order Baru', ${message}, false, false, NOW())
      ON CONFLICT ("transactionId", "targetRole", "senderRole", "statusPengiriman")
      DO UPDATE SET
        "senderName" = EXCLUDED."senderName",
        message = EXCLUDED.message,
        "isRead" = false,
        "hidden" = false,
        "createdAt" = NOW()
    `;
  }
};

export async function GET(request: Request) {
  const auth = await requireStaff(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const metode = searchParams.get("metode");
  const pengiriman = searchParams.get("pengiriman");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const id = searchParams.get("id");
  
  // FITUR BARU: Filter Pelanggan & Urutan (Sort)
  const pelanggan = searchParams.get("pelanggan"); 
  const sort = searchParams.get("sort") || "desc"; 
  const includeProductImage = searchParams.get("includeProductImage") === "true";

  const whereClause: Prisma.TransactionWhereInput = {};

  if (id) whereClause.id = Number(id);
  
  if (status && status !== "Semua") whereClause.status = status;
  if (metode && metode !== "Semua") whereClause.metode_pembayaran = metode;
  if (pengiriman && pengiriman !== "Semua") whereClause.status_pengiriman = pengiriman;
  
  if (startDate && endDate) {
    const rentang = rentangDariQuery(startDate, endDate);
    if (!rentang) return NextResponse.json({ error: "Rentang tanggal tidak sah." }, { status: 400 });
    whereClause.tanggal = {
      gte: rentang.mulai,
      lte: rentang.selesai
    };
  }

  // Logika Filter Nama Pelanggan Spesifik
  if (pelanggan) {
    whereClause.nama_pembeli = {
      contains: pelanggan
    };
  }

  try {
    const transaksi = await prisma.transaction.findMany({
      where: whereClause,
      include: transactionInclude(includeProductImage),
      // FITUR BARU: Mengurutkan berdasarkan tanggal
      orderBy: { tanggal: sort === "asc" ? "asc" : "desc" },
    });
    const canSeePhone = auth.user.role === "Owner";
    const withNotifications = await attachNotifications(transaksi, auth.user.role);
    return NextResponse.json(
      withNotifications.map((transaction) => ({
        ...histori(transaction),
        orderRequest: transaction.orderRequest
          ? {
              ...transaction.orderRequest,
              phone: canSeePhone ? transaction.orderRequest.phone : maskPhone(transaction.orderRequest.phone),
            }
          : null,
      }))
    );
  } catch {
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const body = (await request.json()) as TransactionPayload;
    const { cart, metode_pembayaran, nama_pembeli, nama_kasir, status_pengiriman, tanggal, adjustStock } = body;

    if (status_pengiriman !== undefined && !validShipping(status_pengiriman)) {
      return NextResponse.json({ error: "Status pengiriman tidak valid." }, { status: 400 });
    }
    const total_harga = calculateTotal(cart || []);

    // `status` dari body SENGAJA DIABAIKAN. Pelunasan sekarang diturunkan dari
    // tabel Payment, bukan dipilih klien. Metode "Belum Bayar" berarti piutang:
    // transaksi dibuat tanpa pembayaran sama sekali.
    const metode = metode_pembayaran || "Tunai";
    const dibayarLunas = metode !== "Belum Bayar";

    if (!cart?.length) throw new ProductConflict(400, "Keranjang kosong.");
    const { newTransaction, customerId } = await prisma.$transaction(async tx => {
      const rows = mapCartToItems(cart);
      const catalog = await lockProducts(tx, rows);
      assertPosEnabled(catalog,rows);
      const days = await shopDays(tx,true);
      for (const row of rows) row.mto = checkSelection(catalog,row,days);
      const customerId = await resolveCustomerId(tx, nama_pembeli);

      const nextTrxNumber = await getNextTrxNumber(tx);
      const newTransaction = await tx.transaction.create({
        data: {
          ...(tanggal ? { tanggal: new Date(tanggal) } : {}),
          trxNumber: nextTrxNumber,
          channel: "POS",
          total_harga,
          metode_pembayaran: metode,
          nama_pembeli,
          ...(customerId ? { customerId } : {}),
          nama_kasir,
          status: dibayarLunas ? STATUS_LUNAS : STATUS_BELUM_LUNAS,
          status_pengiriman: status_pengiriman || "Sedang Disiapkan",
          items: {
            create: rows.map(row => snapshotRow(row, catalog)),
          },
        },
        include: transactionInclude(),
      });

      // Transaksi yang dibayar di tempat langsung punya bukti pembayarannya, supaya
      // laporan posisi kas memakai sumber yang sama dengan pelunasan piutang.
      if (dibayarLunas && total_harga > 0) {
        await tx.payment.create({
          data: {
            transactionId: newTransaction.id,
            tanggal: newTransaction.tanggal,
            nominal: total_harga,
            metode,
            pencatatId: auth.user.id,
            pencatatNama: actor.name,
          },
        });
      }

      if (adjustStock !== false) for (const item of cart) {
        if (catalog.products.get(resolveProductId(item))!.fulfillment === "MTO") continue;
        await tx.product.update({
          where: { id: resolveProductId(item) },
          data: { stok: { decrement: Number(item.quantity) } },
        });
      }
      return { newTransaction, customerId };
    });

    // Jadikan harga transaksi ini sebagai patokan harga pelanggan berikutnya.
    await rememberCustomerPrices(nama_pembeli, cart || [], customerId);
    // Kode pelanggan baru dari transaksi ini → tambahkan ke master (untuk autocomplete).
    await rememberCustomerCodes(cart || []);

    await createNewOrderNotifications({
      ...newTransaction,
      senderRole: actor.role,
      senderName: actor.name,
    });
    await recordActivityLog({
      action: "TAMBAH",
      entity: "Transaksi",
      entityId: newTransaction.id,
      title: `Transaksi ditambahkan: TRX-${String(newTransaction.trxNumber ?? newTransaction.id).padStart(4, "0")}`,
      description: `${actor.name} menambahkan transaksi untuk ${newTransaction.nama_pembeli || "Tanpa nama"} sebesar Rp ${newTransaction.total_harga.toLocaleString("id-ID")}.`,
      actor,
      metadata: {
        total_harga: newTransaction.total_harga,
        metode_pembayaran: newTransaction.metode_pembayaran,
        status: newTransaction.status,
        status_pengiriman: newTransaction.status_pengiriman,
        nama_pembeli: newTransaction.nama_pembeli,
        nama_kasir: newTransaction.nama_kasir,
        jumlahItem: cart?.length || 0,
        adjustStock: adjustStock !== false,
      },
    });

    const [transactionWithNotifications] = await attachNotifications([newTransaction], auth.user.role);
    return NextResponse.json(histori(transactionWithNotifications), { status: 201 });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "Gagal membuat transaksi" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    // Pembatasan peran (server-side): mengubah ISI riwayat transaksi (item, harga,
    // tanggal, pembeli, metode, status bayar) hanya Owner — vektor kecurangan klasik.
    // Non-Owner (Admin) hanya boleh memperbarui status pengiriman.
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const viewer = auth.user;
    const actor = actorFromUser(viewer);

    const payload = (await request.json()) as TransactionPayload;
    const { id, status_pengiriman, metode_pembayaran, tanggal, nama_pembeli, nama_kasir, cart } = payload;

    if (viewer.role !== "Owner") {
      const allowed = ["id", "status_pengiriman", "actorId", "actorName", "actorRole"];
      if (Object.keys(payload).some(key => !allowed.includes(key))) {
        return NextResponse.json(
          { error: "Hanya Owner yang dapat mengubah isi riwayat transaksi." },
          { status: 403 }
        );
      }
    }
    if ((viewer.role === "Admin" || status_pengiriman !== undefined) && !validShipping(status_pengiriman)) {
      return NextResponse.json({ error: "Status pengiriman tidak valid." }, { status: 400 });
    }
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Transaction" WHERE id = ${Number(id)} FOR UPDATE`;
      const before = await tx.transaction.findUnique({
        where: { id: Number(id) },
        include: transactionInclude(),
      });
      if (before?.channel === "RETAIL") return NextResponse.json({ error:
        "Penjualan retail hanya dapat dikoreksi melalui alur refund atau anomali retail." }, { status: 409 });

      const dataToUpdate: Prisma.TransactionUpdateInput = {};
      // `status` dari body TIDAK dipakai — ia diturunkan dari pembayaran di bawah,
      // setelah kemungkinan perubahan total_harga akibat penyuntingan item.
      if (status_pengiriman) {
        if (viewer.role === "Admin") {
          const sentNotifications = await tx.$queryRaw<Array<{ statusPengiriman: string }>>`
            SELECT "statusPengiriman"
            FROM "Notification"
            WHERE "transactionId" = ${Number(id)} AND "senderRole" = 'Admin'
          `;
          const lockedLevel = sentNotifications.reduce(
            (highest, notification) => Math.max(highest, getPengirimanLevel(notification.statusPengiriman)),
            0
          );

          if (getPengirimanLevel(status_pengiriman) < lockedLevel) {
            return NextResponse.json(
              { error: "Status sudah dikunci karena notifikasi untuk tahap lebih lanjut sudah dikirim." },
              { status: 403 }
            );
          }
        }

        dataToUpdate.status_pengiriman = status_pengiriman;
      }
      if (metode_pembayaran) dataToUpdate.metode_pembayaran = metode_pembayaran;
      if (tanggal) dataToUpdate.tanggal = new Date(tanggal);
      if (nama_pembeli !== undefined) dataToUpdate.nama_pembeli = nama_pembeli;
      if (nama_kasir !== undefined) dataToUpdate.nama_kasir = nama_kasir;
      if (Array.isArray(cart)) {
        dataToUpdate.total_harga = calculateTotal(cart);
        // Sinkronkan item TANPA membuang centang packing. Dulu semua item dihapus lalu
        // dibuat ulang, jadi setiap edit orderan (tambah/kurang produk) mereset checklist.
        // Sekarang baris lama yang masih ada dipakai ulang: id, packed, dan packedAt lestari.
        const { update, create, removedIds } = diffTransactionItems(
          before?.items ?? [],
          mapCartToItems(cart)
        );
        const catalog = await lockProducts(tx, [...create, ...update.map(u => u.data)]);
        assertPosEnabled(catalog,create);
        const days = await shopDays(tx,true);
        for (const row of create) row.mto = checkSelection(catalog,row,days);
        const originals = new Map(before?.items.map(i => [i.id, i]));
        const corrections = update.flatMap(({ where, data }) => {
          const old = originals.get(where.id)!;
          // Harga cetak mengikuti subtotal. Jangan tulis ulang angka lama karena pembulatan.
          const samePrice = old.jumlah > 0 && Math.round(old.subtotal / old.jumlah) === data.basePrice;
          if (samePrice && data.jumlah === old.jumlah) return [];
          const { jumlah, subtotal, basePrice } = snapshotRow(data, catalog);
          return [{ where, data: { jumlah, subtotal, basePrice, priceModifier: null } }];
        });
        dataToUpdate.items = {
          ...(removedIds.length ? { deleteMany: { id: { in: removedIds } } } : {}),
          ...(corrections.length ? { update: corrections } : {}),
          ...(create.length ? { create: create.map(row => snapshotRow(row, catalog)) } : {}),
        };
      }

      let updated = await tx.transaction.update({
        where: { id: Number(id) },
        data: dataToUpdate,
        include: transactionInclude(),
      });

      // Menyunting item bisa mengubah total_harga, sehingga transaksi yang tadinya
      // lunas jadi kurang bayar (atau sebaliknya). Status selalu diselaraskan ulang
      // dengan pembayaran yang benar-benar tercatat.
      //
      // Catatan: mengubah metode_pembayaran saja TIDAK membuat/menghapus pembayaran.
      // Untuk membatalkan pelunasan, hapus pembayarannya lewat /api/pembayaran/[id].
      const pembayaran = await tx.payment.findMany({
        where: { transactionId: updated.id },
        select: { nominal: true },
      });
      const statusSeharusnya = turunkanStatus(updated.total_harga, jumlahkanPembayaran(pembayaran));
      if (statusSeharusnya !== updated.status) {
        updated = await tx.transaction.update({
          where: { id: updated.id },
          data: { status: statusSeharusnya },
          include: transactionInclude(),
        });
      }
      return { before, updated };
    });
    if (result instanceof NextResponse) return result;
    const { before, updated } = result;

    await recordActivityLog({
      action: "UPDATE",
      entity: "Transaksi",
      entityId: updated.id,
      title: `Transaksi diperbarui: TRX-${String(updated.trxNumber ?? updated.id).padStart(4, "0")}`,
      description: `${actor.name} memperbarui transaksi TRX-${String(updated.trxNumber ?? updated.id).padStart(4, "0")}.`,
      actor,
      metadata: {
        sebelum: before
          ? {
              total_harga: before.total_harga,
              metode_pembayaran: before.metode_pembayaran,
              status: before.status,
              status_pengiriman: before.status_pengiriman,
              nama_pembeli: before.nama_pembeli,
              nama_kasir: before.nama_kasir,
              jumlahItem: before.items.length,
            }
          : null,
        sesudah: {
          total_harga: updated.total_harga,
          metode_pembayaran: updated.metode_pembayaran,
          status: updated.status,
          status_pengiriman: updated.status_pengiriman,
          nama_pembeli: updated.nama_pembeli,
          nama_kasir: updated.nama_kasir,
          jumlahItem: updated.items.length,
        },
      },
    });
    const [transactionWithNotifications] = await attachNotifications([updated], auth.user.role);
    if (viewer.role !== "Owner" && transactionWithNotifications.orderRequest) {
      transactionWithNotifications.orderRequest.phone = maskPhone(transactionWithNotifications.orderRequest.phone);
    }
    return NextResponse.json(histori(transactionWithNotifications));
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "Gagal update status" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    // Menghapus riwayat transaksi hanya Owner (dicek di server, bukan cuma UI).
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const payload = (await request.json()) as TransactionPayload;
    const { id } = payload;
    const transaction = await prisma.transaction.findUnique({
      where: { id: Number(id) },
      include: transactionInclude(),
    });
    if (transaction?.channel === "RETAIL") return NextResponse.json({ error:
      "Penjualan retail tidak dapat dihapus melalui kasir." }, { status: 409 });
    await prisma.transaction.delete({ where: { id: Number(id) } });
    await recordActivityLog({
      action: "HAPUS",
      entity: "Transaksi",
      entityId: id,
      title: `Transaksi dihapus: TRX-${String(transaction?.trxNumber ?? id).padStart(4, "0")}`,
      description: `${actor.name} menghapus transaksi TRX-${String(transaction?.trxNumber ?? id).padStart(4, "0")}.`,
      actor,
      metadata: transaction
        ? {
            total_harga: transaction.total_harga,
            metode_pembayaran: transaction.metode_pembayaran,
            status: transaction.status,
            status_pengiriman: transaction.status_pengiriman,
            nama_pembeli: transaction.nama_pembeli,
            nama_kasir: transaction.nama_kasir,
            jumlahItem: transaction.items.length,
          }
        : null,
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus transaksi" }, { status: 500 });
  }
}
