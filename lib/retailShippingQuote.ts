import { prepareBiteshipRateRequest, quoteBiteshipRates } from "./biteshipRateQuote.ts";
import type { RateFetcher, RateInput, RateResult } from "./biteshipRateQuote.ts";
import { estimateShippingPackages } from "./shippingPackage.ts";
import type { MeasuredLine, PackageDraft } from "./shippingPackage.ts";

export type RetailShippingQuoteInput = Omit<RateInput, "packages"> & {
  lines: MeasuredLine[];
  drafts: PackageDraft[] | null;
};

export type RetailShippingQuoteResult =
  | { status: "NOT_READY"; reasons: string[] }
  | {
    status: "EVALUATED";
    packageVersion: string;
    checkedAt: string | null;
    regular: RateResult;
    instant: RateResult;
    requiresRecheckBeforeBilling: true;
  };

const checked = (result: RateResult) => result.status === "READY" || result.status === "NO_SERVICE";

/** Compose only server-validated product, package, origin, and destination snapshots. */
export async function quoteRetailShipping(
  input: RetailShippingQuoteInput,
  apiKey: string | undefined,
  fetcher: RateFetcher = fetch,
): Promise<RetailShippingQuoteResult> {
  const packages = estimateShippingPackages(input.lines, input.drafts);
  if (packages.status === "NOT_READY") return packages;

  const rateInput: RateInput = {
    origin: input.origin,
    destination: input.destination,
    packages,
    declaredValue: input.declaredValue,
  };
  const regularReady = prepareBiteshipRateRequest(rateInput, "REGULAR");
  const instantReady = prepareBiteshipRateRequest(rateInput, "INSTANT");
  if (regularReady.status === "NOT_READY" && instantReady.status === "NOT_READY") {
    return { status: "NOT_READY", reasons: [...new Set([...regularReady.reasons, ...instantReady.reasons])] };
  }

  const [regular, instant] = await Promise.all([
    regularReady.status === "READY" ? quoteBiteshipRates(rateInput, "REGULAR", apiKey, fetcher) : regularReady,
    instantReady.status === "READY" ? quoteBiteshipRates(rateInput, "INSTANT", apiKey, fetcher) : instantReady,
  ]);
  return {
    status: "EVALUATED",
    packageVersion: packages.parcels[0].sourceVersion,
    checkedAt: checked(regular) || checked(instant) ? new Date().toISOString() : null,
    regular,
    instant,
    requiresRecheckBeforeBilling: true,
  };
}
