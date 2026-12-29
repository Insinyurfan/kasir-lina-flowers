import type { Prisma } from "./generated/prisma";

export async function recordRetailSale(tx: Prisma.TransactionClient, orderId: string, settledAt: Date) {
  const order = await tx.onlineOrder.findUniqueOrThrow({ where: { id: orderId },
    include: { items: { orderBy: { id: "asc" } } } });
  if (order.status !== "PAID" || !order.items.length || !Number.isSafeInteger(order.total) || order.total <= 0 ||
    order.items.some(item => item.quantity <= 0 || item.unitPrice <= 0 ||
      item.subtotal !== item.quantity * item.unitPrice) ||
    order.items.reduce((sum, item) => sum + item.subtotal, 0) !== order.itemSubtotal ||
    order.itemSubtotal - order.discountGoods + order.packingFee + order.shippingFee -
      order.discountShipping !== order.total) throw Error("Snapshot penjualan retail tidak konsisten.");
  const destination = order.destination;
  const name = destination && typeof destination === "object" && !Array.isArray(destination) &&
    "recipientName" in destination && typeof destination.recipientName === "string" ?
    destination.recipientName : null;
  const breakdown = { goodsGross: order.itemSubtotal, discountGoods: order.discountGoods,
    packingFee: order.packingFee, shippingFee: order.shippingFee,
    discountShipping: order.discountShipping, total: order.total,
    voucherCode: order.voucherCode, orderCode: order.code };
  const sale = await tx.transaction.create({ data: {
    tanggal: settledAt, total_harga: order.total, metode_pembayaran: "Midtrans",
    status: "Paid", status_pengiriman: "Sedang Disiapkan", channel: "RETAIL",
    sourceOrderId: order.id, retailCode: order.code, retailBreakdown: breakdown,
    nama_pembeli: name, nama_kasir: "Retail Online",
    items: { create: order.items.map(item => ({ productId: item.productId,
      productName: item.productName, nameSource: "sale", variantId: item.variantId,
      variantName: item.variantName, basePrice: item.unitPrice, priceModifier: null,
      jumlah: item.quantity, subtotal: item.subtotal, satuanHarga: "pcs", unitSource: "sale",
      pcsFactor: 1, mto: { fulfillment: item.fulfillment, status: item.mtoStatus,
        min: item.mtoMin, max: item.mtoMax, measurements: item.measurements } as Prisma.InputJsonValue })),
    },
  }, select: { id: true } });
  await tx.payment.create({ data: { transactionId: sale.id, tanggal: settledAt,
    nominal: order.total, metode: "Midtrans", catatan: `Pembayaran order ${order.code}` } });
  return sale.id;
}
