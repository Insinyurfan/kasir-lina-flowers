import type { ParcelAllocation } from "./retailFulfillment";

export type RetailLabelItem = { productId: number; variantId: number | null;
  productName: string; variantName: string | null };
export type RetailLabelDestination = { recipientName: string; phone: string; address: string;
  district: string; city: string; province: string; postalCode: string };
export type RetailParcelLabel = { code: string; parcelIndex: number; parcelCount: number;
  destination: RetailLabelDestination; allocations: ParcelAllocation[]; items: RetailLabelItem[] };
const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

export function buatHtmlLabelPaketRetail(data: RetailParcelLabel) {
  if (!/^LF-[0-9A-F]{12}$/.test(data.code) || !Number.isSafeInteger(data.parcelIndex) ||
    !Number.isSafeInteger(data.parcelCount) || data.parcelIndex < 0 ||
    data.parcelIndex >= data.parcelCount || !data.allocations.length) throw Error("Data label tidak sah.");
  const destination = data.destination;
  const address = [destination.address, destination.district, destination.city,
    destination.province, destination.postalCode].map(value => escapeHtml(value)).join(", ");
  const lines = data.allocations.map(allocation => {
    const item = data.items.find(row => row.productId === allocation.productId &&
      row.variantId === allocation.variantId);
    if (!item || !Number.isSafeInteger(allocation.quantity) || allocation.quantity < 1)
      throw Error("Alokasi paket tidak sah.");
    return `<li>${escapeHtml(item.productName)}${item.variantName ? ` (${escapeHtml(item.variantName)})` : ""} × ${allocation.quantity} pcs</li>`;
  }).join("");
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Label ${data.code}</title>
    <style>@page{size:A6;margin:7mm}body{font:14px Arial,sans-serif;color:#111;margin:0}
    h1{font-size:21px;margin:0 0 6mm}h2{font-size:16px;margin:5mm 0 2mm}
    .box{border:2px solid #111;padding:5mm;overflow-wrap:anywhere}p{margin:2mm 0}ul{padding-left:5mm;margin:2mm 0}
    .code{font-weight:bold;font-size:16px}</style></head><body><div class="box">
    <h1>Lina Flowers</h1><p class="code">${data.code} · Paket ${data.parcelIndex + 1}/${data.parcelCount}</p>
    <h2>Penerima</h2><p><strong>${escapeHtml(destination.recipientName)}</strong> · ${escapeHtml(destination.phone)}</p>
    <p>${address}</p><h2>Isi paket</h2><ul>${lines}</ul></div></body></html>`;
}

export function cetakLabelPaketRetail(data: RetailParcelLabel) {
  const html = buatHtmlLabelPaketRetail(data);
  const tab = window.open("", "_blank", "width=600,height=800");
  if (!tab) return false;
  tab.opener = null;
  tab.addEventListener("load", () => tab.print(), { once: true });
  tab.document.open();
  tab.document.write(html);
  tab.document.close();
  return true;
}
