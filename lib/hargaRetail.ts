import { faktorPcs } from "@/lib/satuan";
import { positive } from "@/lib/mto";

export type PriceRule = {variantId: number | null; mode: "OWN" | "INHERIT" | "OFF"; amount: number | null};
export type PriceOption = PriceRule & {name: string; effective: number | null; blocked: string | null};
export type PriceConfig = {
  version: number;
  basis: string;
  unitIssue: string | null;
  options: PriceOption[];
};
export type PricePreview = {
  version: number;
  quantity: number;
  unitPrice: number | null;
  subtotal: number | null;
  blocked: string | null;
};

export function checkUnits(basis: string, units: {code: string; factor: number; active: boolean}[]) {
  if (!faktorPcs(basis)) return "Periksa satuan dasar produk. Konversi ke pcs belum diketahui.";
  const active = units.filter(u=>u.active);
  if (active.some(u=>u.factor !== faktorPcs(u.code)) ||
      ![basis,"pcs"].every(code=>active.some(u=>u.code === code))) {
    return "Simpan aturan untuk mengonfirmasi satuan produk dan pcs.";
  }
  return null;
}

export function retailAmount(rule?: PriceRule, parent?: PriceRule) {
  const source = rule?.mode === "INHERIT" && rule.variantId !== null ? parent : rule;
  return source?.mode === "OWN" && positive(source.amount) ? source.amount : null;
}

// Hindari perkalian di luar batas penyimpanan, termasuk saat menggabungkan subtotal.
export function retailTotal(lines: {quantity: number; unitPrice: number}[]) {
  let total = 0;
  for (const {quantity,unitPrice} of lines) {
    if (!positive(quantity) || !positive(unitPrice) || quantity > Math.floor((2147483647 - total) / unitPrice)) {
      return null;
    }
    total += quantity * unitPrice;
  }
  return total;
}
