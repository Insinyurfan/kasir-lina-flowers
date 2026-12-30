"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { RetailHeader } from "@/components/RetailHeader";
import { rupiah } from "@/lib/retailStorefront";

type OrderView = { code: string; status: string; paymentHold?: boolean; createdAt: string; total: number;
  fulfillment?: { status: string; parcels: { parcelIndex: number; status: string }[] };
  paymentAvailable?: boolean; payment?: { status: string; redirectUrl: string | null } | null;
  refunds?: { status: string; amount: number; confirmedAt: string | null }[];
  items: { productName: string; variantName: string | null; quantity: number; subtotal: number }[];
  shipments: { parcelIndex: number; courierName: string; trackingNumber: string; trackingUrl: string }[] };
const statusLabel: Record<string, string> = { WAITING_PAYMENT: "Menunggu pembayaran",
  PAID: "Pembayaran terverifikasi", CANCELLED: "Dibatalkan", EXPIRED: "Kedaluwarsa" };
const fulfillmentLabel: Record<string, string> = { NOT_STARTED: "Belum masuk proses fisik",
  ON_HOLD: "Pemenuhan sedang ditinjau toko", PRODUCTION: "Barang sedang disiapkan",
  READY_FOR_PACKING: "Barang siap dikemas", PACKED: "Paket sudah dikemas",
  PICKUP_BOOKED: "Penjemputan kurir dijadwalkan", PICKUP_FAILED: "Penjemputan belum berhasil",
  PICKED_UP: "Paket diserahkan ke kurir", DELIVERED: "Pengiriman dinyatakan selesai oleh toko",
  RETURNED: "Paket kembali ke toko" };

