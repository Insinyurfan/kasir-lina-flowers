import type { Measurements } from "./katalogRetail";

export type PackageIdentity = { productId: number; variantId: number | null };
export type MeasuredLine = PackageIdentity & { quantity: number; measurements: Measurements };
export type PackageAllocation = PackageIdentity & { quantity: number };
export type PackageDraft = {
  source: "OWNER_MEASURED" | "RULE" | "PROFILE";
  sourceVersion: string;
  tareGrams: number;
  totalGrams?: number; // PROFILE: berat konservatif seluruh paket, termasuk isi.
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  allocations: PackageAllocation[];
};
export type EstimatedParcel = Omit<PackageDraft, "allocations"> & {
  allocations: PackageAllocation[];
  contentGrams: number | null;
  physicalGrams: number;
  outerVolumeCm3: number;
};
export type PackageEstimate =
  | { status: "NOT_READY"; reasons: string[] }
  | { status: "READY"; parcels: EstimatedParcel[]; totalPhysicalGrams: number; totalPieces: number };

const MAX_PACKAGE_GRAMS = 2_147_483_647;
const MAX_DIMENSION_MM = 1_000_000;
const positive = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= max;
const nonnegative = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max;
const key = ({ productId, variantId }: PackageIdentity) => `${productId}:${variantId ?? "base"}`;
const notReady = (...reasons: string[]): PackageEstimate => ({ status: "NOT_READY", reasons });

export function effectiveShippingMeasurements(parent: Measurements, variant: Measurements | null): Measurements {
  const selected = variant?.weightGrams == null ? parent : variant;
  return { weightGrams: selected.weightGrams, lengthMm: selected.lengthMm, widthMm: selected.widthMm, heightMm: selected.heightMm };
}

type CompleteMeasurements = { [K in keyof Measurements]: number };
function measured(value: Measurements): value is CompleteMeasurements {
  return positive(value.weightGrams, 10_000_000) && positive(value.lengthMm, MAX_DIMENSION_MM) &&
    positive(value.widthMm, MAX_DIMENSION_MM) && positive(value.heightMm, MAX_DIMENSION_MM);
}

export function estimateShippingPackages(lines: MeasuredLine[], drafts: PackageDraft[] | null): PackageEstimate {
  if (!Array.isArray(lines) || lines.length === 0) return notReady("Keranjang retail belum berisi pilihan yang sah.");

  const source = new Map<string, MeasuredLine>();
  let totalPieces = 0;
  for (const line of lines) {
    if (!line || !positive(line.productId, MAX_PACKAGE_GRAMS) ||
      !(line.variantId === null || positive(line.variantId, MAX_PACKAGE_GRAMS)) ||
      !positive(line.quantity, MAX_PACKAGE_GRAMS) || source.has(key(line))) {
      return notReady("Identitas pilihan atau jumlah pcs tidak sah atau ganda.");
    }
    source.set(key(line), line);
    if (totalPieces > MAX_PACKAGE_GRAMS - line.quantity) return notReady("Total pcs melampaui batas hitung aman.");
    totalPieces += line.quantity;
  }
  if (!Array.isArray(drafts) || drafts.length === 0) return notReady("Rencana kemasan terukur belum tersedia.");

  const assigned = new Map<string, number>();
  const parcels: EstimatedParcel[] = [];
  let totalPhysicalGrams = 0;
  for (const draft of drafts) {
    if (!draft || !["OWNER_MEASURED", "RULE", "PROFILE"].includes(draft.source) ||
      typeof draft.sourceVersion !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/.test(draft.sourceVersion) ||
      !nonnegative(draft.tareGrams, MAX_PACKAGE_GRAMS) || !positive(draft.lengthMm, MAX_DIMENSION_MM) ||
      !positive(draft.widthMm, MAX_DIMENSION_MM) || !positive(draft.heightMm, MAX_DIMENSION_MM) ||
      (draft.source === "PROFILE" && !positive(draft.totalGrams, MAX_PACKAGE_GRAMS)) ||
      (draft.source !== "PROFILE" && draft.totalGrams !== undefined) ||
      !Array.isArray(draft.allocations) || draft.allocations.length === 0) {
      return notReady("Sumber, versi, berat kemasan, ukuran luar, atau isi paket belum sah.");
    }
    const inParcel = new Set<string>();
    let contentGrams = 0;
    let contentUnknown = false;
    for (const allocation of draft.allocations) {
      if (!allocation || !positive(allocation.productId, MAX_PACKAGE_GRAMS) ||
        !(allocation.variantId === null || positive(allocation.variantId, MAX_PACKAGE_GRAMS)) ||
        !positive(allocation.quantity, MAX_PACKAGE_GRAMS)) return notReady("Alokasi pilihan atau jumlah pcs tidak sah.");
      const identity = key(allocation);
      const item = source.get(identity);
      if (!item || inParcel.has(identity)) return notReady("Alokasi memuat pilihan asing atau ganda dalam satu paket.");
      inParcel.add(identity);
      const previous = assigned.get(identity) ?? 0;
      if (previous > item.quantity - allocation.quantity) return notReady("Alokasi pilihan melebihi jumlah di keranjang.");
      assigned.set(identity, previous + allocation.quantity);
      // Nilai item sudah diverifikasi pada lintasan pertama.
      if (!measured(item.measurements)) {
        if (draft.source !== "PROFILE") return notReady(`Berat atau dimensi per pcs belum sah untuk pilihan: ${identity}.`);
        contentUnknown = true;
        continue;
      }
      const weight = item.measurements.weightGrams;
      if (allocation.quantity > Math.floor((MAX_PACKAGE_GRAMS - contentGrams) / weight)) {
        return notReady("Berat isi paket melampaui batas hitung aman.");
      }
      contentGrams += allocation.quantity * weight;
    }
    if (draft.tareGrams > MAX_PACKAGE_GRAMS - contentGrams) return notReady("Berat paket melampaui batas hitung aman.");
    const physicalGrams = draft.source === "PROFILE" ? draft.totalGrams! : contentGrams + draft.tareGrams;
    if (draft.source === "PROFILE" && physicalGrams < contentGrams) return notReady("Berat profil paket lebih kecil dari berat isi terukur.");
    if (physicalGrams > MAX_PACKAGE_GRAMS - totalPhysicalGrams) return notReady("Total berat paket melampaui batas hitung aman.");
    totalPhysicalGrams += physicalGrams;
    const outerVolumeCm3 = (draft.lengthMm / 10) * (draft.widthMm / 10) * (draft.heightMm / 10);
    if (!Number.isFinite(outerVolumeCm3) || outerVolumeCm3 > Number.MAX_SAFE_INTEGER) {
      return notReady("Volume luar paket melampaui batas hitung aman.");
    }
    parcels.push({ ...draft, allocations: draft.allocations.map(allocation => ({ ...allocation })),
      contentGrams: contentUnknown ? null : contentGrams, physicalGrams, outerVolumeCm3 });
  }
  for (const [identity, item] of source) {
    if (assigned.get(identity) !== item.quantity) return notReady(`Alokasi belum lengkap untuk pilihan ${identity}.`);
  }
  return { status: "READY", parcels, totalPhysicalGrams, totalPieces };
}
