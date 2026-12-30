import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { enqueueRetailEmail } from "@/lib/retailEmail";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";
import { summarizeShippingCosts } from "@/lib/retailShippingReconciliation";
import { summarizeRetailFulfillment } from "@/lib/retailFulfillment";

const headers = { "Cache-Control": "private, no-store" };
const codePattern = /^LF-[0-9A-F]{12}$/;
class ShipmentError extends Error { constructor(public status: number, message: string) { super(message); } }
const fail = (error: unknown) => {
  if (error instanceof ShipmentError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
    return NextResponse.json({ error: "Resi paket sudah dibuat. Muat ulang." }, { status: 409, headers });
  return NextResponse.json({ error: "Data pengiriman belum dapat disimpan." }, { status: 500, headers });
};
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", "private, no-store");
  return auth;
}
function readLink(value: unknown) {
  if (typeof value !== "string" || value.length > 1000) throw new ShipmentError(400, "Tautan lacak tidak sah.");
  let link: URL;
  try { link = new URL(value); } catch { throw new ShipmentError(400, "Tautan lacak tidak sah."); }
  const host = link.hostname.toLowerCase();
  if (link.protocol !== "https:" || link.username || link.password || link.port ||
    !host.includes(".") || host === "localhost" || host.endsWith(".local") ||
    host.endsWith(".internal") || /^\d+(?:\.\d+){3}$/.test(host) || host.startsWith("["))
    throw new ShipmentError(400, "Gunakan tautan HTTPS kurir dengan domain publik.");
  return link.toString();
}
const orderSelect = { id: true, code: true, status: true, paymentHold: true, parcels: true,
  shippingFee: true, shippingBaseFee: true, shippingSurcharge: true, surchargePolicyVersion: true,
  discountShipping: true, shippingCostRevision: true,
  items: { select: { id: true, productId: true, variantId: true, productName: true, variantName: true,
    quantity: true, fulfillment: true, work: true } },
  parcelWorks: { select: { parcelIndex: true, status: true, version: true } },
  shippingCosts: { orderBy: { parcelIndex: "asc" as const }, include: { events: { orderBy: { createdAt: "desc" as const }, take: 10 } } },
  shippingCostApproval: true, shipments: { orderBy: { parcelIndex: "asc" as const } } } as const;
function present(order: Prisma.OnlineOrderGetPayload<{ select: typeof orderSelect }>) {
  const parcelCount = Array.isArray(order.parcels) ? order.parcels.length : 0;
  return { code: order.code, status: order.status, paymentHold: order.paymentHold, parcelCount,
    shipments: order.shipments, shippingCosts: order.shippingCosts,
    shippingCostRevision: order.shippingCostRevision, shippingCostApproval: order.shippingCostApproval,
    fulfillmentSummary: summarizeRetailFulfillment({ status: order.status, paymentHold: order.paymentHold,
      items: order.items, parcelCount, parcelWorks: order.parcelWorks }),
    shippingSummary: summarizeShippingCosts({ shippingFee: order.shippingFee,
      shippingBaseFee: order.shippingBaseFee, shippingSurcharge: order.shippingSurcharge,
      surchargePolicyVersion: order.surchargePolicyVersion,
      discountShipping: order.discountShipping, parcelCount, revision: order.shippingCostRevision,
      costs: order.shippingCosts, approval: order.shippingCostApproval }) };
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    if (url.searchParams.size === 0) {
      const orders = await prisma.onlineOrder.findMany({ select: orderSelect,
        orderBy: { createdAt: "desc" }, take: 50 });
      return NextResponse.json(orders.map(present), { headers });
    }
    if (url.searchParams.size !== 1 || !code || !codePattern.test(code)) throw new ShipmentError(400, "Kode pesanan tidak sah.");
    const order = await prisma.onlineOrder.findUnique({ where: { code }, select: orderSelect });
    if (!order) throw new ShipmentError(404, "Pesanan tidak ditemukan.");
    return NextResponse.json(present(order), { headers });
  } catch (error) { return fail(error); }
}

