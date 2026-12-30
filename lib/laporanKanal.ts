import { tanggalWIBString } from "./waktu.ts";

export const KANAL_LAPORAN = ["POS", "MANUAL", "RETAIL", "LEGACY", "UNKNOWN"] as const;
export type KanalLaporan = typeof KANAL_LAPORAN[number];
export const kanalLaporan = (value: string): KanalLaporan =>
  KANAL_LAPORAN.includes(value as KanalLaporan) ? value as KanalLaporan : "UNKNOWN";

export type SaleInput = {
  id: number; tanggal: Date; channel: string; total_harga: number; status: string;
  retailCode: string | null; sourceOrderId: string | null; retailBreakdown: unknown;
  items: { productId: number; productName: string | null; jumlah: number; satuanHarga: string; subtotal: number }[];
  sourceOrder: null | {
    code: string; itemSubtotal: number; discountGoods: number; packingFee: number;
    shippingFee: number; discountShipping: number; total: number; status: string;
    paymentHold: boolean; parcels: unknown;
    items: { quantity: number; work: { preparedQty: number; qcQty: number } | null }[];
    parcelWorks: { status: string }[];
    shippingCosts: { actualFee: number }[];
    paymentAttempt: null | { anomalies: { id: number }[]; refunds: { status: string }[] };
  };
};
export type ReceiptInput = { transactionId: number; nominal: number; tanggal: Date; transaction: { channel: string } };
export type RefundInput = { amount: number; bankConfirmedAt: Date | null };

type ChannelRow = { channel: KanalLaporan; sales: number; saleCount: number; receipts: number; refunds: number };
type DayRow = { date: string; sales: number; saleCount: number; receipts: number; refunds: number };
type ExceptionRow = { code: string; kind: string; detail: string };
const emptyChannel = (channel: KanalLaporan): ChannelRow => ({ channel, sales: 0, saleCount: 0, receipts: 0, refunds: 0 });
const emptyDay = (date: string): DayRow => ({ date, sales: 0, saleCount: 0, receipts: 0, refunds: 0 });
const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

