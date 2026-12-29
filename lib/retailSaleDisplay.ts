export type RetailBreakdown = { goodsGross: number; discountGoods: number; packingFee: number;
  shippingFee: number; discountShipping: number; total: number };

export function retailSaleRows(value: unknown): { label: string; amount: number }[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const data = value as Record<string, unknown>;
  const keys: (keyof RetailBreakdown)[] = ["goodsGross", "discountGoods", "packingFee",
    "shippingFee", "discountShipping", "total"];
  if (keys.some(key => !Number.isSafeInteger(data[key]) || Number(data[key]) < 0)) return [];
  const row = data as RetailBreakdown;
  if (row.goodsGross - row.discountGoods + row.packingFee + row.shippingFee -
    row.discountShipping !== row.total) return [];
  return [
    { label: "Barang", amount: row.goodsGross },
    ...(row.discountGoods ? [{ label: "Diskon barang", amount: -row.discountGoods }] : []),
    ...(row.packingFee ? [{ label: "Biaya kemasan", amount: row.packingFee }] : []),
    ...(row.shippingFee ? [{ label: "Ongkir", amount: row.shippingFee }] : []),
    ...(row.discountShipping ? [{ label: "Diskon ongkir", amount: -row.discountShipping }] : []),
  ];
}
