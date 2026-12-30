import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { readRetailParcels, summarizeRetailFulfillment } from "@/lib/retailFulfillment";

const headers = { "Cache-Control": "private, no-store" };
const codePattern = /^LF-[0-9A-F]{12}$/;
class WorkError extends Error { constructor(public status: number, message: string) { super(message); } }
const errorResponse = (error: unknown) => {
  if (error instanceof WorkError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2010", "P2034"].includes(error.code))
    return NextResponse.json({ error: "Data berubah. Muat ulang." }, { status: 409, headers });
  return NextResponse.json({ error: "Pekerjaan retail belum dapat disimpan." }, { status: 500, headers });
};
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", "private, no-store");
  return auth;
}
function readInput(raw: string) {
  if (raw.length > 2500) throw new WorkError(400, "Permintaan terlalu besar.");
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw new WorkError(400, "JSON tidak sah."); }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new WorkError(400, "Isian tidak sah.");
  const data = input as Record<string, unknown>;
  if (typeof data.code !== "string" || !codePattern.test(data.code)) throw new WorkError(400, "Kode pesanan tidak sah.");
  return data;
}
const orderSelect = { id: true, code: true, status: true, paymentHold: true, createdAt: true,
  destination: true, parcels: true, items: { orderBy: { id: "asc" as const }, select: {
    id: true, productId: true, variantId: true, productName: true, variantName: true,
    quantity: true, fulfillment: true, mtoMin: true, mtoMax: true,
    work: { include: { events: { orderBy: { createdAt: "desc" as const }, take: 10 } } },
  } }, parcelWorks: { orderBy: { parcelIndex: "asc" as const }, include: {
    events: { orderBy: { createdAt: "desc" as const }, take: 10 },
  } }, shipments: { select: { parcelIndex: true, courierName: true, trackingNumber: true } },
  paymentAttempt: { select: { refunds: { select: { status: true, fulfillmentReleasedAt: true } } } },
} as const;
type Order = Prisma.OnlineOrderGetPayload<{ select: typeof orderSelect }>;
function present(order: Order) {
  const parcels = readRetailParcels(order.parcels, order.items);
  const summary = summarizeRetailFulfillment({ status: order.status, paymentHold: order.paymentHold,
    items: order.items, parcelCount: parcels?.length ?? 0, parcelWorks: order.parcelWorks });
  return { code: order.code, status: order.status, paymentHold: order.paymentHold,
    createdAt: order.createdAt, destination: order.destination, parcels,
    items: order.items, parcelWorks: order.parcelWorks, shipments: order.shipments,
    refundBlocked: !!order.paymentAttempt?.refunds.some(refund =>
      refund.status !== "REJECTED" && refund.fulfillmentReleasedAt === null), summary };
}
async function lockedOrder(tx: Prisma.TransactionClient, code: string) {
  const ref = await tx.onlineOrder.findUnique({ where: { code }, select: { id: true } });
  if (!ref) throw new WorkError(404, "Pesanan tidak ditemukan.");
  await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${ref.id}::uuid FOR UPDATE`;
  const order = await tx.onlineOrder.findUniqueOrThrow({ where: { id: ref.id }, select: orderSelect });
  const view = present(order);
  if (order.status !== "PAID" || order.paymentHold || view.refundBlocked)
    throw new WorkError(409, "Pembayaran atau keputusan refund belum siap untuk pemenuhan.");
  if (!view.parcels) throw new WorkError(409, "Snapshot paket tidak sah.");
  return { order, view };
}
const positive = (value: unknown, max: number) => Number.isSafeInteger(value) && Number(value) >= 1 && Number(value) <= max;

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    const params = new URL(request.url).searchParams;
    if (params.size === 0) {
      const orders = await prisma.onlineOrder.findMany({ where: { status: "PAID" }, select: orderSelect,
        orderBy: { createdAt: "desc" }, take: 50 });
      return NextResponse.json(orders.map(present), { headers });
    }
    const code = params.get("code");
    if (params.size !== 1 || !code || !codePattern.test(code)) throw new WorkError(400, "Kode pesanan tidak sah.");
    const order = await prisma.onlineOrder.findUnique({ where: { code }, select: orderSelect });
    if (!order) throw new WorkError(404, "Pesanan tidak ditemukan.");
    return NextResponse.json(present(order), { headers });
  } catch (error) { return errorResponse(error); }
}

export async function PUT(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new WorkError(400, "Parameter tidak didukung.");
    const data = readInput(await request.text());
    if (Object.keys(data).some(key => !["code", "itemId", "preparedQty", "qcQty", "note", "expectedVersion"].includes(key)) ||
      !positive(data.itemId, 2147483647) || !Number.isSafeInteger(data.preparedQty) ||
      !Number.isSafeInteger(data.qcQty) || Number(data.qcQty) < 0 || Number(data.preparedQty) < Number(data.qcQty) ||
      typeof data.note !== "string" || data.note.length > 500 ||
      !(data.expectedVersion === null || (Number.isSafeInteger(data.expectedVersion) && Number(data.expectedVersion) >= 0)))
      throw new WorkError(400, "Jumlah atau versi pekerjaan tidak sah.");
    const actorName = auth.user.fullName || auth.user.username;
    const result = await prisma.$transaction(async tx => {
      const { order, view } = await lockedOrder(tx, data.code as string);
      const item = order.items.find(row => row.id === data.itemId);
      if (!item) throw new WorkError(404, "Baris pesanan tidak ditemukan.");
      if (Number(data.preparedQty) > item.quantity) throw new WorkError(400, "Jumlah melebihi order.");
      if (order.shipments.length || order.parcelWorks.some(row => row.status !== "UNPACKED"))
        throw new WorkError(409, "Buka seluruh kemasan sebelum koreksi QC.");
      const before = item.work;
      if ((before?.version ?? null) !== data.expectedVersion) throw new WorkError(409, "Progres berubah. Muat ulang.");
      const preparedQty = data.preparedQty as number;
      const qcQty = data.qcQty as number;
      const note = (data.note as string).trim();
      if (before && (preparedQty < before.preparedQty || qcQty < before.qcQty) && !note)
        throw new WorkError(400, "Koreksi mundur memerlukan alasan.");
      if (before && before.preparedQty === preparedQty && before.qcQty === qcQty && before.note === note) return before;
      const work = before ? await tx.retailItemWork.update({ where: { onlineOrderItemId: item.id }, data: {
        preparedQty, qcQty, note, updatedById: auth.user.id, updatedByName: actorName,
        version: { increment: 1 },
      } }) : await tx.retailItemWork.create({ data: { onlineOrderItemId: item.id,
        preparedQty, qcQty, note, updatedById: auth.user.id, updatedByName: actorName } });
      await tx.activityLog.create({ data: { entity: "Produksi Retail", entityId: order.id,
        action: before ? "UPDATE" : "TAMBAH", title: "Jumlah fisik dan QC dicatat",
        description: `${order.code}, item ${item.id}`, actorId: auth.user.id,
        actorName, actorRole: auth.user.role,
        metadata: { itemId: item.id, preparedQty, qcQty, version: work.version,
          ready: view.summary.qcReady },
      } });
      return work;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result, { headers });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new WorkError(400, "Parameter tidak didukung.");
    const data = readInput(await request.text());
    const action = data.action;
    if (!["PACK", "UNPACK", "BOOK", "PICKED_UP", "PICKUP_FAILED", "DELIVERED", "RETURNED"].includes(String(action)) ||
      Object.keys(data).some(key => !["code", "parcelIndex", "action", "expectedVersion", "actualWeightGrams",
        "lengthMm", "widthMm", "heightMm", "pickupPlannedAt", "pickupReference", "note"].includes(key)) ||
      !Number.isSafeInteger(data.parcelIndex) || Number(data.parcelIndex) < 0 ||
      !(data.expectedVersion === null || (Number.isSafeInteger(data.expectedVersion) && Number(data.expectedVersion) >= 0)) ||
      typeof data.note !== "string" || data.note.length > 500)
      throw new WorkError(400, "Aksi paket tidak sah.");
    if (!["PACK", "UNPACK"].includes(String(action)) && auth.user.role !== "Owner")
      throw new WorkError(403, "Status pickup hanya dapat dicatat Owner.");
    const measurement = [data.actualWeightGrams, data.lengthMm, data.widthMm, data.heightMm];
    if (action === "PACK" && (!positive(measurement[0], 2147483647) ||
      measurement.slice(1).some(value => !positive(value, 1000000))))
      throw new WorkError(400, "Berat dan ukuran fisik wajib diukur.");
    let plannedAt: Date | null = null;
    if (action === "BOOK") {
      if (typeof data.pickupPlannedAt !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(data.pickupPlannedAt) ||
        Number.isNaN(Date.parse(data.pickupPlannedAt)) || typeof data.pickupReference !== "string" ||
        !data.pickupReference.trim() || data.pickupReference.length > 200)
        throw new WorkError(400, "Jadwal atau rujukan pickup tidak sah.");
      plannedAt = new Date(data.pickupPlannedAt);
      if (plannedAt.toISOString() !== data.pickupPlannedAt) throw new WorkError(400, "Jadwal pickup tidak sah.");
    }
    const note = (data.note as string).trim();
    if (["UNPACK", "PICKUP_FAILED", "DELIVERED", "RETURNED"].includes(String(action)) && !note)
      throw new WorkError(400, "Alasan atau bukti wajib diisi.");
    const actorName = auth.user.fullName || auth.user.username;
    const result = await prisma.$transaction(async tx => {
      const { order, view } = await lockedOrder(tx, data.code as string);
      const parcelIndex = data.parcelIndex as number;
      if (parcelIndex >= view.parcels!.length) throw new WorkError(400, "Nomor paket di luar pesanan.");
      const before = order.parcelWorks.find(item => item.parcelIndex === parcelIndex);
      if ((before?.version ?? null) !== data.expectedVersion) throw new WorkError(409, "Status paket berubah. Muat ulang.");
      if (action === "PACK" && !view.summary.qcReady) throw new WorkError(409, "Seluruh baris perlu lolos QC dahulu.");
      if (action === "PACK" && order.shipments.length) throw new WorkError(409, "Ukuran paket terkunci setelah resi.");
      if (action === "UNPACK" && order.shipments.length) throw new WorkError(409, "Paket dengan resi tidak dapat dibuka di sini.");
      const allResi = order.shipments.length === view.parcels!.length;
      const transitions: Record<string, { from: string[]; to: string }> = {
        UNPACK: { from: ["PACKED"], to: "UNPACKED" },
        BOOK: { from: ["PACKED", "PICKUP_FAILED"], to: "PICKUP_BOOKED" },
        PICKED_UP: { from: ["PICKUP_BOOKED"], to: "PICKED_UP" },
        PICKUP_FAILED: { from: ["PICKUP_BOOKED"], to: "PICKUP_FAILED" },
        DELIVERED: { from: ["PICKED_UP"], to: "DELIVERED" },
        RETURNED: { from: ["PICKED_UP"], to: "RETURNED" },
      };
      if (action !== "PACK" && (!before || !transitions[action as string].from.includes(before.status)))
        throw new WorkError(409, "Urutan status paket tidak sah.");
      if (action === "PACK" && before && !["PACKED", "UNPACKED"].includes(before.status))
        throw new WorkError(409, "Paket sudah masuk proses pickup.");
      if (!["PACK", "UNPACK"].includes(String(action)) && !allResi)
        throw new WorkError(409, "Semua resi paket harus dicatat sebelum pickup.");
      const status = action === "PACK" ? "PACKED" : transitions[action as string].to;
      const fields = { status, note, updatedById: auth.user.id, updatedByName: actorName,
        ...(action === "PACK" ? { actualWeightGrams: data.actualWeightGrams as number,
          lengthMm: data.lengthMm as number, widthMm: data.widthMm as number,
          heightMm: data.heightMm as number } : {}),
        ...(action === "BOOK" ? { pickupPlannedAt: plannedAt!, pickupReference: (data.pickupReference as string).trim() } : {}),
      };
      if (action === "PACK" && before && before.status === "PACKED" &&
        before.actualWeightGrams === fields.actualWeightGrams && before.lengthMm === fields.lengthMm &&
        before.widthMm === fields.widthMm && before.heightMm === fields.heightMm && before.note === note) return before;
      const work = before ? await tx.retailParcelWork.update({ where: { id: before.id }, data: {
        ...fields, version: { increment: 1 },
      } }) : await tx.retailParcelWork.create({ data: { onlineOrderId: order.id,
        parcelIndex, status: "PACKED", note, updatedById: auth.user.id, updatedByName: actorName,
        actualWeightGrams: data.actualWeightGrams as number, lengthMm: data.lengthMm as number,
        widthMm: data.widthMm as number, heightMm: data.heightMm as number,
      } });
      await tx.activityLog.create({ data: { entity: "Pemenuhan Retail", entityId: order.id,
        action: String(action), title: "Status paket retail dicatat", description: `${order.code}, paket ${parcelIndex + 1}`,
        actorId: auth.user.id, actorName, actorRole: auth.user.role,
        metadata: { parcelIndex, status, version: work.version },
      } });
      return work;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result, { headers });
  } catch (error) { return errorResponse(error); }
}
