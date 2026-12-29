import { prepareBiteshipRateRequest, quoteBiteshipRates } from "./biteshipRateQuote.ts";
import type { RateFetcher, RateInput, RateMode, RateOption, RateResult } from "./biteshipRateQuote.ts";
import { estimateShippingPackages } from "./shippingPackage.ts";
import type { MeasuredLine, PackageDraft } from "./shippingPackage.ts";
import { MAX_RETAIL_PARCELS } from "./retailPackingRule.ts";

export type RetailShippingQuoteInput = Omit<RateInput, "packages"> & {
  lines: MeasuredLine[];
  drafts: PackageDraft[] | null;
  declaredValues?: number[];
};

export type RetailShippingQuoteResult =
  | { status: "NOT_READY"; reasons: string[] }
  | {
    status: "EVALUATED";
    packageVersion: string;
    parcelCount: number;
    checkedAt: string | null;
    regular: RateResult;
    instant: RateResult;
    requiresRecheckBeforeBilling: true;
  };

const checked = (result: RateResult) => result.status === "READY" || result.status === "NO_SERVICE";
const validValue = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 2147483647;

function aggregateMode(mode: RateMode, results: RateResult[]): RateResult {
  if (results.some(result => result.status === "NOT_READY")) {
    return { status: "NOT_READY", reasons: [...new Set(results.flatMap(result => result.status === "NOT_READY" ? result.reasons : []))] };
  }
  if (results.some(result => result.status === "UNAVAILABLE")) return { status: "UNAVAILABLE", mode };
  if (results.some(result => result.status === "NO_SERVICE")) return { status: "NO_SERVICE", mode };
  const ready = results.filter((result): result is Extract<RateResult, { status: "READY" }> => result.status === "READY");
  if (ready.length !== results.length || !ready.length) return { status: "UNAVAILABLE", mode };
  const options: RateOption[] = [];
  let invalidTotal = false;
  for (const first of ready[0].options) {
    let total = 0;
    let present = true;
    for (const part of ready) {
      const matched = part.options.find(option => option.courierCode === first.courierCode && option.serviceCode === first.serviceCode);
      if (!matched) { present = false; break; }
      if (matched.currency !== "IDR" || !Number.isSafeInteger(matched.price) || matched.price < 0 ||
        total > 2147483647 - matched.price) { present = false; invalidTotal = true; break; }
      total += matched.price;
    }
    if (present) options.push({ ...first, price: total, duration: ready.length === 1 ? first.duration : null });
  }
  return options.length ? { status: "READY", mode, options } : { status: invalidTotal ? "UNAVAILABLE" : "NO_SERVICE", mode };
}

/** Compose only server-validated product, package, origin, and destination snapshots. */
export async function quoteRetailShipping(
  input: RetailShippingQuoteInput,
  apiKey: string | undefined,
  fetcher: RateFetcher = fetch,
): Promise<RetailShippingQuoteResult> {
  const packages = estimateShippingPackages(input.lines, input.drafts);
  if (packages.status === "NOT_READY") return packages;
  if (packages.parcels.length > MAX_RETAIL_PARCELS) {
    return { status: "NOT_READY", reasons: ["Jumlah paket melampaui batas penawaran otomatis."] };
  }
  const declaredValues = input.declaredValues ?? (packages.parcels.length === 1 ? [input.declaredValue] : null);
  if (!validValue(input.declaredValue) || !declaredValues || declaredValues.length !== packages.parcels.length ||
    declaredValues.some(value => !validValue(value)) || declaredValues.reduce((sum, value) => sum + value, 0) !== input.declaredValue) {
    return { status: "NOT_READY", reasons: ["Nilai barang per paket belum sah."] };
  }

  const rateInputs: RateInput[] = packages.parcels.map((parcel, index) => ({
    origin: input.origin,
    destination: input.destination,
    packages: { status: "READY", parcels: [parcel], totalPhysicalGrams: parcel.physicalGrams,
      totalPieces: parcel.allocations.reduce((sum, allocation) => sum + allocation.quantity, 0) },
    declaredValue: declaredValues[index],
  }));
  const modeReadiness = (["REGULAR", "INSTANT"] as const).map(mode =>
    rateInputs.map(rateInput => prepareBiteshipRateRequest(rateInput, mode)));
  if (modeReadiness.every(parts => parts.some(part => part.status === "NOT_READY"))) {
    return { status: "NOT_READY", reasons: [...new Set(modeReadiness.flatMap(parts =>
      parts.flatMap(part => part.status === "NOT_READY" ? part.reasons : [])))] };
  }

  const modeResults = await Promise.all((["REGULAR", "INSTANT"] as const).map(async (mode, index) => {
    const readiness = modeReadiness[index];
    if (readiness.some(part => part.status === "NOT_READY")) {
      return { result: { status: "NOT_READY", reasons: [...new Set(readiness.flatMap(part => part.status === "NOT_READY" ? part.reasons : []))] } as RateResult,
        providerChecked: false };
    }
    const results = await Promise.all(rateInputs.map(rateInput => quoteBiteshipRates(rateInput, mode, apiKey, fetcher)));
    return { result: aggregateMode(mode, results), providerChecked: results.some(checked) };
  }));
  const [regular, instant] = modeResults.map(mode => mode.result);
  return {
    status: "EVALUATED",
    packageVersion: packages.parcels.map(parcel => parcel.sourceVersion).join("|"),
    parcelCount: packages.parcels.length,
    checkedAt: modeResults.some(mode => mode.providerChecked) ? new Date().toISOString() : null,
    regular,
    instant,
    requiresRecheckBeforeBilling: true,
  };
}