export function buildLaporanKanal(input: { sales: SaleInput[]; receipts: ReceiptInput[]; refunds: RefundInput[];
  channel: KanalLaporan | "ALL"; mulai: Date; selesai: Date }) {
  const channels = new Map<KanalLaporan, ChannelRow>(KANAL_LAPORAN.map(channel => [channel, emptyChannel(channel)]));
  const days = new Map<string, DayRow>();
  const exceptions: ExceptionRow[] = [];
  const products = new Map<string, { productId: number; name: string; unit: string; quantity: number; gross: number }>();
  const totals = { sales: 0, saleCount: 0, receipts: 0, refunds: 0,
    retail: { goodsGross: 0, discountGoods: 0, packingFee: 0, shippingFee: 0,
      discountShipping: 0, total: 0, actualCourierCost: 0, costMissingOrders: 0 },
    production: { needed: 0, prepared: 0, qc: 0, parcels: 0, packed: 0 } };
  const rows: { id: number; date: string; channel: KanalLaporan; code: string | null;
    total: number; status: string }[] = [];
  const day = (date: Date) => {
    const key = tanggalWIBString(date);
    if (!days.has(key)) days.set(key, emptyDay(key));
    return days.get(key)!;
  };
  const seenSales = new Set<number>();
  for (const sale of input.sales) {
    if (seenSales.has(sale.id)) continue;
    seenSales.add(sale.id);
    const channel = kanalLaporan(sale.channel);
    if (input.channel !== "ALL" && input.channel !== channel) continue;
    if (channel === "UNKNOWN") exceptions.push({ code: `TRX-${sale.id}`, kind: "UNKNOWN_CHANNEL", detail: "Kanal transaksi tidak dikenal; perlu pemeriksaan manual." });
    const group = channels.get(channel)!;
    group.saleCount++; group.sales += sale.total_harga;
    const daily = day(sale.tanggal);
    daily.saleCount++; daily.sales += sale.total_harga;
    totals.saleCount++; totals.sales += sale.total_harga;
    rows.push({ id: sale.id, date: tanggalWIBString(sale.tanggal), channel,
      code: sale.retailCode, total: sale.total_harga, status: sale.status });
    for (const item of sale.items) {
      const name = item.productName || `Produk #${item.productId} (nama historis tidak lengkap)`;
      const unit = item.satuanHarga || "unit";
      const key = `${item.productId}:${name}:${unit}`;
      if (!products.has(key)) products.set(key, { productId: item.productId, name, unit, quantity: 0, gross: 0 });
      const product = products.get(key)!;
      product.quantity += item.jumlah; product.gross += item.subtotal;
    }
    if (channel !== "RETAIL") continue;
    const code = sale.retailCode || `TRX-${sale.id}`;
    const order = sale.sourceOrder;
    const breakdown = asRecord(sale.retailBreakdown);
    if (!order || !sale.sourceOrderId || order.code !== sale.retailCode || !breakdown ||
      order.total !== sale.total_harga || breakdown.total !== sale.total_harga ||
      breakdown.goodsGross !== order.itemSubtotal || breakdown.discountGoods !== order.discountGoods ||
      breakdown.packingFee !== order.packingFee || breakdown.shippingFee !== order.shippingFee ||
      breakdown.discountShipping !== order.discountShipping) {
      exceptions.push({ code, kind: "SALE_SOURCE_MISMATCH", detail: "Snapshot transaksi dan order retail tidak cocok." });
      continue;
    }
    totals.retail.goodsGross += order.itemSubtotal;
    totals.retail.discountGoods += order.discountGoods;
    totals.retail.packingFee += order.packingFee;
    totals.retail.shippingFee += order.shippingFee;
    totals.retail.discountShipping += order.discountShipping;
    totals.retail.total += order.total;
    totals.retail.actualCourierCost += order.shippingCosts.reduce((sum, cost) => sum + cost.actualFee, 0);
    const parcelCount = Array.isArray(order.parcels) ? order.parcels.length : 0;
    if (parcelCount !== order.shippingCosts.length) {
      totals.retail.costMissingOrders++;
      exceptions.push({ code, kind: "COST_INCOMPLETE", detail: "Biaya kurir aktual belum lengkap per paket." });
    }
    totals.production.parcels += parcelCount;
    totals.production.packed += order.parcelWorks.filter(p => p.status !== "UNPACKED").length;
    for (const item of order.items) {
      totals.production.needed += item.quantity;
      totals.production.prepared += item.work?.preparedQty ?? 0;
      totals.production.qc += item.work?.qcQty ?? 0;
    }
    if (order.paymentHold) exceptions.push({ code, kind: "PAYMENT_HOLD", detail: "Pemenuhan order ditahan." });
    if (order.paymentAttempt?.anomalies.length) exceptions.push({ code, kind: "PAYMENT_ANOMALY", detail: "Ada anomali pembayaran yang belum selesai." });
    if (order.paymentAttempt?.refunds.some(r => !["REJECTED", "CONFIRMED"].includes(r.status)))
      exceptions.push({ code, kind: "REFUND_PENDING", detail: "Ada refund yang belum final." });
    if (order.itemSubtotal - order.discountGoods + order.packingFee + order.shippingFee -
      order.discountShipping !== order.total)
      exceptions.push({ code, kind: "ORDER_TOTAL_MISMATCH", detail: "Komponen tagihan order tidak sesuai total." });
  }
  for (const receipt of input.receipts) {
    // Dua cicilan dengan waktu dan nilai sama tetap dua penerimaan nyata.
    const channel = kanalLaporan(receipt.transaction.channel);
    if (input.channel !== "ALL" && input.channel !== channel) continue;
    totals.receipts += receipt.nominal;
    channels.get(channel)!.receipts += receipt.nominal;
    day(receipt.tanggal).receipts += receipt.nominal;
  }
  for (const refund of input.refunds) {
    if (!refund.bankConfirmedAt) continue;
    if (input.channel !== "ALL" && input.channel !== "RETAIL") continue;
    totals.refunds += refund.amount;
    channels.get("RETAIL")!.refunds += refund.amount;
    day(refund.bankConfirmedAt).refunds += refund.amount;
  }
  return { period: { mulai: tanggalWIBString(input.mulai), selesai: tanggalWIBString(input.selesai) },
    filter: input.channel, totals: { ...totals, cashAfterRefund: totals.receipts - totals.refunds,
      retailCourierDifference: totals.retail.shippingFee - totals.retail.discountShipping - totals.retail.actualCourierCost },
    channels: [...channels.values()].filter(row => input.channel === "ALL" || row.channel === input.channel),
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 20),
    rows: rows.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id), exceptions };
}