export async function PUT(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new ShipmentError(400, "Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 3000) throw new ShipmentError(400, "Permintaan terlalu besar.");
    let input: unknown;
    try { input = JSON.parse(raw); } catch { throw new ShipmentError(400, "JSON tidak sah."); }
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new ShipmentError(400, "Isian tidak sah.");
    const data = input as Record<string, unknown>;
    if (typeof data.code !== "string" || !codePattern.test(data.code) ||
      !Number.isSafeInteger(data.parcelIndex) || (data.parcelIndex as number) < 0 ||
      typeof data.courierName !== "string" || !data.courierName.trim() || data.courierName.length > 100 ||
      typeof data.trackingNumber !== "string" || !/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,79}$/.test(data.trackingNumber) ||
      !(data.expectedVersion === null || Number.isSafeInteger(data.expectedVersion)))
      throw new ShipmentError(400, "Data resi tidak sah.");
    const code = data.code;
    const parcelIndex = data.parcelIndex as number;
    const trackingUrl = readLink(data.trackingUrl);
    const courierName = data.courierName.trim();
    const trackingNumber = data.trackingNumber.trim();
    const expectedVersion = data.expectedVersion as number | null;
    const actor = actorFromUser(auth.user);
    const shipment = await prisma.$transaction(async tx => {
      const reference = await tx.onlineOrder.findUnique({ where: { code }, select: { id: true } });
      if (!reference) throw new ShipmentError(404, "Pesanan tidak ditemukan.");
      await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${reference.id}::uuid FOR UPDATE`;
      const order = await tx.onlineOrder.findUnique({ where: { code }, select: {
        id: true, status: true, paymentHold: true, parcels: true, buyerEmail: true,
        shippingFee: true, shippingBaseFee: true, shippingSurcharge: true,
        surchargePolicyVersion: true, discountShipping: true, shippingCostRevision: true,
        shippingCosts: true, shippingCostApproval: true,
        items: { select: { id: true, productId: true, variantId: true, productName: true,
          variantName: true, quantity: true, fulfillment: true, work: true } },
        parcelWorks: { select: { parcelIndex: true, status: true, version: true } } } });
      if (!order) throw new ShipmentError(404, "Pesanan tidak ditemukan.");
      if (order.status !== "PAID" || order.paymentHold) throw new ShipmentError(409, "Resi memerlukan pembayaran terverifikasi tanpa penahanan.");
      const blocked = await tx.retailRefundRequest.findFirst({ where: {
        paymentAttempt: { onlineOrderId: order.id },
        status: { not: "REJECTED" }, fulfillmentReleasedAt: null,
      }, select: { id: true } });
      if (blocked) throw new ShipmentError(409, "Resi ditahan karena refund memerlukan keputusan operasional Owner.");
      if (!Array.isArray(order.parcels) || parcelIndex >= order.parcels.length) throw new ShipmentError(400, "Nomor paket di luar pesanan.");
      const summary = summarizeShippingCosts({ shippingFee: order.shippingFee,
        shippingBaseFee: order.shippingBaseFee, shippingSurcharge: order.shippingSurcharge,
        surchargePolicyVersion: order.surchargePolicyVersion,
        discountShipping: order.discountShipping, parcelCount: order.parcels.length,
        revision: order.shippingCostRevision, costs: order.shippingCosts,
        approval: order.shippingCostApproval });
      if (!summary.ready) throw new ShipmentError(409, "Rekonsiliasi ongkir belum lengkap atau selisih belum disetujui.");
      const fulfillment = summarizeRetailFulfillment({ status: order.status,
        paymentHold: order.paymentHold, items: order.items,
        parcelCount: order.parcels.length, parcelWorks: order.parcelWorks });
      if (!fulfillment.packedReady) throw new ShipmentError(409, "Seluruh barang harus lolos QC dan seluruh paket dikemas sebelum resi.");
      const before = await tx.onlineOrderShipment.findUnique({ where: {
        onlineOrderId_parcelIndex: { onlineOrderId: order.id, parcelIndex } } });
      if ((before?.version ?? null) !== expectedVersion) throw new ShipmentError(409, "Data paket berubah. Muat ulang.");
      const fields = { courierName, trackingNumber, trackingUrl, updatedById: actor.id, updatedByName: actor.name };
      let saved;
      if (before) {
        const changed = await tx.onlineOrderShipment.updateMany({ where: { id: before.id, version: before.version },
          data: { ...fields, version: { increment: 1 } } });
        if (changed.count !== 1) throw new ShipmentError(409, "Data paket berubah. Muat ulang.");
        saved = await tx.onlineOrderShipment.findUniqueOrThrow({ where: { id: before.id } });
      } else saved = await tx.onlineOrderShipment.create({ data: {
        onlineOrderId: order.id, parcelIndex, ...fields } });
      await tx.activityLog.create({ data: { entity: "Pengiriman Pesanan Online", entityId: order.id,
        action: before ? "UPDATE" : "TAMBAH", title: "Resi retail dicatat",
        description: `Pesanan ${code}, paket ${parcelIndex + 1}`, actorId: actor.id,
        actorName: actor.name, actorRole: actor.role,
        metadata: { code, parcelIndex, courierName, hasTrackingUrl: true, version: saved.version } } });
      await enqueueRetailEmail(tx, { orderId: order.id,
        eventKey: `shipment:${saved.id}:${saved.version}`, kind: "SHIPMENT_RECORDED",
        toEmail: order.buyerEmail, code, parcelIndex });
      return saved;
    });
    scheduleRetailEmailDelivery();
    return NextResponse.json(shipment, { status: expectedVersion === null ? 201 : 200, headers });
  } catch (error) { return fail(error); }
}
