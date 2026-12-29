import { estimateShippingPackages } from "./shippingPackage.ts";
import type { MeasuredLine, PackageDraft, PackageEstimate } from "./shippingPackage.ts";

export const MAX_RETAIL_PARCELS = 12;
export const MAX_RETAIL_CART_LINES = 24;
export const MAX_RETAIL_PIECES = 10000;

export type RetailPackingRule = {
  id: number;
  productId: number;
  variantId: number | null;
  maxPieces: number;
  tareGrams: number;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  active: boolean;
  version: number;
};

export type RetailPackingRuleInput = Omit<RetailPackingRule, "id" | "version"> & { id?: number; version?: number };

export class PackingRuleInputError extends Error {
  constructor(message: string) { super(message); }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const fields = new Set(["id", "version", "productId", "variantId", "maxPieces", "tareGrams",
  "lengthMm", "widthMm", "heightMm", "active"]);

export function readRetailPackingRuleInput(input: unknown, mode: "create" | "update"): RetailPackingRuleInput {
  if (!object(input) || Object.keys(input).some(key => !fields.has(key))) {
    throw new PackingRuleInputError("Kolom aturan kemasan tidak sah.");
  }
  if (mode === "create" && ("id" in input || "version" in input)) {
    throw new PackingRuleInputError("ID dan versi belum boleh diisi.");
  }
  if (mode === "update" && (!integer(input.id, 1, 2147483647) || !integer(input.version, 0, 2147483647))) {
    throw new PackingRuleInputError("ID atau versi aturan tidak sah.");
  }
  if (!integer(input.productId, 1, 2147483647) ||
    !(input.variantId === null || integer(input.variantId, 1, 2147483647)) ||
    !integer(input.maxPieces, 1, 100000) || !integer(input.tareGrams, 0, 2147483647) ||
    !integer(input.lengthMm, 1, 1000000) || !integer(input.widthMm, 1, 1000000) ||
    !integer(input.heightMm, 1, 1000000) || typeof input.active !== "boolean") {
    throw new PackingRuleInputError("Produk, kapasitas atau hasil ukur kemasan belum sah.");
  }
  return {
    ...(mode === "update" ? { id: input.id as number, version: input.version as number } : {}),
    productId: input.productId,
    variantId: input.variantId,
    maxPieces: input.maxPieces,
    tareGrams: input.tareGrams,
    lengthMm: input.lengthMm,
    widthMm: input.widthMm,
    heightMm: input.heightMm,
    active: input.active,
  };
}

export type PackingPlan =
  | { status: "NOT_READY"; reasons: string[] }
  | { status: "READY"; drafts: PackageDraft[]; estimate: Extract<PackageEstimate, { status: "READY" }> };

const key = (productId: number, variantId: number | null) => `${productId}:${variantId ?? "base"}`;
const fits = (line: MeasuredLine, rule: RetailPackingRule) => {
  const unit = [line.measurements.lengthMm, line.measurements.widthMm, line.measurements.heightMm];
  if (unit.some(value => value === null || !Number.isSafeInteger(value) || value <= 0)) return false;
  const outer = [rule.lengthMm, rule.widthMm, rule.heightMm];
  unit.sort((a, b) => (b ?? 0) - (a ?? 0));
  outer.sort((a, b) => b - a);
  return unit.every((value, index) => (value as number) <= outer[index]);
};

export function planRetailPacking(lines: MeasuredLine[], rules: RetailPackingRule[]): PackingPlan {
  if (!Array.isArray(lines) || !lines.length || lines.length > MAX_RETAIL_CART_LINES || !Array.isArray(rules)) {
    return { status: "NOT_READY", reasons: ["Keranjang atau aturan kemasan belum sah."] };
  }
  const drafts: PackageDraft[] = [];
  const reasons: string[] = [];
  const seen = new Set<string>();
  let pieces = 0;
  for (const line of lines) {
    if (!line || !Number.isSafeInteger(line.productId) || line.productId <= 0 ||
      !(line.variantId === null || Number.isSafeInteger(line.variantId) && line.variantId > 0) ||
      !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_RETAIL_PIECES ||
      seen.has(key(line.productId, line.variantId))) {
      return { status: "NOT_READY", reasons: ["Pilihan atau jumlah di keranjang tidak sah."] };
    }
    seen.add(key(line.productId, line.variantId));
    pieces += line.quantity;
    if (pieces > MAX_RETAIL_PIECES) return { status: "NOT_READY", reasons: ["Jumlah pcs melampaui batas penawaran otomatis."] };
    const rule = rules.find(row => row.active && row.productId === line.productId && row.variantId === line.variantId) ??
      rules.find(row => row.active && row.productId === line.productId && row.variantId === null);
    if (!rule || !integer(rule.id, 1, 2147483647) || !integer(rule.version, 0, 2147483647) ||
      !integer(rule.maxPieces, 1, 100000) || !integer(rule.tareGrams, 0, 2147483647) ||
      ![rule.lengthMm, rule.widthMm, rule.heightMm].every(value => integer(value, 1, 1000000))) {
      reasons.push(`Aturan kemasan belum tersedia untuk pilihan ${key(line.productId, line.variantId)}.`);
      continue;
    }
    if (!fits(line, rule)) {
      reasons.push(`Ukuran pilihan ${key(line.productId, line.variantId)} melebihi kemasan terukur.`);
      continue;
    }
    for (let remaining = line.quantity; remaining > 0;) {
      const quantity = Math.min(remaining, rule.maxPieces);
      drafts.push({ source: "RULE", sourceVersion: `rule-${rule.id}-v${rule.version}`,
        tareGrams: rule.tareGrams, lengthMm: rule.lengthMm, widthMm: rule.widthMm, heightMm: rule.heightMm,
        allocations: [{ productId: line.productId, variantId: line.variantId, quantity }] });
      if (drafts.length > MAX_RETAIL_PARCELS) {
        return { status: "NOT_READY", reasons: ["Jumlah paket melampaui batas penawaran otomatis. Hubungi toko."] };
      }
      remaining -= quantity;
    }
  }
  if (reasons.length) return { status: "NOT_READY", reasons };
  const estimate = estimateShippingPackages(lines, drafts);
  return estimate.status === "READY" ? { status: "READY", drafts, estimate } : estimate;
}
