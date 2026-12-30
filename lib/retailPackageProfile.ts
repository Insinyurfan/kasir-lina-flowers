import type { RetailPackageProfile } from "./generated/prisma";
import { MAX_RETAIL_CART_LINES, MAX_RETAIL_PARCELS, MAX_RETAIL_PIECES, planRetailPacking, type RetailPackingRule } from "./retailPackingRule.ts";
import { estimateShippingPackages, type MeasuredLine, type PackageDraft, type PackageEstimate } from "./shippingPackage.ts";

export type ProfileLine = { line: MeasuredLine; name: string; categoryId: number | null };
type ProfileLike = Pick<RetailPackageProfile, "id" | "scope" | "categoryId" | "productId" | "variantId" |
  "maxPieces" | "weightGrams" | "lengthMm" | "widthMm" | "heightMm" | "active" | "version" | "approvedById" | "approvedAt">;
export type ProfilePackingPlan =
  | { status: "NOT_READY"; reasons: string[] }
  | { status: "READY"; drafts: PackageDraft[]; estimate: Extract<PackageEstimate, { status: "READY" }> };

const valid = (p: ProfileLike) => p.active && p.approvedById !== null && p.approvedAt !== null &&
  Number.isSafeInteger(p.id) && p.id > 0 && Number.isSafeInteger(p.version) && p.version >= 0 &&
  Number.isSafeInteger(p.maxPieces) && p.maxPieces > 0 && p.maxPieces <= MAX_RETAIL_PIECES &&
  Number.isSafeInteger(p.weightGrams) && p.weightGrams > 0 && p.weightGrams <= 100000000 &&
  [p.lengthMm, p.widthMm, p.heightMm].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 1000000);

function priority(profile: ProfileLike, row: ProfileLine): number {
  if (!valid(profile)) return -1;
  const { productId, variantId } = row.line;
  const special = /\btulip\b/i.test(row.name);
  if (profile.scope === "VARIANT" && variantId !== null && profile.productId === productId && profile.variantId === variantId) return 4;
  if (profile.scope === "PRODUCT" && profile.productId === productId && profile.variantId === null) return 3;
  if (special) return -1; // Tulip harus memiliki profil produk/varian tersendiri.
  if (profile.scope === "CATEGORY" && row.categoryId !== null && profile.categoryId === row.categoryId) return 2;
  if (profile.scope === "STANDARD" && profile.categoryId === null && profile.productId === null && profile.variantId === null) return 1;
  return -1;
}

function fitsMeasured(line: MeasuredLine, profile: ProfileLike): boolean {
  const m = line.measurements;
  if ([m.weightGrams, m.lengthMm, m.widthMm, m.heightMm].every((n) => n === null)) return true;
  if ([m.weightGrams, m.lengthMm, m.widthMm, m.heightMm].some((n) => !Number.isSafeInteger(n) || n! <= 0)) return false;
  const inner = [m.lengthMm!, m.widthMm!, m.heightMm!].sort((a, b) => b - a);
  const outer = [profile.lengthMm, profile.widthMm, profile.heightMm].sort((a, b) => b - a);
  return inner.every((n, i) => n <= outer[i]) && m.weightGrams! * Math.min(line.quantity, profile.maxPieces) <= profile.weightGrams;
}

export function planRetailPackageProfiles(rows: ProfileLine[], profiles: ProfileLike[], legacyRules: RetailPackingRule[]): ProfilePackingPlan {
  if (!rows.length || rows.length > MAX_RETAIL_CART_LINES || rows.reduce((sum, row) => sum + row.line.quantity, 0) > MAX_RETAIL_PIECES) {
    return { status: "NOT_READY", reasons: ["Jumlah pilihan atau pcs melampaui batas penawaran otomatis."] };
  }
  const drafts: PackageDraft[] = [];
  const reasons: string[] = [];
  for (const row of rows) {
    const ranked = profiles.map((profile) => ({ profile, score: priority(profile, row) })).filter((item) => item.score > 0);
    const highest = Math.max(0, ...ranked.map((item) => item.score));
    const candidates = ranked.filter((item) => item.score === highest);
    if (candidates.length > 1) {
      reasons.push(`Ada lebih dari satu profil paket aktif untuk produk ${row.line.productId}.`);
      continue;
    }
    const profile = candidates[0]?.profile;
    if (!profile) {
      const legacy = planRetailPacking([row.line], legacyRules);
      if (legacy.status === "NOT_READY") reasons.push(...legacy.reasons);
      else drafts.push(...legacy.drafts);
      continue;
    }
    if (!fitsMeasured(row.line, profile)) {
      reasons.push(`Profil paket produk ${row.line.productId} lebih kecil dari ukuran/berat yang diketahui.`);
      continue;
    }
    for (let remaining = row.line.quantity; remaining > 0;) {
      const quantity = Math.min(remaining, profile.maxPieces);
      drafts.push({ source: "PROFILE", sourceVersion: `profile-${profile.id}-v${profile.version}`,
        tareGrams: 0, totalGrams: profile.weightGrams, lengthMm: profile.lengthMm,
        widthMm: profile.widthMm, heightMm: profile.heightMm,
        allocations: [{ productId: row.line.productId, variantId: row.line.variantId, quantity }] });
      if (drafts.length > MAX_RETAIL_PARCELS) return { status: "NOT_READY", reasons: ["Jumlah paket melampaui batas penawaran otomatis."] };
      remaining -= quantity;
    }
  }
  if (reasons.length) return { status: "NOT_READY", reasons: [...new Set(reasons)] };
  const estimate = estimateShippingPackages(rows.map((row) => row.line), drafts);
  return estimate.status === "READY" ? { status: "READY", drafts, estimate } : estimate;
}
