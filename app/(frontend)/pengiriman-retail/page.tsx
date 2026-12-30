"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";

type Shipment = { parcelIndex: number; courierName: string; trackingNumber: string; trackingUrl: string; version: number };
type ShippingCost = { parcelIndex: number; actualFee: number; reference: string; version: number;
  events: { id: number; actualFee: number; reference: string; actorName: string; createdAt: string }[] };
type ShippingSummary = { quotedGross: number; baseQuote: number; surcharge: number; surchargePolicyVersion: number | null;
  promoShipping: number; customerNet: number;
  actualTotal: number | null; differenceFromQuote: number | null; businessContribution: number | null;
  excess: number | null; complete: boolean; approved: boolean; ready: boolean };
type Order = { code: string; status: string; paymentHold: boolean; parcelCount: number;
  shipments: Shipment[]; shippingCosts: ShippingCost[]; shippingCostRevision: number;
  fulfillmentSummary?: { qcReady: boolean; packedReady: boolean; packedCount: number };
  shippingSummary: ShippingSummary; shippingCostApproval: { reason: string; approvedByName: string; approvedAt: string } | null };
const fieldClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2";
const money = (amount: number) => `Rp${amount.toLocaleString("id-ID")}`;
const ownerSnapshot = () => {
  try { return getSavedUserSession<{ role: string }>()?.role === "Owner"; } catch { return false; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};

function ShipmentEditor({ order, index, onSaved }: { order: Order; index: number; onSaved: () => Promise<void> }) {
  const current = order.shipments.find(item => item.parcelIndex === index);
  const [courierName, setCourierName] = useState(current?.courierName ?? "");
  const [trackingNumber, setTrackingNumber] = useState(current?.trackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(current?.trackingUrl ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/pesanan-online/pengiriman", { method: "PUT", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code, parcelIndex: index,
          courierName, trackingNumber, trackingUrl, expectedVersion: current?.version ?? null }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Resi belum tersimpan.");
      await onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Resi belum tersimpan."); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="rounded-xl border border-slate-200 p-4">
    <h3 className="font-bold">Paket {index + 1} {current ? `· versi ${current.version}` : "· belum ada resi"}</h3>
    <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Kurir
      <input className={fieldClass} value={courierName} onChange={event => setCourierName(event.target.value)} required maxLength={100} /></label>
      <label className="text-sm font-semibold">Nomor resi
        <input className={fieldClass} value={trackingNumber} onChange={event => setTrackingNumber(event.target.value)} required maxLength={80} /></label>
      <label className="text-sm font-semibold sm:col-span-2">Tautan lacak HTTPS dari kurir
        <input className={fieldClass} type="url" value={trackingUrl} onChange={event => setTrackingUrl(event.target.value)} required maxLength={1000} placeholder="https://…" /></label></div>
    <p className="mt-2 text-xs text-slate-600">Periksa domain resmi kurir sebelum menyimpan. Tautan ini akan terlihat oleh pembeli yang memiliki kunci akses.</p>
    <button type="submit" disabled={busy || order.status !== "PAID" || order.paymentHold || !order.shippingSummary.ready || !order.fulfillmentSummary?.packedReady} className="mt-3 rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">Simpan resi</button>
    {order.status !== "PAID" && <p className="mt-2 text-sm text-amber-800">Resi baru dapat dicatat setelah pembayaran terverifikasi.</p>}
    {order.status === "PAID" && !order.shippingSummary.ready && <p className="mt-2 text-sm text-amber-800">Lengkapi biaya seluruh paket dan setujui kelebihan ongkir sebelum mencatat resi.</p>}
    {order.status === "PAID" && !order.fulfillmentSummary?.packedReady && <p className="mt-2 text-sm text-amber-800">Selesaikan QC dan kemas semua paket di halaman Produksi Retail sebelum mencatat resi.</p>}
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </form>;
}

function CostEditor({ order, index, onSaved }: { order: Order; index: number; onSaved: () => Promise<void> }) {
  const current = order.shippingCosts.find(item => item.parcelIndex === index);
  const [amount, setAmount] = useState(current?.actualFee.toString() ?? "");
  const [reference, setReference] = useState(current?.reference ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/pesanan-online/rekonsiliasi", { method: "PUT", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code, parcelIndex: index,
          actualFee: Number(amount), reference, expectedVersion: current?.version ?? null }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Biaya kurir belum tersimpan.");
      await onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Biaya kurir belum tersimpan."); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="rounded-xl border border-slate-200 p-4">
    <h3 className="font-bold">Biaya kurir paket {index + 1}</h3>
    <div className="mt-2 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Ongkir aktual (Rp)
      <input className={fieldClass} type="number" min="0" max="100000000" step="1" required value={amount}
        onChange={event => setAmount(event.target.value)} /></label>
      <label className="text-sm font-semibold">Rujukan tagihan/quote kurir
        <input className={fieldClass} required maxLength={200} value={reference}
          onChange={event => setReference(event.target.value)} /></label></div>
    <button type="submit" disabled={busy || order.status !== "PAID" || order.paymentHold || order.shipments.length > 0}
      className="mt-3 rounded-xl border border-pink-300 px-4 py-2 font-bold text-pink-700 disabled:opacity-50">Simpan biaya</button>
    {current?.events.length ? <details className="mt-3 text-xs text-slate-600"><summary>Riwayat biaya</summary>
      <ul className="mt-2 space-y-1">{current.events.map(item => <li key={item.id}>{new Date(item.createdAt).toLocaleString("id-ID")} · {item.actorName} · {money(item.actualFee)} · {item.reference}</li>)}</ul>
    </details> : null}
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </form>;
}

function CostSummary({ order, onSaved }: { order: Order; onSaved: () => Promise<void> }) {
  const summary = order.shippingSummary;
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const approve = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/pesanan-online/rekonsiliasi", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code,
          expectedRevision: order.shippingCostRevision, reason }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Persetujuan belum tersimpan.");
      await onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Persetujuan belum tersimpan."); }
    finally { setBusy(false); }
  };
  return <section className="rounded-xl bg-rose-50 p-4 text-sm">
    <h3 className="font-bold">Rekonsiliasi ongkir</h3>
    <dl className="mt-2 grid grid-cols-2 gap-2"><dt>Tarif dasar kurir</dt><dd className="text-right">{money(summary.baseQuote)}</dd>
      <dt>Tambahan ongkir</dt><dd className="text-right">{money(summary.surcharge)}</dd>
      <dt>Ongkir yang ditagihkan</dt><dd className="text-right">{money(summary.quotedGross)}</dd>
      {summary.surchargePolicyVersion !== null && <><dt>Versi kebijakan</dt><dd className="text-right">{summary.surchargePolicyVersion}</dd></>}
      <dt>Diskon ongkir/promo</dt><dd className="text-right">{money(summary.promoShipping)}</dd>
      <dt>Dibayar pembeli untuk ongkir</dt><dd className="text-right">{money(summary.customerNet)}</dd>
      <dt>Tagihan kurir aktual</dt><dd className="text-right">{summary.actualTotal === null ? "Belum lengkap" : money(summary.actualTotal)}</dd>
      {summary.differenceFromQuote !== null && <><dt>Selisih dari tarif dasar</dt><dd className="text-right">{money(summary.differenceFromQuote)}</dd>
        <dt>Kontribusi ongkir setelah promo</dt><dd className="text-right">{money(summary.businessContribution ?? 0)}</dd></>}</dl>
    <p className="mt-3 font-semibold">{summary.ready ? "Siap untuk pencatatan resi" : summary.complete ?
      `Kelebihan ${money(summary.excess ?? 0)} menunggu persetujuan Owner` : "Biaya semua paket belum lengkap"}</p>
    {summary.approved && order.shippingCostApproval && <p className="mt-1">Disetujui {order.shippingCostApproval.approvedByName}: {order.shippingCostApproval.reason}</p>}
    {summary.complete && (summary.excess ?? 0) > 0 && !summary.approved && <form onSubmit={approve} className="mt-3">
      <label className="font-semibold">Alasan menyetujui selisih
        <textarea className={fieldClass} required maxLength={500} value={reason} onChange={event => setReason(event.target.value)} /></label>
      <button disabled={busy || order.shipments.length > 0} className="mt-2 rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">Setujui selisih</button>
    </form>}
    {message && <p role="status" className="mt-2">{message}</p>}
  </section>;
}

