import { createHash } from "node:crypto";
import { Prisma } from "./generated/prisma";
import prisma from "./prisma";
import type { MidtransConfig, MidtransStatus } from "./midtransSnap";
import { enqueueRetailEmail } from "./retailEmail";
import { recordRetailSale } from "./retailSale";

export type PaymentSource = "WEBHOOK" | "RECONCILE";
export class RetailPaymentNotFound extends Error {}

export async function settleRetailPayment(attemptId: string, status: MidtransStatus,
  config: MidtransConfig, source: PaymentSource) {
  const eventHash = createHash("sha256").update(JSON.stringify([attemptId, source, status.orderId,
    status.transactionId, status.transactionStatus, status.statusCode, status.amount])).digest("hex");
  return prisma.$transaction(async tx => {
    const ref = await tx.retailPaymentAttempt.findUnique({ where: { id: attemptId }, select: { onlineOrderId: true } });
    if (!ref) throw new RetailPaymentNotFound();
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${ref.onlineOrderId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${attemptId}::uuid FOR UPDATE`;
    const attempt = await tx.retailPaymentAttempt.findUniqueOrThrow({ where: { id: attemptId },
      include: { order: { include: { voucherClaim: true } } } });
    if (await tx.retailPaymentEvent.findUnique({ where: { eventHash } })) {
      return { outcome: "DUPLICATE", orderStatus: attempt.order.status };
    }
    const order = attempt.order;
    const mismatch = status.orderId !== attempt.providerOrderId ? "REFERENCE_MISMATCH" :
      status.merchantId !== config.merchantId ? "MERCHANT_MISMATCH" :
      attempt.environment !== config.environment ? "ENVIRONMENT_MISMATCH" :
      status.currency !== "IDR" ? "CURRENCY_MISMATCH" :
      status.amount !== attempt.amount || status.amount !== order.total ? "AMOUNT_MISMATCH" : null;
    let outcome = "IGNORED";
    const anomaly = async (reason: string) => {
      await tx.retailPaymentAnomaly.create({ data: { attemptId, reason } });
      await tx.retailPaymentAttempt.update({ where: { id: attemptId }, data: { status: "REVIEW", lastCheckedAt: new Date() } });
      if (order.status === "PAID") await tx.onlineOrder.update({ where: { id: order.id }, data: { paymentHold: true } });
      outcome = "REVIEW";
    };
    if (mismatch) await anomaly(mismatch);
    else if (status.phase === "PAID") {
      if (order.status === "PAID" && attempt.status === "PAID") outcome = "DUPLICATE";
      else if (order.status !== "WAITING_PAYMENT" || ["FAILED", "EXPIRED", "REVIEW"].includes(attempt.status) ||
        (order.voucherCode && order.voucherClaim?.status !== "RESERVED")) await anomaly("LATE_OR_CONFLICTING_PAYMENT");
      else {
        const settledAt = new Date();
        await tx.onlineOrder.update({ where: { id: order.id }, data: { status: "PAID" } });
        await tx.retailPaymentAttempt.update({ where: { id: attemptId }, data: { status: "PAID",
          providerTransactionId: status.transactionId, paymentType: status.paymentType,
          settledAt, lastCheckedAt: settledAt } });
        await recordRetailSale(tx, order.id, settledAt);
        if (order.voucherClaim) await tx.retailVoucherClaim.update({ where: { id: order.voucherClaim.id },
          data: { status: "REDEEMED", settledAt: new Date() } });
        await tx.onlineOrderStatusHistory.create({ data: { onlineOrderId: order.id,
          fromStatus: "WAITING_PAYMENT", toStatus: "PAID", actor: "MIDTRANS",
          reason: "Pembayaran diverifikasi melalui status resmi" } });
        await enqueueRetailEmail(tx, { orderId: order.id, eventKey: `payment:${attemptId}:paid`,
          kind: "PAYMENT_PAID", toEmail: order.buyerEmail, code: order.code });
        outcome = "PAID";
      }
    } else if (status.phase === "PENDING") {
      if (order.status === "WAITING_PAYMENT" && !["FAILED", "EXPIRED", "REVIEW"].includes(attempt.status)) {
        await tx.retailPaymentAttempt.update({ where: { id: attemptId }, data: { status: "PENDING",
          providerTransactionId: status.transactionId, paymentType: status.paymentType,
          lastCheckedAt: new Date() } });
        outcome = "PENDING";
      }
    } else if (status.phase === "FAILED" || status.phase === "EXPIRED") {
      if (order.status === "PAID") await anomaly("PAYMENT_REVERSAL");
      else if (order.status === "WAITING_PAYMENT") {
        const next = status.phase === "EXPIRED" ? "EXPIRED" : "CANCELLED";
        await tx.retailPaymentAttempt.update({ where: { id: attemptId }, data: { status: status.phase,
          providerTransactionId: status.transactionId, paymentType: status.paymentType,
          lastCheckedAt: new Date() } });
        await tx.onlineOrder.update({ where: { id: order.id }, data: { status: next } });
        if (order.voucherClaim?.status === "RESERVED") await tx.retailVoucherClaim.update({
          where: { id: order.voucherClaim.id }, data: { status: "RELEASED", settledAt: new Date() } });
        await tx.onlineOrderStatusHistory.create({ data: { onlineOrderId: order.id,
          fromStatus: "WAITING_PAYMENT", toStatus: next, actor: "MIDTRANS",
          reason: "Pembayaran dinyatakan tidak berhasil oleh provider" } });
        if (next === "EXPIRED") await enqueueRetailEmail(tx, { orderId: order.id,
          eventKey: `payment:${attemptId}:expired`, kind: "PAYMENT_EXPIRED",
          toEmail: order.buyerEmail, code: order.code });
        outcome = status.phase;
      }
    } else await anomaly("UNKNOWN_PROVIDER_STATUS");
    await tx.retailPaymentEvent.upsert({ where: { eventHash }, update: {}, create: { attemptId,
      eventHash, source, providerStatus: status.transactionStatus, outcome } });
    return { outcome, orderStatus: outcome === "PAID" ? "PAID" : order.status };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
