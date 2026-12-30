import { readRetailShippingDestination } from "./retailShippingDestination.ts";
import type { RetailDestination } from "./retailShippingDestination.ts";
import type { RetailShippingQuoteResult } from "./retailShippingQuote.ts";
import type { RateOption } from "./biteshipRateQuote.ts";
import { readVoucherCode, RetailVoucherError } from "./retailVoucher.ts";

export type CheckoutChoice = { productId: number; variantId: number | null; quantity: number };
export type CheckoutComponents = { itemSubtotal: number; discountGoods: number; packingFee: number;
  shippingFee: number; discountShipping: number; total: number };
export type CheckoutSelection = { mode: "REGULAR" | "INSTANT"; courierCode: string; serviceCode: string };
export type CheckoutBilling = { mode: "SAME" | "DIFFERENT"; firstName: string; lastName: string; address: RetailDestination };
export type CheckoutRequest = { rows: CheckoutChoice[]; destination: RetailDestination; buyerEmail: string;
  buyerFirstName: string; buyerLastName: string; billing: CheckoutBilling;
  selection: CheckoutSelection; accepted: CheckoutComponents; idempotencyKey: string; voucherCode: string | null };
export class CheckoutInputError extends Error {}
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const int = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const keys = (value: Record<string, unknown>, allowed: string[]) =>
  Object.keys(value).every(key => allowed.includes(key));
const code = (value: unknown) => typeof value === "string" && /^[a-z0-9_-]{1,40}$/.test(value);
const validName = (value: unknown): value is string => typeof value === "string" &&
  value.trim().length >= 1 && value.trim().length <= 80 && !/[\x00-\x1f<>]/.test(value);
function readContact(value: Record<string, unknown>, destination: RetailDestination) {
  if (typeof value.buyerEmail !== "string" || value.buyerEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.buyerEmail.trim())) throw new CheckoutInputError("Email pembeli tidak sah.");
  if (!validName(value.buyerFirstName)) throw new CheckoutInputError("Nama depan wajib diisi, maksimal 80 karakter.");
  if (!validName(value.buyerLastName)) throw new CheckoutInputError("Nama belakang wajib diisi, maksimal 80 karakter.");
  const buyerFirstName = value.buyerFirstName.trim();
  const buyerLastName = value.buyerLastName.trim();
  if (destination.recipientName !== `${buyerFirstName} ${buyerLastName}`) throw new CheckoutInputError("Nama penerima harus sesuai kontak.");
  return { buyerEmail: value.buyerEmail.trim().toLowerCase(), buyerFirstName, buyerLastName };
}
function readBilling(value: unknown, contact: ReturnType<typeof readContact>, destination: RetailDestination): CheckoutBilling {
  if (!record(value)) throw new CheckoutInputError("Pilih alamat penagihan.");
  if (value.mode === "SAME" && keys(value, ["mode"])) return { mode: "SAME", firstName: contact.buyerFirstName,
    lastName: contact.buyerLastName, address: destination };
  if (value.mode !== "DIFFERENT" || !keys(value, ["mode", "firstName", "lastName", "address"]) ||
    !validName(value.firstName) || !validName(value.lastName)) throw new CheckoutInputError("Nama atau pilihan billing berbeda belum sah.");
  const address = readRetailShippingDestination(value.address);
  if (!address.ok) throw new CheckoutInputError(`Alamat billing: ${address.errors.join(" ")}`);
  const firstName = value.firstName.trim();
  const lastName = value.lastName.trim();
  if (address.value.recipientName !== `${firstName} ${lastName}`) throw new CheckoutInputError("Nama billing harus sesuai alamat billing.");
  return { mode: "DIFFERENT", firstName, lastName, address: address.value };
}

export function readCheckoutChoices(value: unknown): CheckoutChoice[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 24) throw new CheckoutInputError("Keranjang checkout tidak sah.");
  const rows: CheckoutChoice[] = [];
  const seen = new Set<string>();
  let pieces = 0;
  for (const row of value) {
    if (!record(row) || !keys(row, ["productId", "variantId", "quantity"]) ||
      !int(row.productId, 1, 2147483647) ||
      !(row.variantId === null || int(row.variantId, 1, 2147483647)) ||
      !int(row.quantity, 1, 10000)) throw new CheckoutInputError("Pilihan checkout tidak sah.");
    const identity = `${row.productId}:${row.variantId ?? "base"}`;
    if (seen.has(identity)) throw new CheckoutInputError("Pilihan checkout ganda.");
    seen.add(identity);
    pieces += row.quantity;
    if (pieces > 10000) throw new CheckoutInputError("Jumlah pcs melampaui batas checkout otomatis.");
    rows.push({ productId: row.productId, variantId: row.variantId, quantity: row.quantity });
  }
  return rows;
}

