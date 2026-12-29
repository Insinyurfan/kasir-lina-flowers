import { Prisma } from "./generated/prisma";
import prisma from "./prisma";
import { openRetailEmail, retailEmailEnabled, retailEmailKey, type RetailEmailMessage } from "./retailEmail";
import { sendResendRetailEmail } from "./resendRetailEmail";

const safeWindowMs = 23 * 60 * 60 * 1000;
const leaseMs = 30_000;
const retryMs = 60_000;
const maxAttempts = 5;

type Claimed = { id: string; version: number; from: string; to: string; message: RetailEmailMessage };

async function claimOne(): Promise<Claimed | null> {
  const key = retailEmailKey();
  if (!key) return null;
  return prisma.$transaction(async tx => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "RetailEmailOutbox"
      WHERE ((status IN ('PENDING', 'RETRY', 'UNKNOWN') AND
        ("nextAttemptAt" IS NULL OR "nextAttemptAt" <= now())) OR
        (status = 'SENDING' AND "leaseUntil" <= now()))
      ORDER BY "createdAt" LIMIT 1 FOR UPDATE SKIP LOCKED`;
    if (!rows.length) return null;
    const row = await tx.retailEmailOutbox.findUniqueOrThrow({ where: { id: rows[0].id } });
    await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${row.onlineOrderId}::uuid FOR UPDATE`;
    const proof = await tx.onlineOrder.findUniqueOrThrow({ where: { id: row.onlineOrderId },
      select: { guestAccessHash: true, guestAccessExpiresAt: true } });
    const now = new Date();
    if (row.proofHash && (row.proofHash !== proof.guestAccessHash ||
      proof.guestAccessExpiresAt <= now)) {
      await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
        status: "STALE", ciphertext: null, leaseUntil: null, errorCode: "PROOF_REVOKED",
        version: { increment: 1 } } });
      return null;
    }
    if (row.attemptCount >= maxAttempts || (row.firstAttemptAt &&
      now.getTime() - row.firstAttemptAt.getTime() >= safeWindowMs)) {
      await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
        status: "REVIEW", leaseUntil: null, errorCode: "RETRY_WINDOW_ENDED",
        version: { increment: 1 } } });
      return null;
    }
    if (!row.ciphertext || !row.fromEmail) {
      await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
        status: "REVIEW", leaseUntil: null, errorCode: "MESSAGE_NOT_READY",
        version: { increment: 1 } } });
      return null;
    }
    let message: RetailEmailMessage;
    try { message = openRetailEmail(row.eventKey, row.ciphertext, key); }
    catch {
      await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
        status: "REVIEW", leaseUntil: null, errorCode: "DECRYPTION_FAILED",
        version: { increment: 1 } } });
      return null;
    }
    const claimed = await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
      status: "SENDING", attemptCount: { increment: 1 }, firstAttemptAt: row.firstAttemptAt ?? now,
      leaseUntil: new Date(now.getTime() + leaseMs), nextAttemptAt: null, errorCode: null,
      version: { increment: 1 } } });
    return { id: row.id, version: claimed.version, from: row.fromEmail,
      to: row.toEmail, message };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

export async function processRetailEmailOutbox(limit = 3) {
  if (!retailEmailEnabled()) return { enabled: false, processed: 0 };
  let processed = 0;
  for (let i = 0; i < Math.min(Math.max(limit, 1), 5); i++) {
    const claimed = await claimOne();
    if (!claimed) continue;
    const result = await sendResendRetailEmail({ id: claimed.id, from: claimed.from,
      to: claimed.to, message: claimed.message });
    const next = result.kind === "SENT" ? "SENT" :
      result.kind === "RETRY" ? "RETRY" : result.kind === "UNKNOWN" ? "UNKNOWN" : "REVIEW";
    await prisma.retailEmailOutbox.updateMany({ where: { id: claimed.id,
      status: "SENDING", version: claimed.version }, data: {
      status: next, version: { increment: 1 }, leaseUntil: null,
      nextAttemptAt: ["RETRY", "UNKNOWN"].includes(next) ? new Date(Date.now() + retryMs) : null,
      errorCode: result.kind === "SENT" ? null : result.code,
      ...(result.kind === "SENT" ? { ciphertext: null, sentAt: new Date(),
        providerMessageId: result.id } : {}),
    } });
    processed++;
  }
  return { enabled: true, processed };
}
