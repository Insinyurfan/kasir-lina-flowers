import { histori } from "@/lib/historiPenjualan";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole, requireStaff } from "@/lib/apiAuth";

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

const statusMessages: Record<string, string> = {
  Diproses: "Orderan baru perlu segera dikerjakan.",
  "Siap Kirim": "Orderan sudah siap dikirimkan.",
  Dikirim: "Orderan sudah masuk tahap pengiriman.",
  Selesai: "Orderan sudah selesai.",
};

const getTargetRoles = async () => {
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

export const dynamic = "force-dynamic";

const denied = () => NextResponse.json({ error: "Akses notifikasi ditolak." }, { status: 403 });

export async function GET(request: Request) {
  try {
    const auth = await requireStaff(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const role = auth.user.role;
    if (searchParams.getAll("role").some(value => value !== role)) return denied();

    const notifications = await prisma.$queryRaw<NotificationRow[]>`
      SELECT id, "transactionId", "targetRole", "senderRole", "senderName", "statusPengiriman", message, "isRead", "createdAt"
      FROM "Notification"
      WHERE "targetRole" = ${role}
        AND "hidden" = false
      ORDER BY "createdAt" DESC
      LIMIT 30
    `;

    const transactionIds = notifications
      .map((notification) => notification.transactionId)
      .filter((id): id is number => typeof id === "number");
    const transactions = transactionIds.length
      ? await prisma.transaction.findMany({
          where: { id: { in: transactionIds } },
          include: { items: { include: { product: true } } },
        })
      : [];
    const transactionsById = transactions.reduce<Record<number, (typeof transactions)[number]>>((result, transaction) => {
      result[transaction.id] = histori(transaction);
      return result;
    }, {});

    return NextResponse.json(
      notifications.map((notification) => ({
        ...notification,
        transaction: notification.transactionId ? transactionsById[notification.transactionId] || null : null,
      }))
    );
  } catch {
    return NextResponse.json({ error: "Gagal memuat notifikasi" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["Owner", "Admin"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    const { transactionId, statusPengiriman } = await request.json();
    const senderName = actor.name;
    const senderRole = actor.role;
    if (!transactionId || !Object.hasOwn(statusMessages, statusPengiriman)) {
      return NextResponse.json({ error: "Data notifikasi belum lengkap" }, { status: 400 });
    }

    if (senderRole === "Admin" && statusPengiriman === "Diproses") {
      return NextResponse.json({ error: "Admin tidak bisa mengirim notifikasi pada status Diproses." }, { status: 403 });
    }

    const transaction = await prisma.transaction.findUnique({
      where: { id: Number(transactionId) },
      include: { items: { include: { product: true } } },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
    }

    const targetRoles = await getTargetRoles();
    const existing = await prisma.$queryRaw<Array<{ id: number; targetRole: string }>>`
      SELECT id, "targetRole"
      FROM "Notification"
      WHERE "transactionId" = ${Number(transactionId)}
        AND "senderRole" = ${senderRole}
        AND "statusPengiriman" = ${statusPengiriman}
    `;
    const existingTargetRoles = new Set(existing.map((notification) => notification.targetRole));

    if (senderRole === "Admin" && targetRoles.every((targetRole) => existingTargetRoles.has(targetRole))) {
      return NextResponse.json({ error: "Notifikasi untuk status ini sudah pernah dikirim." }, { status: 409 });
    }

    const trxNumber = `TRX-${String(transaction.trxNumber ?? transaction.id).padStart(4, "0")}`;
    const baseMessage = statusMessages[statusPengiriman] || "Ada update orderan.";
    const message = `${baseMessage} ${trxNumber} - ${transaction.nama_pembeli || "Tanpa nama"}`;

    for (const targetRole of targetRoles) {
      await prisma.$executeRaw`
        INSERT INTO "Notification" ("transactionId", "targetRole", "senderRole", "senderName", "statusPengiriman", message, "isRead", "hidden", "createdAt")
        VALUES (${Number(transactionId)}, ${targetRole}, ${senderRole}, ${senderName || null}, ${statusPengiriman}, ${message}, false, false, NOW())
        ON CONFLICT ("transactionId", "targetRole", "senderRole", "statusPengiriman")
        DO UPDATE SET
          "senderName" = EXCLUDED."senderName",
          message = EXCLUDED.message,
          "isRead" = false,
          "hidden" = false,
          "createdAt" = NOW()
      `;
    }
    await recordActivityLog({
      action: "KIRIM",
      entity: "Notifikasi",
      entityId: transactionId,
      title: `Notifikasi dikirim: ${statusPengiriman}`,
      description: `${actor.name} mengirim notifikasi ${statusPengiriman} untuk ${trxNumber}.`,
      actor,
      metadata: {
        transactionId,
        statusPengiriman,
        targetRoles,
        recalled: existing.length > 0,
      },
    });

    return NextResponse.json({ success: true, recalled: existing.length > 0 });
  } catch {
    return NextResponse.json({ error: "Gagal mengirim notifikasi" }, { status: 500 });
  }
}

class OutsideInbox extends Error {}

async function changeInbox(request: Request, hide: boolean) {
  const auth = await requireStaff(request);
  if (!auth.ok) return auth.response;
  const actor = actorFromUser(auth.user);
  const role = actor.role;
  const payload = await request.json().catch(() => null);
  const invalid = () => NextResponse.json({ error: "Pilihan notifikasi tidak valid." }, { status: 400 });
  if (!payload || typeof payload !== "object") return invalid();
  if (payload.role !== undefined && payload.role !== role) return denied();
  if (payload.targetRole !== undefined && payload.targetRole !== role) return denied();
  if (new URL(request.url).search) return invalid();

  const all = (hide ? payload.deleteAll : payload.readAll) === true;
  if ((hide ? payload.readAll : payload.deleteAll) !== undefined ||
    Number(all) + Number("id" in payload) + Number("ids" in payload) !== 1) return invalid();
  const ids: number[] = "id" in payload ? [payload.id] : payload.ids;
  if (!all && (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
    ids.some(id => !Number.isSafeInteger(id) || id < 1))) return invalid();

  try {
    const data = hide ? { hidden: true } : { isRead: payload.isRead !== false };
    await prisma.$transaction(async tx => {
      const where = { targetRole: role, hidden: false, ...(!all && { id: { in: ids } }) };
      if (!all && await tx.notification.count({ where }) !== ids.length) throw new OutsideInbox();
      const result = await tx.notification.updateMany({ where, data });
      if (!all && result.count !== ids.length) throw new OutsideInbox();
    });
    await recordActivityLog({
      action: hide ? "HAPUS" : "BACA", entity: "Notifikasi",
      title: hide ? "Notifikasi disembunyikan" : "Status baca diperbarui",
      description: `${actor.name} memperbarui kotak masuk ${role}.`,
      actor, metadata: { role, all, ids, ...data },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof OutsideInbox) return denied();
    return NextResponse.json({ error: "Gagal memperbarui notifikasi." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  return changeInbox(request, false);
}

export async function DELETE(request: Request) {
  return changeInbox(request, true);
}
