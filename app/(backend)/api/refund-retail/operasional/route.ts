import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

const headers = { "Cache-Control": "private, no-store" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const raw = await request.text();
    if (raw.length > 1000) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    const input: unknown = JSON.parse(raw);
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => !["id", "expectedVersion", "action", "reason"].includes(key)))
      return NextResponse.json({ error: "Permintaan tidak sah." }, { status: 400, headers });
    const { id, expectedVersion, action, reason } = input as Record<string, unknown>;
    if (typeof id !== "string" || !uuid.test(id) || !Number.isSafeInteger(expectedVersion) ||
      Number(expectedVersion) < 0 || !["RELEASE", "CLOSE"].includes(String(action)) ||
      typeof reason !== "string" || !reason.trim() || reason.length > 500)
      return NextResponse.json({ error: "Keputusan tidak sah." }, { status: 400, headers });
    const result = await prisma.$transaction(async tx => {
      const ref = await tx.retailRefundRequest.findUnique({ where: { id },
        select: { paymentAttempt: { select: { onlineOrderId: true, id: true } } } });
      if (!ref) return { status: 404, error: "Refund tidak ditemukan." };
      const orderId = ref.paymentAttempt.onlineOrderId;
      await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${orderId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${ref.paymentAttempt.id}::uuid FOR UPDATE`;
      const order = await tx.onlineOrder.findUniqueOrThrow({ where: { id: orderId },
        include: { shipments: { select: { id: true } }, paymentAttempt: { include: { refunds: true,
          anomalies: { where: { resolvedAt: null }, select: { id: true } } } } } });
      const refund = order.paymentAttempt?.refunds.find(item => item.id === id);
      if (!refund || refund.version !== expectedVersion || refund.status !== "CONFIRMED" ||
        refund.fulfillmentReleasedAt || order.status !== "PAID" || order.paymentHold ||
        order.paymentAttempt?.status !== "PAID" || order.paymentAttempt.anomalies.length)
        return { status: 409, error: "Status berubah atau masih ditahan. Muat ulang." };
      if (order.paymentAttempt.refunds.some(item => item.id !== id &&
        !["REJECTED", "CONFIRMED"].includes(item.status)))
        return { status: 409, error: "Masih ada refund lain yang perlu ditinjau." };
      const totalConfirmed = order.paymentAttempt.refunds.filter(item => item.status === "CONFIRMED")
        .reduce((sum, item) => sum + item.amount, 0);
      if (action === "RELEASE" && totalConfirmed >= order.total)
        return { status: 409, error: "Refund penuh tidak dapat dilepas untuk pemenuhan." };
      if (action === "CLOSE" && (totalConfirmed !== order.total || order.shipments.length))
        return { status: 409, error: "Penutupan perlu refund penuh dan belum ada kiriman." };
      await tx.retailRefundRequest.update({ where: { id }, data: {
        fulfillmentReleasedAt: new Date(), version: { increment: 1 } } });
      await tx.retailRefundEvent.create({ data: { refundId: id,
        action: action === "RELEASE" ? "FULFILLMENT_RELEASED" : "ORDER_CLOSED",
        actorId: auth.user.id, actorName: auth.user.fullName || auth.user.username, note: reason.trim() } });
      if (action === "CLOSE") {
        await tx.onlineOrder.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
        await tx.onlineOrderStatusHistory.create({ data: { onlineOrderId: orderId, fromStatus: "PAID",
          toStatus: "CANCELLED", actor: auth.user.fullName || auth.user.username,
          reason: `Refund penuh terkonfirmasi. ${reason.trim()}` } });
      }
      return { status: 200, action };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result.status === 200 ? { action: result.action } : { error: result.error },
      { status: result.status, headers });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Keputusan sedang diproses. Muat ulang." }, { status: 409, headers });
    return NextResponse.json({ error: "Keputusan belum dapat disimpan." }, { status: 500, headers });
  }
}
