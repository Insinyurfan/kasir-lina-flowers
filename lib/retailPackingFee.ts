export type RetailPackingFeeTier = { upToPieces: number | null; fee: number };
export type RetailPackingFeePolicy = { id: 1; version: number; active: boolean;
  basis: "ORDER" | "PARCEL"; maxOrderFee: number; tiers: RetailPackingFeeTier[] };
export type RetailPackingFeeInput = Omit<RetailPackingFeePolicy, "id" | "version"> & { expectedVersion: number | null };

export class PackingFeeInputError extends Error {}
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;

export function readRetailPackingFeeInput(value: unknown): RetailPackingFeeInput {
  if (!record(value) || Object.keys(value).some(key =>
    !["expectedVersion", "active", "basis", "maxOrderFee", "tiers"].includes(key)) ||
    !(value.expectedVersion === null || integer(value.expectedVersion, 0, 2147483646)) ||
    typeof value.active !== "boolean" ||
    (value.basis !== "ORDER" && value.basis !== "PARCEL") ||
    !integer(value.maxOrderFee, 2000, 10000) || !Array.isArray(value.tiers) ||
    value.tiers.length < 1 || value.tiers.length > 30) {
    throw new PackingFeeInputError("Kebijakan biaya packing belum sah.");
  }
  let previous = 0;
  const tiers: RetailPackingFeeTier[] = [];
  for (let index = 0; index < value.tiers.length; index++) {
    const tier: unknown = value.tiers[index];
    if (!record(tier) || Object.keys(tier).some(key => key !== "upToPieces" && key !== "fee") ||
      !integer(tier.fee, 2000, 10000) ||
      !(tier.upToPieces === null && index === value.tiers.length - 1 ||
        integer(tier.upToPieces, previous + 1, 1000000) && index < value.tiers.length - 1)) {
      throw new PackingFeeInputError(`Tingkat biaya packing ke-${index + 1} belum sah.`);
    }
    tiers.push({ upToPieces: tier.upToPieces as number | null, fee: tier.fee });
    if (tier.upToPieces !== null) previous = tier.upToPieces as number;
  }
  return { expectedVersion: value.expectedVersion, active: value.active, basis: value.basis,
    maxOrderFee: value.maxOrderFee, tiers };
}

export type RetailPackingFeeResult =
  | { status: "NOT_READY"; reason: string }
  | { status: "READY"; amount: number; policyVersion: number; basis: "ORDER" | "PARCEL" };

/** Parcels carry measured, server-planned quantities; no client fee is accepted. */
export function calculateRetailPackingFee(policy: RetailPackingFeePolicy | null,
  parcelPieces: number[]): RetailPackingFeeResult {
  if (!policy || !policy.active) return { status: "NOT_READY", reason: "Biaya packing belum diatur Owner." };
  try { readRetailPackingFeeInput({ expectedVersion: policy.version, active: policy.active,
    basis: policy.basis, maxOrderFee: policy.maxOrderFee, tiers: policy.tiers }); }
  catch { return { status: "NOT_READY", reason: "Kebijakan biaya packing belum sah." }; }
  if (!integer(policy.version, 0, 2147483646) || !Array.isArray(parcelPieces) ||
    parcelPieces.length < 1 || parcelPieces.length > 12 ||
    parcelPieces.some(pieces => !integer(pieces, 1, 10000)) ||
    parcelPieces.reduce((sum, pieces) => sum + pieces, 0) > 10000) {
    return { status: "NOT_READY", reason: "Jumlah paket belum sah." };
  }
  const feeFor = (pieces: number) => policy.tiers.find(tier => tier.upToPieces === null || pieces <= tier.upToPieces)!.fee;
  const total = policy.basis === "ORDER" ? feeFor(parcelPieces.reduce((sum, pieces) => sum + pieces, 0)) :
    parcelPieces.reduce((sum, pieces) => sum + feeFor(pieces), 0);
  return { status: "READY", amount: Math.min(total, policy.maxOrderFee),
    policyVersion: policy.version, basis: policy.basis };
}
