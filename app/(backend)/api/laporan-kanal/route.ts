import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { buildLaporanKanal, KANAL_LAPORAN, type KanalLaporan } from "@/lib/laporanKanal";
import { rentangDariQuery } from "@/lib/waktu";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const limit = 5000;

export async function GET(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) {
    auth.response.headers.set("Cache-Control", "private, no-store");
    return auth.response;
  }
  const params = new URL(request.url).searchParams;
  if ([...params.keys()].some(key => !["mulai", "selesai", "channel"].includes(key)))
    return NextResponse.json({ error: "Parameter tidak dikenal." }, { status: 400, headers });
  const range = rentangDariQuery(params.get("mulai"), params.get("selesai"));
  const rawChannel = params.get("channel") || "ALL";
  if (!range || range.selesai.getTime() - range.mulai.getTime() > 366 * 86400000 ||
    !(rawChannel === "ALL" || KANAL_LAPORAN.includes(rawChannel as KanalLaporan)))
    return NextResponse.json({ error: "Rentang atau kanal tidak sah (maksimal 366 hari)." }, { status: 400, headers });
  const channel = rawChannel as KanalLaporan | "ALL";
  const date = { gte: range.mulai, lte: range.selesai };
  const channelWhere = channel === "ALL" ? {} : { channel };
  try {
    const [sales, receipts, refunds] = await Promise.all([
      prisma.transaction.findMany({ where: { tanggal: date, ...channelWhere }, take: limit + 1,
        select: { id: true, tanggal: true, channel: true, total_harga: true, status: true,
          retailCode: true, sourceOrderId: true, retailBreakdown: true,
          items: { select: { productId: true, productName: true, jumlah: true, satuanHarga: true, subtotal: true } },
          sourceOrder: { select: { code: true, itemSubtotal: true, discountGoods: true, packingFee: true,
            shippingFee: true, discountShipping: true, total: true, status: true, paymentHold: true,
            parcels: true, items: { select: { quantity: true,
              work: { select: { preparedQty: true, qcQty: true } } } },
            parcelWorks: { select: { status: true } }, shippingCosts: { select: { actualFee: true } },
            paymentAttempt: { select: { anomalies: { where: { resolvedAt: null }, select: { id: true } },
              refunds: { select: { status: true } } } } } },
        } }),
      prisma.payment.findMany({ where: { tanggal: date, transaction: channelWhere }, take: limit + 1,
        select: { transactionId: true, nominal: true, tanggal: true,
          transaction: { select: { channel: true } } } }),
      channel === "ALL" || channel === "RETAIL" ?
        prisma.retailRefundRequest.findMany({ where: { status: "CONFIRMED", bankConfirmedAt: date },
          take: limit + 1, select: { amount: true, bankConfirmedAt: true } }) :
        Promise.resolve([]),
    ]);
    if ([sales, receipts, refunds].some(rows => rows.length > limit))
      return NextResponse.json({ error: "Terlalu banyak baris. Persempit periode laporan." }, { status: 422, headers });
    return NextResponse.json(buildLaporanKanal({ sales, receipts, refunds, channel,
      mulai: range.mulai, selesai: range.selesai }), { headers });
  } catch (error) {
    console.error("Gagal menghitung laporan kanal", error);
    return NextResponse.json({ error: "Laporan kanal belum dapat dimuat." }, { status: 500, headers });
  }
}
