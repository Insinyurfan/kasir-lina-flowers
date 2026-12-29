import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { canCreateMidtransPayments, createSnapTransaction, midtransConfig, MidtransError, readSnapUrl } from "@/lib/midtransSnap";
import { readRetailGuestProof, validRetailGuestProof } from "@/lib/retailGuestProof";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";
import { enqueueRetailEmail } from "@/lib/retailEmail";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "private, no-store" };
const denied = () => NextResponse.json({ error: "Pesanan atau akses tidak ditemukan." }, { status: 404, headers });
const rule = { limit: 6, windowMs: 60_000 };
const summary = (attempt: { status: string; snapUrl: string | null; snapExpiresAt: Date | null;
  environment: string }, environment: string) => {
  if (attempt.environment !== environment) return { status: "REVIEW", redirectUrl: null };
  if (["READY", "PENDING"].includes(attempt.status) && attempt.snapUrl &&
    attempt.snapExpiresAt && attempt.snapExpiresAt > new Date()) {
    return { status: attempt.status, redirectUrl: readSnapUrl(attempt.snapUrl, environment as "sandbox" | "production") };
  }
  if (attempt.status === "PAID") return { status: "PAID", redirectUrl: null };
  return { status: "REVIEW", redirectUrl: null };
};

export async function POST(request: Request) {
  const config = midtransConfig();
  if (!canCreateMidtransPayments(config)) return NextResponse.json({ error: "Pembayaran retail belum dibuka." }, { status: 503, headers });
  if (new URL(request.url).search) return denied();
  const ip = getClientIp(request);
  const limited = checkRateLimit(`retail-payment-start:${ip}`, rule);
  if (limited.limited) return NextResponse.json({ error: "Terlalu banyak percobaan." },
    { status: 429, headers: { ...headers, "Retry-After": String(limited.retryAfterSeconds) } });
  recordHit(`retail-payment-start:${ip}`, rule);
  try {
    const raw = await request.text();
    if (raw.length > 2000) return denied();
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return denied(); }
    const proof = readRetailGuestProof(parsed);
    if (!proof) return denied();
    const order = await prisma.onlineOrder.findUnique({ where: { code: proof.code },
      include: { paymentAttempt: true } });
    if (!order || !validRetailGuestProof(order.guestAccessHash, order.guestAccessExpiresAt, proof.guestToken)) return denied();
    if (order.status === "PAID") return NextResponse.json({ status: "PAID", redirectUrl: null }, { headers });
    if (order.status !== "WAITING_PAYMENT") return NextResponse.json({ status: order.status, redirectUrl: null }, { status: 409, headers });
    if (order.paymentAttempt) return NextResponse.json(summary(order.paymentAttempt, config.environment), { headers });
    const id = randomUUID();
    const providerOrderId = `${order.code}-P1`;
    try { await prisma.retailPaymentAttempt.create({ data: { id, onlineOrderId: order.id, providerOrderId,
      environment: config.environment, amount: order.total, status: "CREATING" } }); }
    catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
      const winner = await prisma.retailPaymentAttempt.findUnique({ where: { onlineOrderId: order.id } });
      if (!winner) throw error;
      return NextResponse.json(summary(winner, config.environment), { headers });
    }
    try {
      const snap = await createSnapTransaction(config, providerOrderId, order.total);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      const updated = await prisma.$transaction(async tx => {
        const result = await tx.retailPaymentAttempt.updateMany({ where: { id, status: "CREATING" },
          data: { status: "READY", snapUrl: snap.redirectUrl, snapExpiresAt: expiresAt } });
        if (result.count === 1) await enqueueRetailEmail(tx, { orderId: order.id,
          eventKey: `payment:${id}:ready`, kind: "PAYMENT_READY", toEmail: order.buyerEmail,
          code: order.code });
        return result;
      });
      if (updated.count !== 1) return NextResponse.json({ status: "REVIEW", redirectUrl: null }, { status: 409, headers });
      scheduleRetailEmailDelivery();
      return NextResponse.json({ status: "READY", redirectUrl: snap.redirectUrl }, { status: 201, headers });
    } catch (error) {
      await prisma.retailPaymentAttempt.updateMany({ where: { id, status: "CREATING" }, data: { status: "UNKNOWN" } });
      if (error instanceof MidtransError) return NextResponse.json({ error: error.message, status: "REVIEW" }, { status: error.status, headers });
      throw error;
    }
  } catch {
    return NextResponse.json({ error: "Pembayaran belum dapat dimulai." }, { status: 500, headers });
  }
}
