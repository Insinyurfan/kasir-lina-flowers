export const statuses = {
  AVAILABLE: "Bisa dipesan",
  PRE_ORDER: "Pre-order",
  UNAVAILABLE: "Sementara tidak tersedia",
  HIDDEN: "Disembunyikan",
};
export type Mto = { status: keyof typeof statuses; min: number; max: number };
export type MtoFields = { mtoStatus?: string | null; mtoMin?: number | null; mtoMax?: number | null };
export type MtoProduct = MtoFields & { fulfillment: string; isArchived?: boolean };
export const defaultDays = { mtoMin: 2, mtoMax: 4 };
export const positive = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 2147483647;

export function validFields(row: MtoFields, inherit = true) {
  const { mtoStatus: status, mtoMin: min, mtoMax: max } = row;
  if (status == null ? !inherit : typeof status !== "string" || !Object.hasOwn(statuses, status)) return false;
  if (min == null && max == null) return status !== "PRE_ORDER";
  return positive(min) && positive(max) && min <= max;
}

export function availability(p: MtoProduct, v?: MtoFields, shop = defaultDays): Mto | undefined {
  if (p.fulfillment === "LEGACY") return;
  const hidden: Mto = { status: "HIDDEN", min: 0, max: 0 };
  if (p.isArchived || p.fulfillment !== "MTO" || !validFields(p, false) ||
    !validFields(shop) || (v && !validFields(v))) return hidden;
  const states = [p.mtoStatus, v?.mtoStatus];
  if (states.includes("HIDDEN")) return hidden;
  const status = states.includes("UNAVAILABLE") ? "UNAVAILABLE" :
    states.includes("PRE_ORDER") ? "PRE_ORDER" : "AVAILABLE";
  const min = v?.mtoMin ?? p.mtoMin ?? shop.mtoMin;
  const max = v?.mtoMax ?? p.mtoMax ?? shop.mtoMax;
  if (p.mtoStatus === "PRE_ORDER" && (min < p.mtoMin! || max < p.mtoMax!)) return hidden;
  return { status, min, max };
}

export const orderable = (q?: Mto) => !q || q.status === "AVAILABLE" || q.status === "PRE_ORDER";
export function sameMto(saved: unknown, current?: Mto) {
  if (!current) return saved == null;
  const q = saved as Mto | null;
  return q?.status === current.status && q.min === current.min && q.max === current.max;
}
export function production(rows: { mto?: Mto }[]) {
  const quotes = rows.flatMap(r => r.mto && orderable(r.mto) ? [r.mto] : []);
  if (!quotes.length) return "";
  const min = Math.max(...quotes.map(q => q.min));
  const max = Math.max(...quotes.map(q => q.max));
  return `Produksi ${min === max ? min : min + "–" + max} hari kalender`;
}
export function mtoText(mto?: Mto) {
  if (!mto) return "";
  return [statuses[mto.status], production([{ mto }])].filter(Boolean).join(" · ");
}
