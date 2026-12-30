import type { RetailDestinationDraft } from "./retailShippingDestination.ts";

export const RETAIL_CHECKOUT_SAVED_INFO_KEY = "lina_retail_checkout_contact_v1";
const TTL = 30 * 24 * 60 * 60 * 1000;
const ADDRESS_KEYS = ["phone", "address", "apartment", "city", "province", "district", "postalCode", "country"] as const;
export type RetailSavedInfo = { email: string; firstName: string; lastName: string;
  address: Pick<RetailDestinationDraft, typeof ADDRESS_KEYS[number]> };

export function saveRetailCheckoutInfo(storage: Pick<Storage, "setItem">, info: RetailSavedInfo, now = Date.now()) {
  const address = Object.fromEntries(ADDRESS_KEYS.map((key) => [key, info.address[key] ?? ""]));
  storage.setItem(RETAIL_CHECKOUT_SAVED_INFO_KEY, JSON.stringify({ expiresAt: now + TTL,
    email: info.email, firstName: info.firstName, lastName: info.lastName, address }));
}
export function clearRetailCheckoutInfo(storage: Pick<Storage, "removeItem">) {
  storage.removeItem(RETAIL_CHECKOUT_SAVED_INFO_KEY);
}
export function loadRetailCheckoutInfo(storage: Pick<Storage, "getItem" | "removeItem">, now = Date.now()): RetailSavedInfo | null {
  const raw = storage.getItem(RETAIL_CHECKOUT_SAVED_INFO_KEY);
  if (!raw || raw.length > 5000) return null;
  try {
    const row = JSON.parse(raw) as Record<string, unknown>;
    if (typeof row.expiresAt !== "number" || row.expiresAt <= now || row.expiresAt > now + TTL ||
      typeof row.email !== "string" || typeof row.firstName !== "string" || typeof row.lastName !== "string" ||
      !row.address || typeof row.address !== "object" || Array.isArray(row.address)) throw Error("Expired or invalid");
    const address = row.address as Record<string, unknown>;
    if (ADDRESS_KEYS.some((key) => typeof address[key] !== "string")) throw Error("Invalid address");
    return { email: row.email, firstName: row.firstName, lastName: row.lastName,
      address: Object.fromEntries(ADDRESS_KEYS.map((key) => [key, address[key]])) as RetailSavedInfo["address"] };
  } catch { storage.removeItem(RETAIL_CHECKOUT_SAVED_INFO_KEY); return null; }
}
