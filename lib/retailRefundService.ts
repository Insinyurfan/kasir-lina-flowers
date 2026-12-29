import { randomUUID } from "node:crypto";
import { Prisma } from "./generated/prisma";
import prisma from "./prisma";
import { checkRefundAllocation, refundBalance, type RefundParts } from "./retailRefundBalance";
import type { SessionUser } from "./apiAuth";

export class RetailRefundError extends Error {
  constructor(public statusCode: number, message: string) { super(message); }
}

export async function createRefundRequest(id: string, code: string, reason: string, user: SessionUser) {
  return prisma.$transaction(async tx => {
    const existing = await tx.retailRefundRequest.findUnique({ where: { id },
      include: { paymentAttempt: { include: { order: { select: { code: true } } } } } });
    if (existing) {
      if (existing.paymentAttempt.order.code !== code || existing.reason !== reason ||
        existing.requestedById !== user.id) throw new RetailRefundError(409, "Kunci permintaan sudah dipakai.");
      return existing;
    }
    const reference = await tx.onlineOrder.findUnique({ where: { code }, select: { id: true } });
    if (!reference) throw new RetailRefundError(409, "Pesanan belum memiliki dana terverifikasi.");
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${reference.id}::uuid FOR UPDATE`;
    const order = await tx.onlineOrder.findUnique({ where: { code },
      include: { paymentAttempt: true } });
    if (!order || order.status !== "PAID" || !order.paymentAttempt ||
      !["PAID", "REVIEW"].includes(order.paymentAttempt.status))
      throw new RetailRefundError(409, "Pesanan belum memiliki dana terverifikasi.");
    const created = await tx.retailRefundRequest.create({ data: { id, paymentAttemptId: order.paymentAttempt.id,
      status: "REQUESTED", reason, requestedById: user.id,
      requestedByName: user.fullName || user.username } });
    await tx.retailRefundEvent.create({ data: { refundId: id, action: "REQUESTED", actorId: user.id,
      actorName: user.fullName || user.username } });
    return created;
  });
}

export async function decideRefund(input: { id: string; expectedVersion: number; decision: "APPROVE" | "REJECT";
  parts: RefundParts; decisionReason: string; shipmentReviewed: boolean }, user: SessionUser) {
  return prisma.$transaction(async tx => {
    const reference = await tx.retailRefundRequest.findUnique({ where: { id: input.id },
      select: { paymentAttempt: { select: { onlineOrderId: true, id: true } } } });
    if (!reference) throw new RetailRefundError(404, "Permintaan tidak ditemukan.");
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${reference.paymentAttempt.onlineOrderId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${reference.paymentAttempt.id}::uuid FOR UPDATE`;
    const refund = await tx.retailRefundRequest.findUniqueOrThrow({ where: { id: input.id },
      include: { paymentAttempt: { include: { order: { include: { shipments: true } } } } } });
    if (refund.status !== "REQUESTED" || refund.version !== input.expectedVersion)
      throw new RetailRefundError(409, "Permintaan sudah berubah. Muat ulang.");
    const attempt = refund.paymentAttempt;
    if (attempt.status !== "PAID" || attempt.order.status !== "PAID" || attempt.order.paymentHold)
      throw new RetailRefundError(409, "Pembayaran sedang ditinjau.");
    if (input.decision === "REJECT") {
      const updated = await tx.retailRefundRequest.update({ where: { id: input.id },
        data: { status: "REJECTED", decisionReason: input.decisionReason,
          decidedById: user.id, decidedByName: user.fullName || user.username,
          version: { increment: 1 } } });
      await tx.retailRefundEvent.create({ data: { refundId: input.id, action: "REJECTED",
        actorId: user.id, actorName: user.fullName || user.username, note: input.decisionReason } });
      return updated;
    }
    if (attempt.order.shipments.length && !input.shipmentReviewed)
      throw new RetailRefundError(409, "Tinjau pengiriman sebelum menyetujui refund.");
    const other = await tx.retailRefundRequest.findMany({ where: { paymentAttemptId: attempt.id,
      id: { not: input.id } }, select: { status: true, amountGoods: true,
        amountPacking: true, amountShipping: true } });
    const remaining = refundBalance(attempt.order, other);
    const amount = checkRefundAllocation(remaining, input.parts);
    const updated = await tx.retailRefundRequest.update({ where: { id: input.id }, data: {
      status: "APPROVED", decisionReason: input.decisionReason, shipmentReviewed: input.shipmentReviewed,
      ...input.parts, amount, refundKey: `RF-${randomUUID().replaceAll("-", "")}`,
      decidedById: user.id, decidedByName: user.fullName || user.username, version: { increment: 1 } } });
    await tx.retailRefundEvent.create({ data: { refundId: input.id, action: "APPROVED",
      actorId: user.id, actorName: user.fullName || user.username,
      note: input.decisionReason } });
    return updated;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