export default function RetailOrderTrackingPage() {
  const [code, setCode] = useState("");
  const [guestToken, setGuestToken] = useState("");
  const [order, setOrder] = useState<OrderView | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const startPayment = async () => {
    if (!order || paymentBusy) return;
    setPaymentBusy(true); setPaymentMessage("");
    try {
      const response = await fetch("/api/pembayaran-retail/mulai", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code,
          guestToken: guestToken.trim().toLowerCase() }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Pembayaran belum dapat dimulai.");
      let redirectUrl: string | null = null;
      if (typeof data.redirectUrl === "string") {
        const url = new URL(data.redirectUrl);
        if (url.protocol !== "https:" || !["app.sandbox.midtrans.com", "app.midtrans.com"].includes(url.hostname))
          throw Error("Tautan pembayaran tidak sah.");
        redirectUrl = url.toString();
      }
      setOrder(current => current && { ...current, payment: { status: data.status, redirectUrl } });
      if (!redirectUrl) setPaymentMessage("Status pembayaran perlu diperiksa toko. Jangan membuat pesanan baru dahulu.");
    } catch (error) { setPaymentMessage(error instanceof Error ? error.message : "Pembayaran belum dapat dimulai."); }
    finally { setPaymentBusy(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setOrder(null); setMessage(""); setPaymentMessage("");
    try {
      const response = await fetch("/api/pesanan-online/lacak", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code.trim().toUpperCase(),
          guestToken: guestToken.trim().toLowerCase() }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Pesanan belum dapat dibuka.");
      if (typeof data.code !== "string" || !Array.isArray(data.items)) throw Error("Respons pelacakan tidak sah.");
      setOrder(data);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pelacakan belum dapat dimuat."); }
    finally { setBusy(false); }
  };
  return <div className="min-h-screen bg-pink-50 text-slate-800"><RetailHeader />
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6"><Link href="/toko" className="font-bold text-pink-700 underline">Kembali ke etalase</Link>
      <h1 className="mt-5 text-3xl font-black text-rose-950">Lacak pesanan retail</h1>
      <p className="mt-2 text-sm text-slate-600">Masukkan kode pesanan dan kunci akses pribadi dari konfirmasi checkout. Untuk permintaan manual/grosir, gunakan <Link href="/lacak" className="text-pink-700 underline">pelacakan permintaan</Link>.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-pink-100 bg-white p-5">
        <label className="block text-sm font-semibold">Kode pesanan
          <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 uppercase" value={code}
            onChange={event => { setCode(event.target.value); setOrder(null); }} placeholder="LF-XXXXXXXXXXXX" required maxLength={15} autoComplete="off" /></label>
        <label className="block text-sm font-semibold">Kunci akses pribadi
          <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" type="password"
            value={guestToken} onChange={event => { setGuestToken(event.target.value); setOrder(null); }}
            required minLength={64} maxLength={64} autoComplete="off" /></label>
        <button className="rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50" disabled={busy} type="submit">{busy ? "Memeriksa…" : "Buka pesanan"}</button>
        {message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
      </form>
      {order && <section className="mt-6 space-y-5 rounded-2xl border border-pink-100 bg-white p-5" aria-label="Rincian pesanan retail">
        <div><h2 className="text-xl font-bold text-rose-950">{order.code}</h2>
          <p className="mt-1 text-sm">{order.paymentHold ? "Pembayaran sedang ditinjau toko" : statusLabel[order.status] ?? order.status}</p>
          {order.status === "WAITING_PAYMENT" && <p className="mt-1 text-sm text-slate-600">Pesanan belum masuk produksi dan belum dikirim.</p>}</div>
        {order.status === "PAID" && order.fulfillment && <div className="rounded-xl bg-rose-50 p-4 text-sm">
          <h3 className="font-bold">Kemajuan pesanan</h3>
          <p className="mt-1">{fulfillmentLabel[order.fulfillment.status] ?? "Sedang ditinjau toko"}</p>
          <p className="mt-1 text-xs text-slate-600">Status ini dicatat toko secara manual. Detail perjalanan terbaru tersedia melalui tautan resmi kurir pada resi.</p>
        </div>}
        {order.status === "WAITING_PAYMENT" && <div className="rounded-xl bg-pink-50 p-4 text-sm">
          <h3 className="font-bold">Pembayaran</h3>
          {order.payment?.redirectUrl ? <a href={order.payment.redirectUrl} target="_blank" rel="noopener noreferrer"
            className="mt-2 inline-block font-bold text-pink-700 underline">Buka pembayaran Midtrans</a> :
            order.payment ? <p className="mt-2">Tagihan sedang diverifikasi. Hubungi toko bila status tidak berubah.</p> :
            order.paymentAvailable ? <button type="button" onClick={() => void startPayment()} disabled={paymentBusy}
              className="mt-2 rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">{paymentBusy ? "Menyiapkan…" : "Mulai pembayaran"}</button> :
            <p className="mt-2">Pembayaran online belum dibuka.</p>}
          {paymentMessage && <p role="status" className="mt-2 text-amber-900">{paymentMessage}</p>}
          <p className="mt-2 text-xs text-slate-600">Kembalilah ke halaman ini untuk melihat status terverifikasi dari server. Kembali dari halaman bayar belum berarti pesanan lunas.</p>
        </div>}
        {!!order.refunds?.length && <div className="rounded-xl bg-amber-50 p-4 text-sm">
          <h3 className="font-bold">Pengembalian dana</h3>
          <ul className="mt-2 space-y-2">{order.refunds.map((refund, index) =>
            <li key={index}>{refund.status === "CONFIRMED" && refund.confirmedAt ?
              `Dikonfirmasi provider: ${rupiah(refund.amount)}` :
              refund.status === "REJECTED" ? "Permintaan ditolak toko" :
              "Permintaan sedang ditinjau atau menunggu konfirmasi provider"}</li>)}</ul>
        </div>}
        <div><h3 className="font-bold">Barang</h3><ul className="mt-2 space-y-2">{order.items.map((item, index) =>
          <li key={index} className="flex justify-between gap-4 border-b border-slate-100 pb-2 text-sm"><span>{item.productName}{item.variantName ? ` · ${item.variantName}` : ""} × {item.quantity}</span><strong>{rupiah(item.subtotal)}</strong></li>)}</ul>
          <p className="mt-3 flex justify-between text-lg font-bold"><span>Total disetujui</span><span>{rupiah(order.total)}</span></p></div>
        <div><h3 className="font-bold">Pelacakan paket</h3>
          {order.shipments.length === 0 ? <p className="mt-1 text-sm text-slate-600">Belum ada resi yang dicatat toko.</p> :
            <ul className="mt-2 space-y-3">{order.shipments.map(shipment => <li key={shipment.parcelIndex} className="rounded-xl bg-pink-50 p-3 text-sm">
              <p className="font-bold">Paket {shipment.parcelIndex + 1} · {shipment.courierName}</p>
              <p className="mt-1 break-all">Resi: {shipment.trackingNumber}</p>
              <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-bold text-pink-700 underline">Buka pelacakan kurir</a>
            </li>)}</ul>}
          <p className="mt-2 text-xs text-slate-600">Resi dan tautan diisi toko secara manual. Status paket tidak diperbarui otomatis di sini.</p></div>
      </section>}
    </main></div>;
}
