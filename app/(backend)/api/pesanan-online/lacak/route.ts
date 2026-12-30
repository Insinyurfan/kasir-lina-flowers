import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";
import { canCreateMidtransPayments, midtransConfig, readSnapUrl } from "@/lib/midtransSnap";
import { summarizeRetailFulfillment } from "@/lib/retailFulfillment";

const headers = { "Cache-Control": "private, no-store" };
const denied = () => NextResponse.json({ error: "Pesanan atau akses tidak ditemukan." }, { status: 404, headers });
const limitRule = { limit: 8, windowMs: 60_000 };

export async function POST(request: Request) {
  if (new URL(request.url).search) return denied();
  const ip = getClientIp(request);
  const limit = checkRateLimit(`retail-tracking:${ip}`, limitRule);
  if (limit.limited) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." },
    { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } });
  recordHit(`retail-tracking:${ip}`, limitRule);
  const raw = await request.text();
  if (raw.length > 2000) return denied();
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return denied(); }
  if (!input || typeof input !== "object" || Array.isArray(input)) return denied();
  const { code, guestToken } = input as Record<string, unknown>;
  if (typeof code !== "string" || !/^LF-[0-9A-F]{12}$/.test(code) ||
    typeof guestToken !== "string" || !/^[0-9a-f]{64}$/.test(guestToken)) return denied();
  try {
    const order = await prisma.onlineOrder.findUnique({ where: { code }, include: {
      items: { orderBy: { id: "asc" }, include: { work: true } }, shipments: { orderBy: { parcelIndex: "asc" } },
      parcelWorks: { select: { parcelIndex: true, status: true, version: true } },
      history: { orderBy: { createdAt: "asc" } },
      paymentAttempt: { include: { refunds: { select: { status: true, fulfillmentReleasedAt: true } } } },
    } });
    if (!order) return denied();
    const supplied = createHash("sha256").update(guestToken).digest();
    const stored = Buffer.from(order.guestAccessHash, "hex");
    if (stored.length !== supplied.length || !timingSafeEqual(stored, supplied) ||
      order.guestAccessExpiresAt <= new Date()) return denied();
    const refunds = attemptRefunds(order.paymentAttempt?.id);
    let paymentUrl: string | null = null;
    const attempt = order.paymentAttempt;
    const refundBlocked = !!order.paymentAttempt?.refunds.some(refund =>
      refund.status !== "REJECTED" && refund.fulfillmentReleasedAt === null);
    const fulfillment = summarizeRetailFulfillment({ status: order.status,
      paymentHold: order.paymentHold || refundBlocked, items: order.items,
      parcelCount: Array.isArray(order.parcels) ? order.parcels.length : 0,
      parcelWorks: order.parcelWorks });
    if (attempt && attempt.snapUrl && attempt.snapExpiresAt && attempt.snapExpiresAt > new Date() &&
      ["READY", "PENDING"].includes(attempt.status)) {
      try { paymentUrl = readSnapUrl(attempt.snapUrl, attempt.environment as "sandbox" | "production"); }
      catch { paymentUrl = null; }
    }
    return NextResponse.json({ code: order.code, status: order.status, paymentHold: order.paymentHold,
      refunds: await refunds,
      createdAt: order.createdAt,
      paymentAvailable: order.status === "WAITING_PAYMENT" && canCreateMidtransPayments(midtransConfig()),
      payment: attempt ? { status: attempt.status, redirectUrl: paymentUrl } : null,
      fulfillment: { status: fulfillment.fulfillmentStatus,
        parcels: order.parcelWorks.map(row => ({ parcelIndex: row.parcelIndex, status: row.status })) },
      destination: order.destination, service: order.service, parcels: order.parcels,
      itemSubtotal: order.itemSubtotal, discountGoods: order.discountGoods, packingFee: order.packingFee,
      shippingFee: order.shippingFee, discountShipping: order.discountShipping, total: order.total,
      items: order.items.map(item => ({ productName: item.productName, variantName: item.variantName,
        quantity: item.quantity, unitPrice: item.unitPrice, subtotal: item.subtotal,
        fulfillment: item.fulfillment, mtoMin: item.mtoMin, mtoMax: item.mtoMax })),
      shipments: order.shipments.map(shipment => ({ parcelIndex: shipment.parcelIndex,
        courierName: shipment.courierName, trackingNumber: shipment.trackingNumber,
        trackingUrl: shipment.trackingUrl, updatedAt: shipment.updatedAt })),
      history: order.history.map(entry => ({ status: entry.toStatus, createdAt: entry.createdAt })) }, { headers });
  } catch { return NextResponse.json({ error: "Pelacakan belum dapat dimuat." }, { status: 500, headers }); }
}

async function attemptRefunds(attemptId: string | undefined) {
  if (!attemptId) return [];
  const items = await prisma.retailRefundRequest.findMany({ where: { paymentAttemptId: attemptId },
    orderBy: { createdAt: "asc" }, select: { status: true, amount: true, bankConfirmedAt: true,
      createdAt: true } });
  return items.map(item => ({ status: item.status, amount: item.amount,
    confirmedAt: item.bankConfirmedAt, createdAt: item.createdAt }));
}
