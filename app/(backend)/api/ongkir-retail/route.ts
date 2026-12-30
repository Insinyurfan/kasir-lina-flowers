import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";
import { MAX_RETAIL_CART_LINES, MAX_RETAIL_PIECES } from "@/lib/retailPackingRule";
import { readRetailShippingDestination } from "@/lib/retailShippingDestination";
import { reserveRetailQuoteBudget, RetailQuoteBudgetError } from "@/lib/retailQuoteBudget";
import { evaluateRetailQuote, loadRetailQuoteSnapshot, planRetailQuote, RetailQuoteServerError } from "@/lib/retailQuoteServer";
import { quoteWithBuyerShippingFee } from "@/lib/retailShippingSurcharge";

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

    const snapshot = await loadRetailQuoteSnapshot(rows);
    if (!snapshot.origin) return NextResponse.json({ status: "NOT_READY", reasons: ["Asal pengiriman default belum diatur."] }, { headers });
    const plan = planRetailQuote(snapshot);
    if (plan.status === "NOT_READY") return NextResponse.json(plan, { headers });
    if (!snapshot.surchargePolicy?.active) return NextResponse.json({ status: "NOT_READY",
      reasons: ["Kebijakan biaya kirim belum disetujui Owner."] }, { headers });
    recordHit(key, rule);
    if (process.env.BITESHIP_API_KEY) await reserveRetailQuoteBudget(getClientIp(request));
    const result = await evaluateRetailQuote(snapshot, destination.value, process.env.BITESHIP_API_KEY);
    if (result.status === "NOT_READY") return NextResponse.json(result, { headers });
    const quote = quoteWithBuyerShippingFee(result.quote, snapshot.surchargePolicy);
    return NextResponse.json({ ...quote, subtotal: snapshot.subtotal }, { headers });
  } catch (error) {
    if (error instanceof QuoteInputError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof RetailQuoteServerError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof RetailQuoteBudgetError) return NextResponse.json({ error: error.message },
      { status: error.status, headers: { ...headers, ...(error.retryAfterSeconds > 0 && { "Retry-After": String(error.retryAfterSeconds) }) } });
    return NextResponse.json({ error: "Ongkir belum dapat diperiksa." }, { status: 500, headers });
  }
}