export default function RetailShipmentPage() {
  const isOwner = useSyncExternalStore(subscribe, ownerSnapshot, () => false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [code, setCode] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [newAccess, setNewAccess] = useState<{ code: string; guestToken: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const response = await fetch("/api/pesanan-online/pengiriman", { cache: "no-store" });
    if (!response.ok) throw Error("Daftar pesanan belum dapat dimuat.");
    const list = await response.json() as Order[];
    if (code) {
      const selectedResponse = await fetch("/api/pesanan-online/pengiriman?code=" + encodeURIComponent(code), { cache: "no-store" });
      if (!selectedResponse.ok) throw Error("Pesanan belum dapat dimuat ulang.");
      const selectedOrder = await selectedResponse.json() as Order;
      setOrders([selectedOrder, ...list.filter(item => item.code !== code)]);
    } else setOrders(list);
  };
  useEffect(() => { if (!isOwner) return; let active = true;
    fetch("/api/pesanan-online/pengiriman", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw Error(); return response.json(); })
      .then(data => { if (active) setOrders(data); })
      .catch(() => { if (active) setMessage("Daftar pesanan belum dapat dimuat."); });
    return () => { active = false; };
  }, [isOwner]);
  const selected = orders.find(order => order.code === code);
  const find = async (event: FormEvent) => {
    event.preventDefault(); setMessage(""); setNewAccess(null);
    try {
      const response = await fetch("/api/pesanan-online/pengiriman?code=" + encodeURIComponent(search.trim().toUpperCase()), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Pesanan tidak ditemukan.");
      setOrders(current => [data, ...current.filter(order => order.code !== data.code)]);
      setCode(data.code);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pesanan tidak ditemukan."); }
  };
  const rotate = async () => {
    if (!selected || busy || !window.confirm("Identitas pembeli sudah diverifikasi? Kunci lama langsung tidak berlaku.")) return;
    setBusy(true); setMessage(""); setNewAccess(null);
    try {
      const response = await fetch("/api/pesanan-online/akses", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: selected.code }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Kunci belum dapat diterbitkan.");
      setNewAccess(data);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kunci belum dapat diterbitkan."); }
    finally { setBusy(false); }
  };
  if (!isOwner) return <main className="p-6"><h1 className="text-2xl font-bold">Pengiriman retail</h1><p>Halaman ini khusus Owner.</p></main>;
  return <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-800">
    <div><h1 className="text-3xl font-black text-rose-950">Pengiriman dan akses retail</h1>
      <p className="mt-2 text-sm text-slate-600">Resi dicatat manual per paket. Daftar menampilkan 50 pesanan terbaru; gunakan kode untuk menemukan pesanan lama.</p></div>
    <form onSubmit={find} className="flex flex-wrap gap-2"><input className="rounded-xl border border-slate-300 px-3 py-2 uppercase" aria-label="Cari kode pesanan retail" value={search}
      onChange={event => setSearch(event.target.value)} placeholder="LF-XXXXXXXXXXXX" required maxLength={15} />
      <button className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white">Cari</button></form>
    <label className="block text-sm font-semibold">Pesanan terbaru
      <select className={fieldClass} value={code} onChange={event => { setCode(event.target.value); setNewAccess(null); setMessage(""); }}>
        <option value="">Pilih pesanan</option>{orders.map(order => <option key={order.code} value={order.code}>{order.code} · {order.status}</option>)}
      </select></label>
    {orders.length === 0 && <p>Belum ada pesanan online.</p>}
    {message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
    {selected && <section className="space-y-4 rounded-2xl border border-pink-100 bg-white p-5">
      <h2 className="text-xl font-bold">{selected.code} · {selected.status}</h2>
      <div><p className="text-sm">Bila pembeli kehilangan kunci, verifikasi identitasnya melalui kanal toko sebelum menerbitkan ulang.</p>
        <button type="button" disabled={busy} onClick={() => void rotate()} className="mt-2 rounded-xl border border-pink-300 px-4 py-2 font-bold text-pink-700 disabled:opacity-50">Terbitkan ulang kunci akses</button></div>
      {newAccess && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4"><p className="font-bold">Kunci baru hanya ditampilkan sekarang</p>
        <p className="mt-1 text-sm">Salin dan sampaikan secara pribadi setelah verifikasi pembeli. Kunci lama sudah dicabut. Berlaku sampai {new Date(newAccess.expiresAt).toLocaleDateString("id-ID")}.</p>
        <textarea className={`${fieldClass} break-all font-mono`} rows={3} readOnly value={newAccess.guestToken} onFocus={event => event.target.select()} /></div>}
      <CostSummary key={`${selected.code}:${selected.shippingCostRevision}`} order={selected} onSaved={async () => { await load(); setMessage("Persetujuan tersimpan."); }} />
      {Array.from({ length: selected.parcelCount }, (_, index) => <CostEditor key={`${selected.code}:${index}:${selected.shippingCosts.find(item => item.parcelIndex === index)?.version ?? "new"}`}
        order={selected} index={index} onSaved={async () => { await load(); setMessage("Biaya kurir tersimpan."); }} />)}
      {Array.from({ length: selected.parcelCount }, (_, index) => <ShipmentEditor key={`${selected.code}:${index}:${selected.shipments.find(item => item.parcelIndex === index)?.version ?? "new"}`}
        order={selected} index={index} onSaved={async () => { await load(); setMessage("Resi tersimpan."); }} />)}
    </section>}
  </main>;
}
