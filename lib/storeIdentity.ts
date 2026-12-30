export type StoreIdentity = { brand: string; logo: string | null; whatsapp: string | null };

export const defaultStoreIdentity: StoreIdentity = { brand: "Lina Flowers", logo: null, whatsapp: null };

export function parseStoreIdentity(value: unknown): StoreIdentity {
  const settings = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    brand: typeof settings.brand === "string" && settings.brand.trim() ? settings.brand.trim() : defaultStoreIdentity.brand,
    logo: typeof settings.logo === "string" && settings.logo.trim() ? settings.logo : null,
    whatsapp: typeof settings.whatsapp === "string" && settings.whatsapp.trim() ? settings.whatsapp : null,
  };
}

export async function fetchStoreIdentity(signal?: AbortSignal): Promise<StoreIdentity> {
  const response = await fetch("/api/pengaturan?tampilan=1", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Identitas toko belum dapat dimuat.");
  return parseStoreIdentity(await response.json());
}
