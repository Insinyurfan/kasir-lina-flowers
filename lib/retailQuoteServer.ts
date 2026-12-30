import { Prisma } from "./generated/prisma";
import prisma from "./prisma";
import { readiness } from "./katalogRetail";
import { isRetailReviewProduct } from "./retailReviewProducts";
import { shopDays } from "./mtoServer";
import { planRetailPackageProfiles } from "./retailPackageProfile";
import { quoteRetailShipping } from "./retailShippingQuote";
import { calculateRetailPackingFee } from "./retailPackingFee";
import type { CheckoutChoice } from "./retailCheckout";
import type { RetailDestination } from "./retailShippingDestination";
import type { RateFetcher } from "./biteshipRateQuote";
import type { MeasuredLine } from "./shippingPackage";

export class RetailQuoteServerError extends Error {
  constructor(public status: 400 | 409, message: string) { super(message); }
}

export async function loadRetailQuoteSnapshot(rows: CheckoutChoice[], transaction?: Prisma.TransactionClient) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 24) throw new RetailQuoteServerError(400, "Keranjang tidak sah.");
  const productIds = [...new Set(rows.map(row => row.productId))];
  const read = async (tx: Prisma.TransactionClient) => {
    const products = await tx.product.findMany({ where: { id: { in: productIds }, retailEnabled: true, isArchived: false },
      include: { category: true, variants: true, retailUnits: true } });
    if (products.length !== productIds.length) throw new RetailQuoteServerError(409, "Keranjang berubah. Tinjau produk kembali.");
    if (products.some(product => isRetailReviewProduct(product.catalogSlug))) {
      throw new RetailQuoteServerError(409, "Produk uji hanya untuk pratinjau dan tidak dapat dipesan.");
    }
    const days = await shopDays(tx);
    const prices = await tx.productPrice.findMany({ where: { productId: { in: productIds }, channel: "RETAIL", unitCode: "pcs" } });
    const origin = await tx.retailShippingOrigin.findFirst({ where: { isDefault: true, active: true } });
    const rules = await tx.retailPackingRule.findMany({ where: { productId: { in: productIds }, active: true } });
    const profiles = await tx.retailPackageProfile.findMany({ where: { active: true } });
    const surchargePolicy = await tx.retailShippingSurchargePolicy.findUnique({ where: { id: 1 } });
    const feePolicy = await tx.retailPackingFeePolicy.findUnique({ where: { id: 1 } });
    const selections: { line: MeasuredLine; price: number; name: string; variantName: string | null;
      fulfillment: string; mtoStatus: string | null; mtoMin: number | null; mtoMax: number | null; catalogVersion: number;
      categoryId: number | null }[] = [];
    let subtotal = 0;
    for (const row of rows) {
      const product = products.find(item => item.id === row.productId)!;
      const option = readiness(product, prices.filter(price => price.productId === row.productId), days)
        .options.find(item => item.variantId === row.variantId);
      if (!option?.buyable || typeof option.price !== "number" || !Number.isSafeInteger(option.price) || option.price < 1 ||
        row.quantity > Math.floor((2147483647 - subtotal) / option.price)) {
        throw new RetailQuoteServerError(409, "Harga atau ketersediaan berubah. Tinjau keranjang kembali.");
      }
      subtotal += row.quantity * option.price;
      selections.push({ line: { productId: row.productId, variantId: row.variantId, quantity: row.quantity,
        measurements: option.measurements }, price: option.price, name: product.nama_produk,
        variantName: row.variantId === null ? null : option.name, fulfillment: product.fulfillment,
        mtoStatus: option.mto?.status ?? null,
        mtoMin: option.mto?.min ?? null, mtoMax: option.mto?.max ?? null, catalogVersion: product.catalogVersion,
        categoryId: product.categoryId });
    }
    return { origin, rules, profiles, surchargePolicy, feePolicy, selections, subtotal };
  };
  return transaction ? read(transaction) : prisma.$transaction(read,
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

export function retailQuoteSnapshotFingerprint(snapshot: Awaited<ReturnType<typeof loadRetailQuoteSnapshot>>) {
  return JSON.stringify({ origin: snapshot.origin, rules: snapshot.rules, profiles: snapshot.profiles,
    surchargePolicy: snapshot.surchargePolicy, feePolicy: snapshot.feePolicy,
    selections: snapshot.selections, subtotal: snapshot.subtotal });
}

export function planRetailQuote(snapshot: Awaited<ReturnType<typeof loadRetailQuoteSnapshot>>) {
  const lines = snapshot.selections.map(item => item.line);
  const packing = planRetailPackageProfiles(snapshot.selections.map(item => ({ line: item.line,
    name: item.name, categoryId: item.categoryId })), snapshot.profiles, snapshot.rules);
  if (packing.status === "NOT_READY") return packing;
  const declaredValues = packing.drafts.map(draft => draft.allocations.reduce((sum, allocation) => {
    const selected = snapshot.selections.find(item => item.line.productId === allocation.productId &&
      item.line.variantId === allocation.variantId)!;
    return sum + selected.price * allocation.quantity;
  }, 0));
  const parcelPieces = packing.drafts.map(draft => draft.allocations.reduce((sum, item) => sum + item.quantity, 0));
  const fee = calculateRetailPackingFee(snapshot.feePolicy && {
    id: 1, version: snapshot.feePolicy.version, active: snapshot.feePolicy.active,
    basis: snapshot.feePolicy.basis as "ORDER" | "PARCEL", maxOrderFee: snapshot.feePolicy.maxOrderFee,
    tiers: snapshot.feePolicy.tiers as { upToPieces: number | null; fee: number }[],
  }, parcelPieces);
  return { status: "READY" as const, lines, packing, declaredValues, fee };
}

export async function evaluateRetailQuote(snapshot: Awaited<ReturnType<typeof loadRetailQuoteSnapshot>>,
  destination: RetailDestination, apiKey: string | undefined, fetcher?: RateFetcher) {
  if (!snapshot.origin) return { status: "NOT_READY" as const, reasons: ["Asal pengiriman default belum diatur."] };
  const plan = planRetailQuote(snapshot);
  if (plan.status === "NOT_READY") return plan;
  const quote = await quoteRetailShipping({ lines: plan.lines, drafts: plan.packing.drafts,
    declaredValues: plan.declaredValues, declaredValue: snapshot.subtotal,
    origin: { active: snapshot.origin.active, postalCode: snapshot.origin.postalCode,
      latitude: snapshot.origin.latitude, longitude: snapshot.origin.longitude },
    destination: { postalCode: destination.postalCode, latitude: destination.latitude,
      longitude: destination.longitude } }, apiKey, fetcher);
  return { status: "EVALUATED" as const, quote, plan };
}
