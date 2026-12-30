export const FACTOR: Readonly<Record<string, number>>;
export function retailPcsPrice(amount: number | null, basis: string): { amount: number | null; reason: string | null };
export function productPriceOptions(product: {
  harga: number;
  satuanHarga: string;
  variants: { id: number; priceModifier: number | null }[];
}): { variantId: number | null; source: string; amount: number | null; reason: string | null }[];
