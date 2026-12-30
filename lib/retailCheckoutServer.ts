import { calculateCheckoutComponents, chooseCheckoutRate } from "./retailCheckout";
import type { CheckoutChoice, CheckoutSelection } from "./retailCheckout";
import { loadRetailQuoteSnapshot, planRetailQuote, evaluateRetailQuote } from "./retailQuoteServer";
import { reserveRetailQuoteBudget } from "./retailQuoteBudget";
import type { RetailDestination } from "./retailShippingDestination";
import prisma from "./prisma";
import type { Prisma } from "./generated/prisma";
import { voucherDiscount, voucherEligible } from "./retailVoucher";
import { retailEmailCheckoutReady } from "./retailEmail";
import { quoteWithBuyerShippingFee } from "./retailShippingSurcharge";
import { canCreateMidtransPayments, midtransConfig } from "./midtransSnap";

export class CheckoutVoucherConflict extends Error {}
export async function loadCheckoutVoucher(code: string | null, db: typeof prisma | Prisma.TransactionClient = prisma) {
  if (!code) return null;
  const voucher = await db.retailVoucher.findUnique({ where: { code } });
  if (!voucher) throw new CheckoutVoucherConflict("Kode voucher tidak tersedia. Tinjau kembali.");
  const claims = await db.retailVoucherClaim.count({ where: { voucherId: voucher.id,
    status: { in: ["RESERVED", "REDEEMED"] } } });
  if (!voucherEligible(voucher, claims)) throw new CheckoutVoucherConflict("Voucher tidak aktif, di luar periode, atau kuota habis. Tinjau kembali.");
  return voucher;
}

export const checkoutEnabled = () => process.env.RETAIL_CHECKOUT_ENABLED === "true" && retailEmailCheckoutReady() &&
  canCreateMidtransPayments(midtransConfig());
export const retailPublicCutoverEnabled = () => process.env.RETAIL_PUBLIC_CUTOVER_ENABLED === "true" && checkoutEnabled();
export type CheckoutPreviewResult = Awaited<ReturnType<typeof previewRetailCheckout>>;

export async function previewRetailCheckout(rows: CheckoutChoice[], destination: RetailDestination, ip: string) {
  const snapshot = await loadRetailQuoteSnapshot(rows);
  const plan = planRetailQuote(snapshot);
  if (plan.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: plan.reasons };
  if (plan.fee.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: [plan.fee.reason] };
  if (!snapshot.origin) return { status: "NOT_READY" as const, reasons: ["Asal pengiriman default belum diatur."] };
  if (!snapshot.surchargePolicy?.active) return { status: "NOT_READY" as const, reasons: ["Kebijakan biaya kirim belum disetujui Owner."] };
  if (!process.env.BITESHIP_API_KEY) return { status: "NOT_READY" as const, reasons: ["Tarif kurir belum dikonfigurasi."] };
  await reserveRetailQuoteBudget(ip);
  const evaluated = await evaluateRetailQuote(snapshot, destination, process.env.BITESHIP_API_KEY);
  if (evaluated.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: evaluated.reasons };
  if (evaluated.quote.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: evaluated.quote.reasons };
  const baseQuote = evaluated.quote;
  const quote = quoteWithBuyerShippingFee(baseQuote, snapshot.surchargePolicy);
  if (quote.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: quote.reasons };
  if (quote.status !== "EVALUATED" || baseQuote.status !== "EVALUATED") {
    return { status: "NOT_READY" as const, reasons: ["Tarif kurir belum tersedia."] };
  }
  if (quote.regular.status !== "READY" && quote.instant.status !== "READY") {
    return { status: "NOT_READY" as const, reasons: ["Tidak ada layanan kurir yang siap untuk seluruh paket."] };
  }
  return { status: "READY" as const, snapshot, plan, quote, baseQuote };
}

export function checkoutOptionTotal(result: Extract<CheckoutPreviewResult, { status: "READY" }>, selection: CheckoutSelection,
  voucher: { kind: string; amount: number } | null = null) {
  const option = chooseCheckoutRate(result.quote, selection);
  const baseOption = chooseCheckoutRate(result.baseQuote, selection);
  if (result.plan.fee.status !== "READY") throw Error("Biaya packing belum siap.");
  const discount = voucher ? voucherDiscount(voucher as { kind: "GOODS" | "SHIPPING"; amount: number },
    result.snapshot.subtotal, option.price) : { discountGoods: 0, discountShipping: 0 };
  return { option, shippingBaseFee: baseOption.price, shippingSurcharge: option.price - baseOption.price,
    surchargePolicyVersion: result.snapshot.surchargePolicy!.version,
    components: calculateCheckoutComponents(result.snapshot.subtotal, result.plan.fee.amount,
      option.price, discount.discountGoods, discount.discountShipping) };
}
