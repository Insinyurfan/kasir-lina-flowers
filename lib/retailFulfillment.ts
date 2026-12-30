export type WorkItem = { id: number; productId: number; variantId: number | null; productName: string;
  variantName: string | null; quantity: number; fulfillment: string;
  work: { preparedQty: number; qcQty: number; version: number } | null };
export type ParcelAllocation = { productId: number; variantId: number | null; quantity: number };
export type ParcelSnapshot = { allocations: ParcelAllocation[]; physicalGrams?: number;
  lengthMm?: number; widthMm?: number; heightMm?: number };
export type ParcelWorkState = { parcelIndex: number; status: string; version: number };
const key = (productId: number, variantId: number | null) => `${productId}:${variantId ?? "base"}`;

export function readRetailParcels(value: unknown, items: WorkItem[]): ParcelSnapshot[] | null {
  if (!Array.isArray(value) || !value.length || value.length > 12) return null;
  const expected = new Map(items.map(item => [key(item.productId, item.variantId), item.quantity]));
  const assigned = new Map<string, number>();
  const parcels: ParcelSnapshot[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.allocations) || !raw.allocations.length) return null;
    const allocations: ParcelAllocation[] = [];
    for (const allocation of raw.allocations) {
      if (!allocation || !Number.isSafeInteger(allocation.productId) ||
        !(allocation.variantId === null || Number.isSafeInteger(allocation.variantId)) ||
        !Number.isSafeInteger(allocation.quantity) || allocation.quantity < 1) return null;
      const itemKey = key(allocation.productId, allocation.variantId);
      if (!expected.has(itemKey)) return null;
      assigned.set(itemKey, (assigned.get(itemKey) ?? 0) + allocation.quantity);
      allocations.push({ productId: allocation.productId, variantId: allocation.variantId,
        quantity: allocation.quantity });
    }
    parcels.push({ allocations, physicalGrams: raw.physicalGrams,
      lengthMm: raw.lengthMm, widthMm: raw.widthMm, heightMm: raw.heightMm });
  }
  if (assigned.size !== expected.size || [...expected].some(([itemKey, quantity]) => assigned.get(itemKey) !== quantity)) return null;
  return parcels;
}

export function summarizeRetailFulfillment(input: {
  status: string; paymentHold: boolean; items: WorkItem[]; parcelCount: number;
  parcelWorks: ParcelWorkState[];
}) {
  const { status, paymentHold, items, parcelCount, parcelWorks } = input;
  const totalPieces = items.reduce((sum, item) => sum + item.quantity, 0);
  const preparedPieces = items.reduce((sum, item) => sum + (item.work?.preparedQty ?? 0), 0);
  const qcPieces = items.reduce((sum, item) => sum + (item.work?.qcQty ?? 0), 0);
  const qcReady = items.length > 0 && items.every(item => item.work?.qcQty === item.quantity);
  const packedCount = parcelWorks.filter(item => item.status !== "UNPACKED").length;
  const packedReady = qcReady && parcelCount > 0 && packedCount === parcelCount;
  const statuses = parcelWorks.map(item => item.status);
  let fulfillmentStatus = "NOT_STARTED";
  if (status === "PAID") {
    if (paymentHold) fulfillmentStatus = "ON_HOLD";
    else if (statuses.includes("RETURNED")) fulfillmentStatus = "RETURNED";
    else if (statuses.length === parcelCount && statuses.every(item => item === "DELIVERED")) fulfillmentStatus = "DELIVERED";
    else if (statuses.includes("PICKED_UP") || statuses.includes("DELIVERED")) fulfillmentStatus = "PICKED_UP";
    else if (statuses.includes("PICKUP_FAILED")) fulfillmentStatus = "PICKUP_FAILED";
    else if (statuses.includes("PICKUP_BOOKED")) fulfillmentStatus = "PICKUP_BOOKED";
    else if (packedReady) fulfillmentStatus = "PACKED";
    else if (qcReady) fulfillmentStatus = "READY_FOR_PACKING";
    else fulfillmentStatus = "PRODUCTION";
  }
  return { totalPieces, preparedPieces, qcPieces, qcReady, packedCount,
    parcelCount, packedReady, fulfillmentStatus };
}
