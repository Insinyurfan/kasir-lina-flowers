import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { readiness } from "@/lib/katalogRetail";
import { shopDays } from "@/lib/mtoServer";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";
import { MAX_RETAIL_CART_LINES, MAX_RETAIL_PIECES, planRetailPacking } from "@/lib/retailPackingRule";
import { readRetailShippingDestination } from "@/lib/retailShippingDestination";
import { quoteRetailShipping } from "@/lib/retailShippingQuote";
import { reserveRetailQuoteBudget, RetailQuoteBudgetError } from "@/lib/retailQuoteBudget";
import type { MeasuredLine } from "@/lib/shippingPackage";

const headers = { "Cache-Control": "no-store" };
const rule = { limit: 6, windowMs: 60_000 };
class QuoteInputError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const positive = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= max;
type CartChoice = { productId: number; variantId: number | null; quantity: number };
function readBody(value: unknown): { rows: CartChoice[]; destination: ReturnType<typeof readRetailShippingDestination> & { ok: true } } {
  if (!object(value) || Object.keys(value).some(key => key !== "rows" && key !== "destination") ||
    !Array.isArray(value.rows) || value.rows.length < 1 || value.rows.length > MAX_RETAIL_CART_LINES) {
    throw new QuoteInputError(400, "Keranjang penawaran tidak sah.");
  }
  const rows: CartChoice[] = [];
  const seen = new Set<string>();
  let pieces = 0;
  for (const entry of value.rows) {
    if (!object(entry) || Object.keys(entry).some(key => !["productId", "variantId", "quantity"].includes(key)) ||
      !positive(entry.productId, 2147483647) ||
      !(entry.variantId === null || positive(entry.variantId, 2147483647)) ||
      !positive(entry.quantity, MAX_RETAIL_PIECES)) throw new QuoteInputError(400, "Pilihan keranjang tidak sah.");
    const identity = `${entry.productId}:${entry.variantId ?? "base"}`;
    if (seen.has(identity)) throw new QuoteInputError(400, "Pilihan keranjang ganda.");
    seen.add(identity);
    pieces += entry.quantity;
    if (pieces > MAX_RETAIL_PIECES) throw new QuoteInputError(400, "Jumlah pcs melampaui batas penawaran otomatis.");
    rows.push({ productId: entry.productId, variantId: entry.variantId, quantity: entry.quantity });
  }
  const destination = readRetailShippingDestination(value.destination);
  if (!destination.ok) throw new QuoteInputError(400, destination.errors.join(" "));
  return { rows, destination };
}

export async function POST(request: Request) {
  try {
    if (new URL(request.url).search) throw new QuoteInputError(400, "Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 20_000) throw new QuoteInputError(413, "Permintaan terlalu besar.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new QuoteInputError(400, "JSON tidak sah."); }
    const { rows, destination } = readBody(parsed);
    const key = `retail-quote:${getClientIp(request)}`;
    const limit = checkRateLimit(key, rule);
    if (limit.limited) return NextResponse.json({ error: "Terlalu banyak cek ongkir. Coba lagi sebentar." },
      { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } });

    const productIds = [...new Set(rows.map(row => row.productId))];
    const snapshot = await prisma.$transaction(async tx => {
      const products = await tx.product.findMany({ where: { id: { in: productIds }, retailEnabled: true, isArchived: false },
        include: { category: true, variants: true, retailUnits: true } });
      if (products.length !== productIds.length) throw new QuoteInputError(409, "Keranjang berubah. Tinjau produk kembali.");
      const days = await shopDays(tx);
      const prices = await tx.productPrice.findMany({ where: { productId: { in: productIds }, channel: "RETAIL", unitCode: "pcs" } });
      const origin = await tx.retailShippingOrigin.findFirst({ where: { isDefault: true, active: true } });
      const rules = await tx.retailPackingRule.findMany({ where: { productId: { in: productIds }, active: true } });
      const selections: { line: MeasuredLine; price: number }[] = [];
      let subtotal = 0;
      for (const row of rows) {
        const product = products.find(item => item.id === row.productId)!;
        const option = readiness(product, prices.filter(price => price.productId === row.productId), days)
          .options.find(item => item.variantId === row.variantId);
        if (!option?.buyable || !positive(option.price, 2147483647) ||
          row.quantity > Math.floor((2147483647 - subtotal) / option.price)) {
          throw new QuoteInputError(409, "Harga atau ketersediaan berubah. Tinjau keranjang kembali.");
        }
        subtotal += row.quantity * option.price;
        selections.push({ line: { productId: row.productId, variantId: row.variantId, quantity: row.quantity,
          measurements: option.measurements }, price: option.price });
      }
      return { origin, rules, selections, subtotal };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    if (!snapshot.origin) return NextResponse.json({ status: "NOT_READY", reasons: ["Asal pengiriman default belum diatur."] }, { headers });
    const lines = snapshot.selections.map(item => item.line);
    const packing = planRetailPacking(lines, snapshot.rules);
    if (packing.status === "NOT_READY") return NextResponse.json(packing, { headers });
    const declaredValues = packing.drafts.map(draft => draft.allocations.reduce((sum, allocation) => {
      const selected = snapshot.selections.find(item => item.line.productId === allocation.productId &&
        item.line.variantId === allocation.variantId)!;
      return sum + selected.price * allocation.quantity;
    }, 0));
    recordHit(key, rule);
    if (process.env.BITESHIP_API_KEY) await reserveRetailQuoteBudget(getClientIp(request));
    const quote = await quoteRetailShipping({ lines, drafts: packing.drafts, declaredValues,
      declaredValue: snapshot.subtotal,
      origin: { active: snapshot.origin.active, postalCode: snapshot.origin.postalCode,
        latitude: snapshot.origin.latitude, longitude: snapshot.origin.longitude },
      destination: { postalCode: destination.value.postalCode,
        latitude: destination.value.latitude, longitude: destination.value.longitude } }, process.env.BITESHIP_API_KEY);
    return NextResponse.json({ ...quote, subtotal: snapshot.subtotal }, { headers });
  } catch (error) {
    if (error instanceof QuoteInputError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof RetailQuoteBudgetError) return NextResponse.json({ error: error.message },
      { status: error.status, headers: { ...headers, ...(error.retryAfterSeconds > 0 && { "Retry-After": String(error.retryAfterSeconds) }) } });
    return NextResponse.json({ error: "Ongkir belum dapat diperiksa." }, { status: 500, headers });
  }
}
