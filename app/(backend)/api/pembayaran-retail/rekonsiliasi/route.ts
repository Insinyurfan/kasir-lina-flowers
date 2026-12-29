import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { midtransConfig } from "@/lib/midtransSnap";
import { getMidtransRefundDetails } from "@/lib/midtransRefundStatus";
import { reconcilePaymentOrRefund } from "@/lib/retailRefundWorkflow";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "private, no-store" };
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", "private, no-store");
  return auth;
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const attempts = await prisma.retailPaymentAttempt.findMany({ orderBy: { createdAt: "desc" }, take: 100,
      include: { order: { select: { code: true, status: true, paymentHold: true } },
        anomalies: { where: { resolvedAt: null }, select: { id: true, reason: true, createdAt: true } } } });
    return NextResponse.json(attempts.map(item => ({ providerOrderId: item.providerOrderId,
      orderCode: item.order.code, orderStatus: item.order.status, paymentHold: item.order.paymentHold,
      status: item.status, amount: item.amount, environment: item.environment,
      createdAt: item.createdAt, lastCheckedAt: item.lastCheckedAt, anomalies: item.anomalies })), { headers });
  } catch { return NextResponse.json({ error: "Pembayaran belum dapat dimuat." }, { status: 500, headers }); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  const config = midtransConfig();
  if (!config) return NextResponse.json({ error: "Midtrans belum dikonfigurasi." }, { status: 503, headers });
  try {
    const raw = await request.text();
    if (raw.length > 500) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    let input: unknown;
    try { input = JSON.parse(raw); } catch { input = null; }
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => key !== "providerOrderId"))
      return NextResponse.json({ error: "Referensi tidak sah." }, { status: 400, headers });
    const providerOrderId = (input as Record<string, unknown>).providerOrderId;
    if (typeof providerOrderId !== "string" || !/^LF-[0-9A-F]{12}-P1$/.test(providerOrderId))
      return NextResponse.json({ error: "Referensi tidak sah." }, { status: 400, headers });
    const attempt = await prisma.retailPaymentAttempt.findUnique({ where: { providerOrderId } });
    if (!attempt) return NextResponse.json({ error: "Tagihan tidak ditemukan." }, { status: 404, headers });
    const details = await getMidtransRefundDetails(config, attempt.providerTransactionId || providerOrderId);
    if (!details) {
      await prisma.retailPaymentAttempt.update({ where: { id: attempt.id }, data: { lastCheckedAt: new Date() } });
      return NextResponse.json({ status: "UNCONFIRMED" }, { headers });
    }
    const outcome = await reconcilePaymentOrRefund(attempt, details, config, "RECONCILE");
    scheduleRetailEmailDelivery();
    return NextResponse.json({ status: outcome.outcome, orderStatus: outcome.orderStatus }, { headers });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Status berubah. Coba kembali." }, { status: 409, headers });
    return NextResponse.json({ error: "Status belum dapat dipastikan." }, { status: 503, headers });
  }
}
