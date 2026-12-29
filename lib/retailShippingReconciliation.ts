export type ShippingCostEntry = { parcelIndex: number; actualFee: number; version: number };
export type ShippingCostApproval = { orderRevision: number; actualTotal: number } | null;

export function summarizeShippingCosts(input: {
  shippingFee: number;
  discountShipping: number;
  parcelCount: number;
  revision: number;
  costs: ShippingCostEntry[];
  approval: ShippingCostApproval;
}) {
  const { shippingFee, discountShipping, parcelCount, revision, costs, approval } = input;
  const complete = costs.length === parcelCount && parcelCount > 0 &&
    new Set(costs.map(cost => cost.parcelIndex)).size === parcelCount &&
    costs.every(cost => Number.isSafeInteger(cost.actualFee) && cost.actualFee >= 0 &&
      cost.parcelIndex >= 0 && cost.parcelIndex < parcelCount);
  const actualTotal = costs.reduce((sum, cost) => sum + cost.actualFee, 0);
  const excess = complete ? Math.max(0, actualTotal - shippingFee) : null;
  const approved = complete && excess !== null && excess > 0 &&
    approval?.orderRevision === revision && approval.actualTotal === actualTotal;
  return {
    quotedGross: shippingFee,
    promoShipping: discountShipping,
    customerNet: shippingFee - discountShipping,
    actualTotal: complete ? actualTotal : null,
    differenceFromQuote: complete ? actualTotal - shippingFee : null,
    businessContribution: complete ? shippingFee - discountShipping - actualTotal : null,
    excess,
    complete,
    approved,
    ready: complete && (excess === 0 || approved),
  };
}
