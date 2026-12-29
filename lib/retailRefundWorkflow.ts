import { Prisma } from "./generated/prisma";
import prisma from "./prisma";
import { midtransConfig, type MidtransConfig } from "./midtransSnap.ts";
import { getMidtransRefundDetails, type MidtransRefundDetails } from "./midtransRefundStatus.ts";
import { refundGateOpen, refundMethodSupported, requestMidtransRefund } from "./midtransRefund.ts";
import { RetailRefundError } from "./retailRefundService";
import { settleRetailPayment, type PaymentSource } from "./retailPaymentSettlement";
import type { SessionUser } from "./apiAuth";
import { enqueueRetailEmail } from "./retailEmail";

const paymentMatches = (details: MidtransRefundDetails, attempt: { providerOrderId: string;
  providerTransactionId: string | null; amount: number; environment: string }, config: MidtransConfig) => {
  const value = details.payment;
  return attempt.environment === config.environment && value.orderId === attempt.providerOrderId &&
    value.merchantId === config.merchantId && value.currency === "IDR" && value.amount === attempt.amount &&
    value.transactionId === attempt.providerTransactionId && value.statusCode === "200" &&
    ["settlement", "capture", "partial_refund", "refund"].includes(value.transactionStatus) &&
    (value.fraudStatus === null || value.fraudStatus === "accept");
};

