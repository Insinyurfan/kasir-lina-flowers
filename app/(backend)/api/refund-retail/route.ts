import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { RetailRefundBalanceError } from "@/lib/retailRefundBalance";
import { createRefundRequest, decideRefund, RetailRefundError } from "@/lib/retailRefundService";

const headers = { "Cache-Control": "private, no-store" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const codePattern = /^LF-[0-9A-F]{12}$/;
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const errorResponse = (error: unknown) => {
  if (error instanceof RetailRefundError) return NextResponse.json({ error: error.message },
    { status: error.statusCode, headers });
  if (error instanceof RetailRefundBalanceError) return NextResponse.json({ error: error.message },
    { status: 409, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code))
    return NextResponse.json({ error: "Permintaan berubah. Muat ulang." }, { status: 409, headers });
  return NextResponse.json({ error: "Refund belum dapat dikelola." }, { status: 500, headers });
};
async function auth(request: Request, ownerOnly = false) {
  const result = await requireRole(request, ownerOnly ? ["Owner"] : ["Owner", "Admin"]);
  if (!result.ok) result.response.headers.set("Cache-Control", "private, no-store");
  return result;
}
async function body(request: Request) {
  const raw = await request.text();
  if (raw.length > 3000) throw new RetailRefundError(400, "Permintaan terlalu besar.");
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new RetailRefundError(400, "JSON tidak sah."); }
  if (!object(value)) throw new RetailRefundError(400, "Permintaan tidak sah.");
  return value;
}

export async function GET(request: Request) {
  const result = await auth(request);
  if (!result.ok) return result.response;
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const items = await prisma.retailRefundRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100,
      include: { paymentAttempt: { include: { order: { select: { code: true, status: true,
        paymentHold: true, total: true, itemSubtotal: true, discountGoods: true,
        packingFee: true, shippingFee: true, discountShipping: true,
        shipments: { select: { id: true } } } } } } } });
    return NextResponse.json(items.map(item => ({ id: item.id, orderCode: item.paymentAttempt.order.code,
      orderStatus: item.paymentAttempt.order.status, paymentHold: item.paymentAttempt.order.paymentHold,
      shipped: item.paymentAttempt.order.shipments.length > 0, status: item.status, version: item.version,
      maximum: { amountGoods: item.paymentAttempt.order.itemSubtotal - item.paymentAttempt.order.discountGoods,
        amountPacking: item.paymentAttempt.order.packingFee,
        amountShipping: item.paymentAttempt.order.shippingFee - item.paymentAttempt.order.discountShipping },
      reason: item.reason, decisionReason: item.decisionReason, amount: item.amount,
      amountGoods: item.amountGoods, amountPacking: item.amountPacking, amountShipping: item.amountShipping,
      requestedByName: item.requestedByName, decidedByName: item.decidedByName,
      createdAt: item.createdAt, bankConfirmedAt: item.bankConfirmedAt,
      fulfillmentReleasedAt: item.fulfillmentReleasedAt })), { headers });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  const result = await auth(request);
  if (!result.ok) return result.response;
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const input = await body(request);
    if (Object.keys(input).some(key => !["id", "code", "reason"].includes(key)) ||
      typeof input.id !== "string" || !uuid.test(input.id) ||
      typeof input.code !== "string" || !codePattern.test(input.code) || !text(input.reason, 500))
      throw new RetailRefundError(400, "Data permintaan tidak sah.");
    const created = await createRefundRequest(input.id, input.code, input.reason.trim(), result.user);
    return NextResponse.json({ id: created.id, status: created.status, version: created.version },
      { status: 201, headers });
  } catch (error) { return errorResponse(error); }
}

export async function PATCH(request: Request) {
  const result = await auth(request, true);
  if (!result.ok) return result.response;
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const input = await body(request);
    if (Object.keys(input).some(key => !["id", "expectedVersion", "decision", "decisionReason",
      "amountGoods", "amountPacking", "amountShipping", "shipmentReviewed"].includes(key)) ||
      typeof input.id !== "string" || !uuid.test(input.id) ||
      !Number.isSafeInteger(input.expectedVersion) || Number(input.expectedVersion) < 0 ||
      !["APPROVE", "REJECT"].includes(String(input.decision)) || !text(input.decisionReason, 500) ||
      ![input.amountGoods, input.amountPacking, input.amountShipping].every(value =>
        Number.isSafeInteger(value) && Number(value) >= 0) || typeof input.shipmentReviewed !== "boolean")
      throw new RetailRefundError(400, "Keputusan tidak sah.");
    const changed = await decideRefund({ id: input.id, expectedVersion: Number(input.expectedVersion),
      decision: input.decision as "APPROVE" | "REJECT", decisionReason: input.decisionReason.trim(),
      parts: { amountGoods: Number(input.amountGoods), amountPacking: Number(input.amountPacking),
        amountShipping: Number(input.amountShipping) }, shipmentReviewed: input.shipmentReviewed }, result.user);
    return NextResponse.json({ id: changed.id, status: changed.status, version: changed.version,
      amount: changed.amount }, { headers });
  } catch (error) { return errorResponse(error); }
}
