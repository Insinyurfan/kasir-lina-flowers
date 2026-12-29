export type RefundParts = { amountGoods: number; amountPacking: number; amountShipping: number };
export type RefundOrderAmounts = { itemSubtotal: number; discountGoods: number; packingFee: number;
  shippingFee: number; discountShipping: number; total: number };
export type RefundReservation = RefundParts & { status: string };

export class RetailRefundBalanceError extends Error {}

const reserved = new Set(["APPROVED", "SUBMITTING", "UNKNOWN", "ACCEPTED", "CONFIRMED",
  "MANUAL_REVIEW", "REVIEW"]);
const valid = (value: number) => Number.isSafeInteger(value) && value >= 0;

export function refundBalance(order: RefundOrderAmounts, refunds: RefundReservation[]): RefundParts & { total: number } {
  const fields = [order.itemSubtotal, order.discountGoods, order.packingFee, order.shippingFee,
    order.discountShipping, order.total];
  if (!fields.every(valid) || order.discountGoods > order.itemSubtotal ||
    order.discountShipping > order.shippingFee) throw new RetailRefundBalanceError("Snapshot order tidak sah.");
  const balance = { amountGoods: order.itemSubtotal - order.discountGoods, amountPacking: order.packingFee,
    amountShipping: order.shippingFee - order.discountShipping, total: order.total };
  if (balance.amountGoods + balance.amountPacking + balance.amountShipping !== balance.total)
    throw new RetailRefundBalanceError("Komponen total order tidak cocok.");
  for (const refund of refunds) {
    if (!reserved.has(refund.status)) continue;
    if (![refund.amountGoods, refund.amountPacking, refund.amountShipping].every(valid))
      throw new RetailRefundBalanceError("Catatan refund tidak sah.");
    balance.amountGoods -= refund.amountGoods;
    balance.amountPacking -= refund.amountPacking;
    balance.amountShipping -= refund.amountShipping;
    balance.total -= refund.amountGoods + refund.amountPacking + refund.amountShipping;
  }
  if (Object.values(balance).some(value => !valid(value)))
    throw new RetailRefundBalanceError("Sisa dana refund tidak cocok.");
  return balance;
}

export function checkRefundAllocation(balance: ReturnType<typeof refundBalance>, parts: RefundParts): number {
  if (![parts.amountGoods, parts.amountPacking, parts.amountShipping].every(valid))
    throw new RetailRefundBalanceError("Nominal refund tidak sah.");
  const amount = parts.amountGoods + parts.amountPacking + parts.amountShipping;
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > balance.total ||
    parts.amountGoods > balance.amountGoods || parts.amountPacking > balance.amountPacking ||
    parts.amountShipping > balance.amountShipping) throw new RetailRefundBalanceError("Nominal melebihi dana yang tersedia.");
  return amount;
}
