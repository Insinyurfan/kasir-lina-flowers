import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { CheckoutInputError, readCheckoutRequest, sameCheckoutComponents } from "@/lib/retailCheckout";
import { CheckoutVoucherConflict, checkoutEnabled, checkoutOptionTotal, loadCheckoutVoucher, previewRetailCheckout } from "@/lib/retailCheckoutServer";
import { retailQuoteSnapshotFingerprint, RetailQuoteServerError, loadRetailQuoteSnapshot } from "@/lib/retailQuoteServer";
import { RetailQuoteBudgetError } from "@/lib/retailQuoteBudget";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";
import { enqueueRetailEmail } from "@/lib/retailEmail";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "no-store" };
const rule = { limit: 6, windowMs: 60_000 };
class CheckoutConflict extends Error {}
const asJson = (value: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const hmac = (secret: string, value: string) => createHmac("sha256", secret).update(value).digest("hex");
const accessHash = (token: string) => createHash("sha256").update(token).digest("hex");
const repeatResult = (order: { id: string; code: string; status: string; guestAccessHash: string;
  guestAccessExpiresAt: Date }, tokenFor: (id: string) => string) => {
  const token = tokenFor(order.id);
  return { code: order.code, status: order.status,
    ...(order.guestAccessExpiresAt > new Date() && order.guestAccessHash === accessHash(token) ? { guestToken: token } : {}) };
};

export async function POST(request: Request) {
  if (!checkoutEnabled()) return NextResponse.json({ error: "Checkout retail belum dibuka." }, { status: 503, headers });
  try {
    if (new URL(request.url).search) throw new CheckoutInputError("Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 25000) throw new CheckoutInputError("Permintaan terlalu besar.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new CheckoutInputError("JSON tidak sah."); }
    const input = readCheckoutRequest(parsed);
    const secret = process.env.SESSION_SECRET?.trim();
    if (!secret || secret.length < 16) return NextResponse.json({ error: "Checkout belum dikonfigurasi." }, { status: 503, headers });
    const idempotencyHash = hmac(secret, `retail-checkout-key:${input.idempotencyKey}`);
    const { idempotencyKey: _key, ...intent } = input;
    void _key;
    const requestHash = hmac(secret, `retail-checkout-intent:${JSON.stringify(intent)}`);
    const tokenFor = (id: string) => hmac(secret, `retail-guest-access:${id}:${input.idempotencyKey}`);
    const existing = await prisma.onlineOrder.findUnique({ where: { idempotencyHash }, select: { id: true,
      code: true, status: true, requestHash: true, guestAccessHash: true, guestAccessExpiresAt: true } });
    if (existing) {
      if (existing.requestHash !== requestHash) throw new CheckoutConflict("Kunci checkout sudah digunakan untuk isi berbeda.");
      return NextResponse.json(repeatResult(existing, tokenFor), { headers });
    }
    const ip = getClientIp(request);
    const limit = checkRateLimit(`checkout-order:${ip}`, rule);
    if (limit.limited) return NextResponse.json({ error: "Terlalu banyak percobaan checkout." },
      { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } });
    recordHit(`checkout-order:${ip}`, rule);
    const preview = await previewRetailCheckout(input.rows, input.destination, ip);
    if (preview.status === "NOT_READY") return NextResponse.json(preview, { status: 409, headers });
    const voucher = await loadCheckoutVoucher(input.voucherCode);
    let selected;
    try { selected = checkoutOptionTotal(preview, input.selection, voucher); }
    catch { return NextResponse.json({ error: "Layanan berubah. Periksa ongkir kembali." }, { status: 409, headers }); }
    if (!sameCheckoutComponents(selected.components, input.accepted)) {
      return NextResponse.json({ error: "Rincian tagihan berubah. Tinjau dan setujui kembali.",
        current: selected.components }, { status: 409, headers });
    }
    const id = randomUUID();
    const code = `LF-${randomBytes(6).toString("hex").toUpperCase()}`;
    const guestToken = tokenFor(id);
    const guestAccessHash = accessHash(guestToken);
    const guestAccessExpiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
    try {
      const order = await prisma.$transaction(async tx => {
        const latest = await loadRetailQuoteSnapshot(input.rows, tx);
        if (retailQuoteSnapshotFingerprint(latest) !== retailQuoteSnapshotFingerprint(preview.snapshot)) {
          throw new CheckoutConflict("Katalog atau kebijakan berubah. Tinjau kembali.");
        }
        const origin = latest.origin!;
        if (preview.plan.status !== "READY" || preview.plan.fee.status !== "READY") throw new CheckoutConflict("Paket berubah.");
        if (voucher) {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(69817511, ${voucher.id}::integer)::text AS locked`;
          const currentVoucher = await loadCheckoutVoucher(voucher.code, tx);
          if (!currentVoucher || currentVoucher.id !== voucher.id || currentVoucher.version !== voucher.version)
            throw new CheckoutConflict("Voucher berubah. Tinjau kembali.");
        }
        const created = await tx.onlineOrder.create({ data: {
          id, code, idempotencyHash, requestHash, guestAccessHash, guestAccessExpiresAt, status: "WAITING_PAYMENT",
          buyerEmail: input.buyerEmail, buyerFirstName: input.buyerFirstName, buyerLastName: input.buyerLastName,
          billingAddress: asJson(input.billing), destination: asJson(input.destination), origin: asJson({
            id: origin.id, name: origin.name, contactName: origin.contactName, phone: origin.phone,
            address: origin.address, province: origin.province, city: origin.city,
            district: origin.district, postalCode: origin.postalCode,
            latitude: origin.latitude, longitude: origin.longitude, version: origin.version }),
          service: asJson({ mode: input.selection.mode, ...selected.option, checkedAt: preview.quote.checkedAt }),
          parcels: asJson(preview.plan.packing.estimate.parcels),
          packageVersion: preview.quote.packageVersion,
          packingFeePolicyVersion: preview.plan.fee.policyVersion,
          ...selected.components,
          shippingBaseFee: selected.shippingBaseFee,
          shippingSurcharge: selected.shippingSurcharge,
          surchargePolicyVersion: selected.surchargePolicyVersion,
          ...(voucher && { voucherCode: voucher.code, voucherKind: voucher.kind,
            voucherAmount: voucher.amount, voucherVersion: voucher.version,
            voucherClaim: { create: { voucherId: voucher.id, status: "RESERVED",
              discount: selected.components.discountGoods + selected.components.discountShipping,
              reservedUntil: new Date(Date.now() + 30 * 60 * 1000) } } }),
          items: { create: latest.selections.map(item => ({ productId: item.line.productId,
            variantId: item.line.variantId, productName: item.name, variantName: item.variantName,
            quantity: item.line.quantity, unitPrice: item.price, subtotal: item.line.quantity * item.price,
            fulfillment: item.fulfillment, mtoStatus: item.mtoStatus, mtoMin: item.mtoMin, mtoMax: item.mtoMax,
            measurements: asJson(item.line.measurements) })) },
          history: { create: { fromStatus: null, toStatus: "WAITING_PAYMENT", actor: "SYSTEM",
            reason: "Checkout tamu dibuat" } },
        }, select: { code: true, status: true } });
        await enqueueRetailEmail(tx, { orderId: id, eventKey: `order:${id}:created`,
          kind: "ORDER_CREATED", toEmail: input.buyerEmail, code,
          proof: guestToken, proofHash: guestAccessHash });
        return created;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      scheduleRetailEmailDelivery();
      return NextResponse.json({ ...order, guestToken }, { status: 201, headers });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
        const winner = await prisma.onlineOrder.findUnique({ where: { idempotencyHash }, select: { id: true,
          code: true, status: true, requestHash: true, guestAccessHash: true, guestAccessExpiresAt: true } });
        if (winner && winner.requestHash === requestHash) return NextResponse.json(repeatResult(winner, tokenFor), { headers });
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof CheckoutInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
    if (error instanceof CheckoutConflict) return NextResponse.json({ error: error.message }, { status: 409, headers });
    if (error instanceof CheckoutVoucherConflict) return NextResponse.json({ error: error.message }, { status: 409, headers });
    if (error instanceof RetailQuoteServerError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof RetailQuoteBudgetError) return NextResponse.json({ error: error.message },
      { status: error.status, headers: { ...headers, ...(error.retryAfterSeconds > 0 && { "Retry-After": String(error.retryAfterSeconds) }) } });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json({ error: "Checkout berubah. Coba kembali." }, { status: 409, headers });
    }
    return NextResponse.json({ error: "Pesanan belum dapat dibuat." }, { status: 500, headers });
  }
}
