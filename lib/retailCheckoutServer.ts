import { calculateCheckoutComponents, chooseCheckoutRate } from "./retailCheckout";
import type { CheckoutChoice, CheckoutSelection } from "./retailCheckout";
import { loadRetailQuoteSnapshot, planRetailQuote, evaluateRetailQuote } from "./retailQuoteServer";
import { reserveRetailQuoteBudget } from "./retailQuoteBudget";
import type { RetailDestination } from "./retailShippingDestination";

export const checkoutEnabled = () => process.env.RETAIL_CHECKOUT_ENABLED === "true";
export type CheckoutPreviewResult = Awaited<ReturnType<typeof previewRetailCheckout>>;

export async function previewRetailCheckout(rows: CheckoutChoice[], destination: RetailDestination, ip: string) {
  const snapshot = await loadRetailQuoteSnapshot(rows);
  const plan = planRetailQuote(snapshot);
  if (plan.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: plan.reasons };
  if (plan.fee.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: [plan.fee.reason] };
  if (!snapshot.origin) return { status: "NOT_READY" as const, reasons: ["Asal pengiriman default belum diatur."] };
  if (!process.env.BITESHIP_API_KEY) return { status: "NOT_READY" as const, reasons: ["Tarif kurir belum dikonfigurasi."] };
  await reserveRetailQuoteBudget(ip);
  const evaluated = await evaluateRetailQuote(snapshot, destination, process.env.BITESHIP_API_KEY);
  if (evaluated.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: evaluated.reasons };
  if (evaluated.quote.status === "NOT_READY") return { status: "NOT_READY" as const, reasons: evaluated.quote.reasons };
  const quote = evaluated.quote;
  if (quote.regular.status !== "READY" && quote.instant.status !== "READY") {
    return { status: "NOT_READY" as const, reasons: ["Tidak ada layanan kurir yang siap untuk seluruh paket."] };
  }
  return { status: "READY" as const, snapshot, plan, quote };
}

export function checkoutOptionTotal(result: Extract<CheckoutPreviewResult, { status: "READY" }>, selection: CheckoutSelection) {
  const option = chooseCheckoutRate(result.quote, selection);
  if (result.plan.fee.status !== "READY") throw Error("Biaya packing belum siap.");
  return { option, components: calculateCheckoutComponents(result.snapshot.subtotal, result.plan.fee.amount, option.price) };
}