export async function executeApprovedRefund(id: string, expectedVersion: number, user: SessionUser) {
  const config = midtransConfig();
  if (!refundGateOpen(config)) throw new RetailRefundError(503, "Pengiriman refund belum dibuka.");
  const initial = await prisma.retailRefundRequest.findUnique({ where: { id },
    include: { paymentAttempt: { include: { order: { include: { shipments: true } } } } } });
  if (!initial) throw new RetailRefundError(404, "Permintaan tidak ditemukan.");
  const attempt = initial.paymentAttempt;
  if (initial.status !== "APPROVED" || initial.version !== expectedVersion)
    throw new RetailRefundError(409, "Permintaan sudah berubah. Muat ulang.");
  if (!attempt.providerTransactionId || !initial.refundKey || attempt.status !== "PAID" ||
    attempt.order.status !== "PAID" || attempt.order.paymentHold ||
    (attempt.order.shipments.length > 0 && !initial.shipmentReviewed))
    throw new RetailRefundError(409, "Pembayaran atau pengiriman perlu ditinjau.");
  if (!refundMethodSupported(attempt.paymentType, initial.amount, attempt.amount)) {
    return prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${attempt.onlineOrderId}::uuid FOR UPDATE`;
      const changed = await tx.retailRefundRequest.updateMany({ where: { id, status: "APPROVED", version: expectedVersion },
        data: { status: "MANUAL_REVIEW", version: { increment: 1 } } });
      if (changed.count !== 1) throw new RetailRefundError(409, "Permintaan sudah berubah.");
      await tx.retailRefundEvent.create({ data: { refundId: id, action: "MANUAL_REVIEW",
        actorId: user.id, actorName: user.fullName || user.username,
        note: "Metode tidak mendukung refund provider" } });
      return { status: "MANUAL_REVIEW" };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
  const details = await getMidtransRefundDetails(config, attempt.providerTransactionId);
  if (!details || !paymentMatches(details, attempt, config))
    throw new RetailRefundError(409, "Status pembayaran provider tidak cocok.");
  const current = await prisma.retailRefundRequest.findMany({ where: { paymentAttemptId: attempt.id },
    select: { refundKey: true, amount: true } });
  for (const row of details.refunds) {
    const known = current.find(item => item.refundKey === row.key);
    if (!known || known.amount !== row.amount)
      throw new RetailRefundError(409, "Ada refund provider yang perlu direkonsiliasi.");
  }
  if (details.refunds.some(row => row.key === initial.refundKey))
    throw new RetailRefundError(409, "Kunci refund sudah tercatat provider. Periksa status resmi.");
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${attempt.onlineOrderId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${attempt.id}::uuid FOR UPDATE`;
    const latest = await tx.retailRefundRequest.findUniqueOrThrow({ where: { id } });
    const lockedOrder = await tx.onlineOrder.findUniqueOrThrow({ where: { id: attempt.onlineOrderId },
      select: { status: true, paymentHold: true, shipments: { select: { id: true } } } });
    const lockedAttempt = await tx.retailPaymentAttempt.findUniqueOrThrow({ where: { id: attempt.id },
      select: { status: true } });
    if (latest.status !== "APPROVED" || latest.version !== expectedVersion)
      throw new RetailRefundError(409, "Refund sudah diproses. Muat ulang.");
    if (lockedOrder.status !== "PAID" || lockedOrder.paymentHold || lockedAttempt.status !== "PAID" ||
      (lockedOrder.shipments.length > 0 && !latest.shipmentReviewed))
      throw new RetailRefundError(409, "Pembayaran atau pengiriman berubah. Muat ulang.");
    await tx.retailRefundRequest.update({ where: { id }, data: { status: "SUBMITTING",
      version: { increment: 1 } } });
    await tx.retailRefundEvent.create({ data: { refundId: id, action: "SUBMITTING",
      actorId: user.id, actorName: user.fullName || user.username } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  try {
    await requestMidtransRefund(config, attempt.providerTransactionId, initial.refundKey,
      initial.amount, initial.decisionReason || initial.reason);
    await prisma.$transaction(async tx => {
      const changed = await tx.retailRefundRequest.updateMany({ where: { id, status: "SUBMITTING" },
        data: { status: "ACCEPTED", providerAcceptedAt: new Date(), version: { increment: 1 } } });
      if (changed.count) await tx.retailRefundEvent.create({ data: { refundId: id, action: "ACCEPTED",
        actorId: user.id, actorName: user.fullName || user.username } });
    });
    return { status: "ACCEPTED" };
  } catch {
    await prisma.$transaction(async tx => {
      const changed = await tx.retailRefundRequest.updateMany({ where: { id, status: "SUBMITTING" },
        data: { status: "UNKNOWN", version: { increment: 1 } } });
      if (changed.count) await tx.retailRefundEvent.create({ data: { refundId: id, action: "UNKNOWN",
        actorId: user.id, actorName: user.fullName || user.username } });
    });
    throw new RetailRefundError(503, "Pengiriman refund belum pasti. Periksa status resmi.");
  }
}

export async function reconcileRefund(id: string, details?: MidtransRefundDetails) {
  const config = midtransConfig();
  if (!config) throw new RetailRefundError(503, "Midtrans belum dikonfigurasi.");
  const reference = await prisma.retailRefundRequest.findUnique({ where: { id },
    include: { paymentAttempt: true } });
  if (!reference) throw new RetailRefundError(404, "Permintaan tidak ditemukan.");
  const attempt = reference.paymentAttempt;
  const provider = details ?? (attempt.providerTransactionId ?
    await getMidtransRefundDetails(config, attempt.providerTransactionId) : null);
  if (!provider) return { status: "UNCONFIRMED" };
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${attempt.onlineOrderId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${attempt.id}::uuid FOR UPDATE`;
    const current = await tx.retailRefundRequest.findUniqueOrThrow({ where: { id } });
    const review = async () => {
      if (current.status !== "REVIEW") {
        await tx.retailRefundRequest.update({ where: { id }, data: { status: "REVIEW",
          lastCheckedAt: new Date(), version: { increment: 1 } } });
        await tx.retailRefundEvent.create({ data: { refundId: id, action: "REVIEW",
          note: "Status provider tidak cocok" } });
      }
      await tx.onlineOrder.update({ where: { id: attempt.onlineOrderId }, data: { paymentHold: true } });
      return { status: "REVIEW" };
    };
    if (!paymentMatches(provider, attempt, config) || !current.refundKey) return review();
    const all = await tx.retailRefundRequest.findMany({ where: { paymentAttemptId: attempt.id },
      select: { refundKey: true, amount: true } });
    if (provider.refunds.some(row => !all.some(item => item.refundKey === row.key && item.amount === row.amount)))
      return review();
    const matches = provider.refunds.filter(row => row.key === current.refundKey);
    if (matches.length === 0) {
      if (current.status === "CONFIRMED" || current.status === "ACCEPTED") return review();
      await tx.retailRefundRequest.update({ where: { id }, data: { lastCheckedAt: new Date() } });
      return { status: "UNCONFIRMED" };
    }
    if (matches.length !== 1 || matches[0].amount !== current.amount) return review();
    if (current.status === "CONFIRMED") return { status: "CONFIRMED" };
    const confirmed = matches[0].bankConfirmedAt;
    const next = confirmed ? "CONFIRMED" : "ACCEPTED";
    if (current.status === next) return { status: next };
    await tx.retailRefundRequest.update({ where: { id }, data: { status: next,
      providerAcceptedAt: current.providerAcceptedAt ?? new Date(), bankConfirmedAt: confirmed,
      lastCheckedAt: new Date(), version: { increment: 1 } } });
    await tx.retailRefundEvent.create({ data: { refundId: id, action: next } });
    if (next === "CONFIRMED") {
      const order = await tx.onlineOrder.findUniqueOrThrow({ where: { id: attempt.onlineOrderId },
        select: { id: true, code: true, buyerEmail: true } });
      await enqueueRetailEmail(tx, { orderId: order.id, eventKey: `refund:${id}:confirmed`,
        kind: "REFUND_CONFIRMED", toEmail: order.buyerEmail, code: order.code,
        amount: current.amount });
    }
    return { status: next };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function reconcilePaymentOrRefund(attempt: { id: string; onlineOrderId: string;
  providerOrderId: string; providerTransactionId: string | null; amount: number; environment: string },
  details: MidtransRefundDetails, config: MidtransConfig, source: PaymentSource) {
  const status = details.payment;
  if (!["refund", "partial_refund"].includes(status.transactionStatus))
    return settleRetailPayment(attempt.id, status, config, source);
  const known = await prisma.retailRefundRequest.findMany({ where: { paymentAttemptId: attempt.id,
    refundKey: { not: null } }, select: { id: true, refundKey: true, amount: true } });
  const valid = paymentMatches(details, attempt, config);
  if (valid) for (const item of known) await reconcileRefund(item.id, details);
  const unmatched = !valid || details.refunds.length === 0 || details.refunds.some(row =>
    !known.some(item => item.refundKey === row.key && item.amount === row.amount));
  if (unmatched) await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${attempt.onlineOrderId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "RetailPaymentAttempt" WHERE id = ${attempt.id}::uuid FOR UPDATE`;
    const reason = valid ? "UNMATCHED_REFUND" : "REFUND_STATUS_MISMATCH";
    const existing = await tx.retailPaymentAnomaly.findFirst({ where: { attemptId: attempt.id,
      reason, resolvedAt: null } });
    if (!existing) await tx.retailPaymentAnomaly.create({ data: { attemptId: attempt.id, reason } });
    await tx.onlineOrder.update({ where: { id: attempt.onlineOrderId }, data: { paymentHold: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  return { outcome: unmatched ? "REVIEW" : "REFUND_RECONCILED", orderStatus: "PAID" };
}