function checkoutVoucherCode(value: unknown): string | null {
  try { return readVoucherCode(value); }
  catch (error) { if (error instanceof RetailVoucherError) throw new CheckoutInputError(error.message); throw error; }
}

export function readCheckoutPreviewRequest(value: unknown): { rows: CheckoutChoice[]; destination: RetailDestination; voucherCode: string | null } {
  if (!record(value) || !keys(value, ["rows", "destination", "voucherCode", "buyerEmail", "buyerFirstName", "buyerLastName"])) throw new CheckoutInputError("Pratinjau checkout tidak sah.");
  const rows = readCheckoutChoices(value.rows);
  const destination = readRetailShippingDestination(value.destination);
  if (!destination.ok) throw new CheckoutInputError(destination.errors.join(" "));
  readContact(value, destination.value);
  return { rows, destination: destination.value, voucherCode: checkoutVoucherCode(value.voucherCode) };
}

export function readCheckoutSelection(value: unknown): CheckoutSelection {
  if (!record(value) || !keys(value, ["mode", "courierCode", "serviceCode"]) ||
    (value.mode !== "REGULAR" && value.mode !== "INSTANT") ||
    !code(value.courierCode) || !code(value.serviceCode)) throw new CheckoutInputError("Layanan pengiriman tidak sah.");
  return { mode: value.mode, courierCode: value.courierCode as string, serviceCode: value.serviceCode as string };
}

export function chooseCheckoutRate(quote: RetailShippingQuoteResult, selection: CheckoutSelection): RateOption {
  if (quote.status !== "EVALUATED") throw new CheckoutInputError("Ongkir belum siap.");
  const mode = selection.mode === "REGULAR" ? quote.regular : quote.instant;
  if (mode.status !== "READY") throw new CheckoutInputError("Layanan pengiriman tidak tersedia.");
  const option = mode.options.find(item => item.courierCode === selection.courierCode &&
    item.serviceCode === selection.serviceCode);
  if (!option || option.currency !== "IDR" || !int(option.price, 1, 2147483647)) {
    throw new CheckoutInputError("Layanan pengiriman berubah. Periksa ongkir lagi.");
  }
  return option;
}

export function calculateCheckoutComponents(itemSubtotal: number, packingFee: number,
  shippingFee: number, discountGoods = 0, discountShipping = 0): CheckoutComponents {
  if (![itemSubtotal, packingFee, shippingFee, discountGoods, discountShipping].every(value =>
    int(value, 0, 2147483647)) || itemSubtotal < 1 || packingFee < 2000 || packingFee > 10000 ||
    shippingFee < 1 || discountGoods > itemSubtotal || discountShipping > shippingFee) {
    throw new CheckoutInputError("Komponen tagihan belum sah.");
  }
  const total = itemSubtotal - discountGoods + packingFee + shippingFee - discountShipping;
  if (!int(total, 1, 2147483647)) throw new CheckoutInputError("Total tagihan melampaui batas aman.");
  return { itemSubtotal, discountGoods, packingFee, shippingFee, discountShipping, total };
}

export function readCheckoutAcceptance(value: unknown): CheckoutComponents {
  if (!record(value) || !keys(value, ["itemSubtotal", "discountGoods", "packingFee", "shippingFee", "discountShipping", "total"])) {
    throw new CheckoutInputError("Persetujuan tagihan tidak sah.");
  }
  const parts = calculateCheckoutComponents(value.itemSubtotal as number, value.packingFee as number,
    value.shippingFee as number, value.discountGoods as number, value.discountShipping as number);
  if (parts.total !== value.total) throw new CheckoutInputError("Total yang disetujui tidak cocok.");
  return parts;
}

export function sameCheckoutComponents(left: CheckoutComponents, right: CheckoutComponents) {
  return (Object.keys(left) as (keyof CheckoutComponents)[]).every(key => left[key] === right[key]);
}

export function readCheckoutRequest(value: unknown): CheckoutRequest {
  if (!record(value) || !keys(value, ["rows", "destination", "buyerEmail", "buyerFirstName", "buyerLastName", "billing", "selection", "accepted", "idempotencyKey", "voucherCode"])) {
    throw new CheckoutInputError("Permintaan checkout tidak sah.");
  }
  const rows = readCheckoutChoices(value.rows);
  const destination = readRetailShippingDestination(value.destination);
  if (!destination.ok) throw new CheckoutInputError(destination.errors.join(" "));
  const contact = readContact(value, destination.value);
  const billing = readBilling(value.billing, contact, destination.value);
  if (typeof value.idempotencyKey !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.idempotencyKey)) {
    throw new CheckoutInputError("Kunci pengiriman checkout tidak sah.");
  }
  return { rows, destination: destination.value, ...contact, billing,
    selection: readCheckoutSelection(value.selection), accepted: readCheckoutAcceptance(value.accepted),
    idempotencyKey: value.idempotencyKey.toLowerCase(), voucherCode: checkoutVoucherCode(value.voucherCode) };
}
