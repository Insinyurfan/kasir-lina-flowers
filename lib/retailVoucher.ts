export type RetailVoucherKind = "GOODS" | "SHIPPING";
export type RetailVoucherInput = { code: string; name: string; kind: RetailVoucherKind; amount: number;
  quota: number | null; active: boolean; startsAt: Date | null; endsAt: Date | null };
export type RetailVoucherRecord = RetailVoucherInput & { id: number; version: number };
export class RetailVoucherError extends Error {}
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const int = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;

export function readVoucherCode(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") throw new RetailVoucherError("Kode voucher tidak sah.");
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,24}$/.test(code)) throw new RetailVoucherError("Kode voucher harus 4–24 huruf, angka atau garis.");
  return code;
}

function date(value: unknown): Date | null {
  if (value === null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value))
    throw new RetailVoucherError("Tanggal voucher tidak sah.");
  const result = new Date(value);
  if (!Number.isFinite(result.getTime()) || result.toISOString().slice(0, 19) !== value.slice(0, 19))
    throw new RetailVoucherError("Tanggal voucher tidak sah.");
  return result;
}

export function readVoucherInput(value: unknown): RetailVoucherInput & { id?: number; expectedVersion: number | null } {
  if (!record(value) || Object.keys(value).some(key => !["id", "expectedVersion", "code", "name", "kind", "amount", "quota",
    "active", "startsAt", "endsAt"].includes(key))) throw new RetailVoucherError("Isian voucher tidak sah.");
  if (value.id !== undefined && !int(value.id, 1, 2147483647)) throw new RetailVoucherError("ID voucher tidak sah.");
  if ((value.id === undefined && value.expectedVersion !== null) || (value.id !== undefined &&
    !int(value.expectedVersion, 0, 2147483647))) throw new RetailVoucherError("Versi voucher tidak sah.");
  const code = readVoucherCode(value.code);
  if (!code || typeof value.name !== "string" || !value.name.trim() || value.name.length > 120 ||
    (value.kind !== "GOODS" && value.kind !== "SHIPPING") || !int(value.amount, 1, 2147483647) ||
    !(value.quota === null || int(value.quota, 1, 2147483647)) || typeof value.active !== "boolean")
    throw new RetailVoucherError("Isian voucher tidak sah.");
  const startsAt = date(value.startsAt);
  const endsAt = date(value.endsAt);
  if (startsAt && endsAt && startsAt >= endsAt) throw new RetailVoucherError("Akhir periode harus setelah awal.");
  return { ...(value.id !== undefined && { id: value.id as number }), expectedVersion: value.expectedVersion as number | null,
    code, name: value.name.trim(), kind: value.kind, amount: value.amount, quota: value.quota as number | null,
    active: value.active, startsAt, endsAt };
}

export function voucherEligible(voucher: Pick<RetailVoucherRecord, "active" | "startsAt" | "endsAt" | "quota">,
  activeClaims: number, now = new Date()): boolean {
  return voucher.active && (!voucher.startsAt || voucher.startsAt <= now) &&
    (!voucher.endsAt || now < voucher.endsAt) && (voucher.quota === null || activeClaims < voucher.quota);
}

export function voucherDiscount(voucher: Pick<RetailVoucherRecord, "kind" | "amount">,
  itemSubtotal: number, shippingFee: number) {
  if (!int(itemSubtotal, 1, 2147483647) || !int(shippingFee, 1, 2147483647) ||
    !int(voucher.amount, 1, 2147483647)) throw new RetailVoucherError("Nominal voucher tidak sah.");
  if (voucher.kind === "GOODS") return { discountGoods: Math.min(voucher.amount, itemSubtotal), discountShipping: 0 };
  if (voucher.kind === "SHIPPING") return { discountGoods: 0, discountShipping: Math.min(voucher.amount, shippingFee) };
  throw new RetailVoucherError("Jenis voucher tidak sah.");
}
