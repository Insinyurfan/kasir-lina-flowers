import type { RetailOption, RetailProduct } from "./retailStorefront";

export const RETAIL_CART_STORAGE_KEY = "lina_retail_cart_v1";
export const MAX_RETAIL_TOTAL = 2147483647;

export type SeenOption = Pick<RetailOption, "price" | "available" | "status" | "estimate">;
export type RetailCartRow = {
  productId: number;
  variantId: number | null;
  quantity: number;
  seen: SeenOption | null;
};

const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const positiveInt = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= MAX_RETAIL_TOTAL;

export function validRetailQuantity(value: unknown): value is number {
  return positiveInt(value);
}

export function optionSnapshot(option: RetailOption): SeenOption {
  return { price: option.price, available: option.available, status: option.status, estimate: option.estimate };
}

function parseSeen(value: unknown): SeenOption | null {
  if (!record(value) || !positiveInt(value.price) || typeof value.available !== "boolean" ||
    !["AVAILABLE", "PRE_ORDER", "UNAVAILABLE"].includes(String(value.status))) return null;
  const estimate = value.estimate;
  if (!(estimate === null || (record(estimate) && positiveInt(estimate.min) && positiveInt(estimate.max) && estimate.min <= estimate.max))) return null;
  return { price: value.price, available: value.available, status: value.status as SeenOption["status"], estimate: estimate as SeenOption["estimate"] };
}

export function parseRetailCart(raw: string | null): RetailCartRow[] {
  if (!raw || raw.length > 100000) return [];
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(value)) return [];
  const rows: RetailCartRow[] = [];
  for (const entry of value) {
    if (!record(entry) || !positiveInt(entry.productId) || !(entry.variantId === null || positiveInt(entry.variantId)) || !validRetailQuantity(entry.quantity)) continue;
    const found = rows.find(row => row.productId === entry.productId && row.variantId === entry.variantId);
    if (found) {
      if (found.quantity + entry.quantity <= MAX_RETAIL_TOTAL) found.quantity += entry.quantity;
    } else {
      rows.push({ productId: entry.productId, variantId: entry.variantId, quantity: entry.quantity, seen: parseSeen(entry.seen) });
    }
  }
  return rows;
}

export function findCartOption(products: RetailProduct[], row: Pick<RetailCartRow, "productId" | "variantId">) {
  const product = products.find(item => item.id === row.productId);
  const option = product?.options.find(item => item.id === row.variantId);
  return product && option ? { product, option } : null;
}

export function optionChanged(seen: SeenOption | null, option: RetailOption) {
  if (!seen) return true;
  return seen.price !== option.price || seen.available !== option.available || seen.status !== option.status ||
    seen.estimate?.min !== option.estimate?.min || seen.estimate?.max !== option.estimate?.max;
}

export function retailCartTotal(rows: RetailCartRow[], products: RetailProduct[]) {
  let total = 0;
  for (const row of rows) {
    const current = findCartOption(products, row);
    if (!current?.option.available) continue;
    if (!validRetailQuantity(row.quantity) || !positiveInt(current.option.price) || row.quantity > Math.floor((MAX_RETAIL_TOTAL - total) / current.option.price)) return null;
    total += row.quantity * current.option.price;
  }
  return total;
}

export function addRetailCartRow(rows: RetailCartRow[], product: RetailProduct, option: RetailOption, quantity: number, products: RetailProduct[]) {
  if (!option.available || !validRetailQuantity(quantity)) return null;
  const current = findCartOption(products, { productId: product.id, variantId: option.id });
  if (!current?.option.available) return null;
  const existing = rows.find(row => row.productId === product.id && row.variantId === option.id);
  if (existing && existing.quantity + quantity > MAX_RETAIL_TOTAL) return null;
  const next = existing
    ? rows.map(row => row === existing ? { ...row, quantity: row.quantity + quantity } : row)
    : [...rows, { productId: product.id, variantId: option.id, quantity, seen: optionSnapshot(current.option) }];
  return retailCartTotal(next, products) === null ? null : next;
}

export function setRetailCartQuantity(rows: RetailCartRow[], productId: number, variantId: number | null, quantity: number, products: RetailProduct[]) {
  if (!validRetailQuantity(quantity) || !rows.some(row => row.productId === productId && row.variantId === variantId)) return null;
  const next = rows.map(row => row.productId === productId && row.variantId === variantId ? { ...row, quantity } : row);
  return retailCartTotal(next, products) === null ? null : next;
}

export function removeRetailCartRow(rows: RetailCartRow[], productId: number, variantId: number | null) {
  return rows.filter(row => row.productId !== productId || row.variantId !== variantId);
}
