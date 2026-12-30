import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { summarizeShippingCosts } from "@/lib/retailShippingReconciliation";

const headers = { "Cache-Control": "private, no-store" };
const codePattern = /^LF-[0-9A-F]{12}$/;
class CostError extends Error { constructor(public status: number, message: string) { super(message); } }
const responseError = (error: unknown) => {
  if (error instanceof CostError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2002", "P2010"].includes(error.code))
    return NextResponse.json({ error: "Data biaya berubah. Muat ulang." }, { status: 409, headers });
  return NextResponse.json({ error: "Rekonsiliasi belum dapat disimpan." }, { status: 500, headers });
};
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", "private, no-store");
  return auth;
}
function readInput(raw: string) {
  if (raw.length > 2000) throw new CostError(400, "Permintaan terlalu besar.");
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new CostError(400, "JSON tidak sah."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new CostError(400, "Isian tidak sah.");
  const input = parsed as Record<string, unknown>;
  if (typeof input.code !== "string" || !codePattern.test(input.code)) throw new CostError(400, "Kode pesanan tidak sah.");
  return input;
}
async function lockedOrder(tx: Prisma.TransactionClient, code: string) {
  const ref = await tx.onlineOrder.findUnique({ where: { code }, select: { id: true } });
  if (!ref) throw new CostError(404, "Pesanan tidak ditemukan.");
  await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${ref.id}::uuid FOR UPDATE`;
  const order = await tx.onlineOrder.findUniqueOrThrow({ where: { id: ref.id }, select: {
    id: true, code: true, status: true, paymentHold: true, parcels: true, shippingFee: true,
    shippingBaseFee: true, shippingSurcharge: true, surchargePolicyVersion: true,
    discountShipping: true, shippingCostRevision: true,
    shippingCosts: { orderBy: { parcelIndex: "asc" } }, shippingCostApproval: true,
    shipments: { select: { id: true } },
  } });
  if (order.status !== "PAID" || order.paymentHold) throw new CostError(409, "Pesanan belum lunas atau sedang ditahan.");
  if (order.shipments.length) throw new CostError(409, "Biaya terkunci setelah resi pertama.");
  const blocked = await tx.retailRefundRequest.findFirst({ where: {
    paymentAttempt: { onlineOrderId: order.id }, status: { not: "REJECTED" }, fulfillmentReleasedAt: null,
  }, select: { id: true } });
  if (blocked) throw new CostError(409, "Refund memerlukan keputusan operasional Owner.");
  if (!Array.isArray(order.parcels) || !order.parcels.length) throw new CostError(409, "Snapshot paket tidak sah.");
  return order;
}

export async function PUT(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new CostError(400, "Parameter tidak didukung.");
    const data = readInput(await request.text());
    if (Object.keys(data).some(key => !["code", "parcelIndex", "actualFee", "reference", "expectedVersion"].includes(key)) ||
      !Number.isSafeInteger(data.parcelIndex) || Number(data.parcelIndex) < 0 ||
      !Number.isSafeInteger(data.actualFee) || Number(data.actualFee) < 0 || Number(data.actualFee) > 100000000 ||
      typeof data.reference !== "string" || !data.reference.trim() || data.reference.length > 200 ||
      !(data.expectedVersion === null || (Number.isSafeInteger(data.expectedVersion) && Number(data.expectedVersion) >= 0)))
      throw new CostError(400, "Data biaya kurir tidak sah.");
    const actorName = auth.user.fullName || auth.user.username;
    const result = await prisma.$transaction(async tx => {
      const order = await lockedOrder(tx, data.code as string);
      const parcelIndex = data.parcelIndex as number;
      if (parcelIndex >= (order.parcels as unknown[]).length) throw new CostError(400, "Nomor paket di luar pesanan.");
      const before = order.shippingCosts.find(item => item.parcelIndex === parcelIndex);
      if ((before?.version ?? null) !== data.expectedVersion) throw new CostError(409, "Data biaya berubah. Muat ulang.");
      const actualFee = data.actualFee as number;
      const reference = (data.reference as string).trim();
      if (before && before.actualFee === actualFee && before.reference === reference) return before;
      const cost = before ? await tx.retailShippingCost.update({ where: { id: before.id }, data: {
        actualFee, reference, updatedById: auth.user.id, updatedByName: actorName,
        version: { increment: 1 },
      } }) : await tx.retailShippingCost.create({ data: {
        onlineOrderId: order.id, parcelIndex, actualFee, reference,
        updatedById: auth.user.id, updatedByName: actorName,
      } });
      await tx.activityLog.create({ data: {
        entity: "Rekonsiliasi Ongkir Retail", entityId: order.id, action: before ? "UPDATE" : "TAMBAH",
        title: "Biaya kurir dicatat", description: `${order.code}, paket ${parcelIndex + 1}`,
        actorId: auth.user.id, actorName, actorRole: auth.user.role,
        metadata: { parcelIndex, actualFee, version: cost.version },
      } });
      return cost;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result, { headers });
  } catch (error) { return responseError(error); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new CostError(400, "Parameter tidak didukung.");
    const data = readInput(await request.text());
    if (Object.keys(data).some(key => !["code", "expectedRevision", "reason"].includes(key)) ||
      !Number.isSafeInteger(data.expectedRevision) || Number(data.expectedRevision) < 0 ||
      typeof data.reason !== "string" || !data.reason.trim() || data.reason.length > 500)
      throw new CostError(400, "Persetujuan tidak sah.");
    const actorName = auth.user.fullName || auth.user.username;
    const result = await prisma.$transaction(async tx => {
      const order = await lockedOrder(tx, data.code as string);
      if (order.shippingCostRevision !== data.expectedRevision) throw new CostError(409, "Biaya paket berubah. Muat ulang.");
      const summary = summarizeShippingCosts({ shippingFee: order.shippingFee,
        shippingBaseFee: order.shippingBaseFee, shippingSurcharge: order.shippingSurcharge,
        surchargePolicyVersion: order.surchargePolicyVersion,
        discountShipping: order.discountShipping, parcelCount: (order.parcels as unknown[]).length,
        revision: order.shippingCostRevision, costs: order.shippingCosts, approval: order.shippingCostApproval });
      if (!summary.complete || !summary.actualTotal || !summary.excess || summary.excess <= 0)
        throw new CostError(409, "Persetujuan hanya untuk kelebihan ongkir lengkap.");
      const reason = (data.reason as string).trim();
      if (order.shippingCostApproval?.orderRevision === order.shippingCostRevision &&
        order.shippingCostApproval.reason === reason) return order.shippingCostApproval;
      const approval = await tx.retailShippingCostApproval.upsert({ where: { onlineOrderId: order.id },
        create: { onlineOrderId: order.id, orderRevision: order.shippingCostRevision,
          actualTotal: summary.actualTotal, excess: summary.excess, reason,
          approvedById: auth.user.id, approvedByName: actorName },
        update: { orderRevision: order.shippingCostRevision, actualTotal: summary.actualTotal,
          excess: summary.excess, reason, approvedById: auth.user.id, approvedByName: actorName,
          approvedAt: new Date() },
      });
      await tx.activityLog.create({ data: {
        entity: "Rekonsiliasi Ongkir Retail", entityId: order.id, action: "SETUJUI",
        title: "Kelebihan ongkir disetujui", description: `${order.code}, ${reason}`,
        actorId: auth.user.id, actorName, actorRole: auth.user.role,
        metadata: { actualTotal: summary.actualTotal, excess: summary.excess,
          revision: order.shippingCostRevision },
      } });
      return approval;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result, { headers });
  } catch (error) { return responseError(error); }
}
