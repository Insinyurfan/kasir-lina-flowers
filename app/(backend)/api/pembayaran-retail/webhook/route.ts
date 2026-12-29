import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { midtransConfig, validMidtransSignature } from "@/lib/midtransSnap";
import { getMidtransRefundDetails } from "@/lib/midtransRefundStatus";
import { reconcilePaymentOrRefund } from "@/lib/retailRefundWorkflow";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  if (new URL(request.url).search) return NextResponse.json({ error: "Permintaan tidak sah." }, { status: 400, headers });
  const config = midtransConfig();
  if (!config) return NextResponse.json({ error: "Verifikasi pembayaran belum dikonfigurasi." }, { status: 503, headers });
  try {
    const raw = await request.text();
    if (raw.length > 12000) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return NextResponse.json({ error: "JSON tidak sah." }, { status: 400, headers }); }
    if (!validMidtransSignature(parsed, config.serverKey))
      return NextResponse.json({ error: "Notifikasi tidak sah." }, { status: 401, headers });
    const providerOrderId = (parsed as { order_id: string }).order_id;
    const attempt = await prisma.retailPaymentAttempt.findUnique({ where: { providerOrderId } });
    if (!attempt) return NextResponse.json({ error: "Referensi tidak ditemukan." }, { status: 404, headers });
    const suppliedTransactionId = (parsed as Record<string, unknown>).transaction_id;
    const lookup = typeof suppliedTransactionId === "string" && /^[A-Za-z0-9-]{1,100}$/.test(suppliedTransactionId) ?
      suppliedTransactionId : attempt.providerTransactionId || providerOrderId;
    const details = await getMidtransRefundDetails(config, lookup);
    if (!details) return NextResponse.json({ error: "Status provider belum tersedia." }, { status: 503, headers });
    await reconcilePaymentOrRefund(attempt, details, config, "WEBHOOK");
    scheduleRetailEmailDelivery();
    return NextResponse.json({ received: true }, { headers });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Sedang diproses. Ulangi notifikasi." }, { status: 503, headers });
    return NextResponse.json({ error: "Notifikasi belum dapat diproses." }, { status: 503, headers });
  }
}
