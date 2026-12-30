import type { RetailShippingQuoteResult } from "./retailShippingQuote.ts";

export type ShippingSurchargePolicy = { active: boolean; percentage: number; version: number };
const MAX = 2147483647;
export function surchargeAmount(base: number, percentage: number): number | null {
  if (!Number.isSafeInteger(base) || base < 0 || base > MAX || !Number.isSafeInteger(percentage) || percentage < 0 || percentage > 1000) return null;
  const surcharge = Math.round(base * percentage / 100);
  return Number.isSafeInteger(surcharge) && surcharge <= MAX - base ? surcharge : null;
}

export function quoteWithBuyerShippingFee(quote: RetailShippingQuoteResult, policy: ShippingSurchargePolicy | null): RetailShippingQuoteResult {
  if (!policy?.active || !Number.isSafeInteger(policy.version) || policy.version < 0 || surchargeAmount(1, policy.percentage) === null) {
    return { status: "NOT_READY", reasons: ["Kebijakan biaya kirim belum disetujui Owner."] };
  }
  if (quote.status !== "EVALUATED") return quote;
  const adjust = (result: typeof quote.regular): typeof quote.regular => {
    if (result.status !== "READY") return result;
    const options = result.options.flatMap((option) => {
      if (option.price < 1) return [];
      const extra = surchargeAmount(option.price, policy.percentage);
      return extra === null ? [] : [{ ...option, price: option.price + extra }];
    });
    return options.length ? { ...result, options } : { status: "UNAVAILABLE", mode: result.mode };
  };
  return { ...quote, regular: adjust(quote.regular), instant: adjust(quote.instant) };
}
