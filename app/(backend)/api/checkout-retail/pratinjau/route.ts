import { NextResponse } from "next/server";
import { CheckoutInputError, readCheckoutPreviewRequest } from "@/lib/retailCheckout";
import { CheckoutVoucherConflict, checkoutEnabled, loadCheckoutVoucher, previewRetailCheckout } from "@/lib/retailCheckoutServer";
import { RetailQuoteServerError } from "@/lib/retailQuoteServer";
import { RetailQuoteBudgetError } from "@/lib/retailQuoteBudget";
import { checkRateLimit, getClientIp, recordHit } from "@/lib/rateLimit";

const headers = { "Cache-Control": "no-store" };
const rule = { limit: 6, windowMs: 60_000 };
export async function POST(request: Request) {
  if (!checkoutEnabled()) return NextResponse.json({ error: "Checkout retail belum dibuka." }, { status: 503, headers });
  try {
    if (new URL(request.url).search) throw new CheckoutInputError("Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 20000) throw new CheckoutInputError("Permintaan terlalu besar.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new CheckoutInputError("JSON tidak sah."); }
    const { rows, destination, voucherCode } = readCheckoutPreviewRequest(parsed);
    const ip = getClientIp(request);
    const limit = checkRateLimit(`checkout-preview:${ip}`, rule);
    if (limit.limited) return NextResponse.json({ error: "Terlalu banyak cek checkout." },
      { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } });
    recordHit(`checkout-preview:${ip}`, rule);
    const preview = await previewRetailCheckout(rows, destination, ip);
    if (preview.status === "NOT_READY") return NextResponse.json(preview, { headers });
    const voucher = await loadCheckoutVoucher(voucherCode);
    return NextResponse.json({ status: "READY", itemSubtotal: preview.snapshot.subtotal,
      voucher: voucher ? { code: voucher.code, kind: voucher.kind, amount: voucher.amount } : null,
      packingFee: preview.plan.fee.status === "READY" ? preview.plan.fee.amount : null,
      packingFeePolicyVersion: preview.plan.fee.status === "READY" ? preview.plan.fee.policyVersion : null,
      parcelCount: preview.quote.parcelCount, packageVersion: preview.quote.packageVersion,
      checkedAt: preview.quote.checkedAt, regular: preview.quote.regular, instant: preview.quote.instant,
      requiresRecheckBeforeBilling: true }, { headers });
  } catch (error) {
    if (error instanceof CheckoutInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
    if (error instanceof CheckoutVoucherConflict) return NextResponse.json({ error: error.message }, { status: 409, headers });
    if (error instanceof RetailQuoteServerError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof RetailQuoteBudgetError) return NextResponse.json({ error: error.message },
      { status: error.status, headers: { ...headers, ...(error.retryAfterSeconds > 0 && { "Retry-After": String(error.retryAfterSeconds) }) } });
    return NextResponse.json({ error: "Checkout belum dapat diperiksa." }, { status: 500, headers });
  }
}
