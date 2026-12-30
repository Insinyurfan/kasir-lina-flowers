"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { cetakLabelPaketRetail, type RetailLabelDestination } from "@/lib/retailParcelLabel";
import type { ParcelSnapshot } from "@/lib/retailFulfillment";

type ItemWork = { preparedQty: number; qcQty: number; version: number; note: string;
  events: { id: number; preparedQty: number; qcQty: number; actorName: string; note: string; createdAt: string }[] };
type Item = { id: number; productId: number; variantId: number | null; productName: string;
  variantName: string | null; quantity: number; fulfillment: string; mtoMin: number | null;
  mtoMax: number | null; work: ItemWork | null };
type ParcelWork = { parcelIndex: number; status: string; version: number;
  actualWeightGrams: number; lengthMm: number; widthMm: number; heightMm: number;
  pickupPlannedAt: string | null; pickupReference: string | null;
  events: { id: number; status: string; note: string; actorName: string; createdAt: string }[] };
type Order = { code: string; status: string; paymentHold: boolean; refundBlocked: boolean;
  destination: RetailLabelDestination; parcels: ParcelSnapshot[] | null; items: Item[];
  parcelWorks: ParcelWork[]; shipments: { parcelIndex: number; trackingNumber: string }[];
  summary: { totalPieces: number; preparedPieces: number; qcPieces: number; qcReady: boolean;
    packedCount: number; parcelCount: number; packedReady: boolean; fulfillmentStatus: string } };
const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900";
const button = "rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50";
const statusLabel: Record<string, string> = { UNPACKED: "Dibuka kembali", PACKED: "Dikemas",
  PICKUP_BOOKED: "Pickup dijadwalkan", PICKUP_FAILED: "Pickup gagal", PICKED_UP: "Diserahkan ke kurir",
  DELIVERED: "Selesai", RETURNED: "Retur" };
const roleSnapshot = () => {
  try { const role = getSavedUserSession<{ role: string }>()?.role;
    return role === "Owner" || role === "Admin" ? role : ""; } catch { return ""; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};

function ItemEditor({ order, item, onSaved }: { order: Order; item: Item; onSaved: () => Promise<void> }) {
  const [preparedQty, setPreparedQty] = useState(String(item.work?.preparedQty ?? 0));
  const [qcQty, setQcQty] = useState(String(item.work?.qcQty ?? 0));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/produksi-retail", { method: "PUT", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code, itemId: item.id,
          preparedQty: Number(preparedQty), qcQty: Number(qcQty), note,
          expectedVersion: item.work?.version ?? null }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Progres belum tersimpan.");
      await onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Progres belum tersimpan."); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{item.productName}{item.variantName ? ` · ${item.variantName}` : ""}</h3>
      <span className="text-sm">{item.quantity} pcs · {item.fulfillment === "MTO" ? "MTO" : "Barang siap"}</span></div>
    {item.fulfillment === "MTO" && item.mtoMin !== null && <p className="mt-1 text-xs text-slate-600">Estimasi saat order: {item.mtoMin}–{item.mtoMax} hari produksi.</p>}
    <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Disiapkan (pcs)
      <input className={field} type="number" min="0" max={item.quantity} step="1" required value={preparedQty}
        onChange={event => setPreparedQty(event.target.value)} /></label>
      <label className="text-sm font-semibold">Lolos QC (pcs)
        <input className={field} type="number" min="0" max={item.quantity} step="1" required value={qcQty}
          onChange={event => setQcQty(event.target.value)} /></label></div>
    <label className="mt-3 block text-sm font-semibold">Catatan atau alasan koreksi
      <input className={field} maxLength={500} value={note} onChange={event => setNote(event.target.value)}
        placeholder="Wajib bila jumlah dikurangi" /></label>
    <button className={`${button} mt-3`} disabled={busy || order.status !== "PAID" || order.paymentHold || order.refundBlocked ||
      order.shipments.length > 0 || order.parcelWorks.some(parcel => parcel.status !== "UNPACKED")}>Simpan progres</button>
    {item.work?.events.length ? <details className="mt-3 text-xs text-slate-600"><summary>Riwayat QC</summary>
      <ul className="mt-2 space-y-1">{item.work.events.map(row => <li key={row.id}>{new Date(row.createdAt).toLocaleString("id-ID")} · {row.actorName}: {row.preparedQty}/{row.qcQty} pcs {row.note && `· ${row.note}`}</li>)}</ul>
    </details> : null}
    {message && <p role="status" className="mt-2 text-sm text-amber-900">{message}</p>}
  </form>;
}

function ParcelEditor({ order, index, role, onSaved }: { order: Order; index: number; role: string;
  onSaved: () => Promise<void> }) {
  const current = order.parcelWorks.find(row => row.parcelIndex === index);
  const [weight, setWeight] = useState(current?.actualWeightGrams.toString() ?? "");
  const [length, setLength] = useState(current?.lengthMm.toString() ?? "");
  const [width, setWidth] = useState(current?.widthMm.toString() ?? "");
  const [height, setHeight] = useState(current?.heightMm.toString() ?? "");
  const [pickupTime, setPickupTime] = useState("");
  const [pickupReference, setPickupReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (action: string) => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/produksi-retail", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: order.code,
          parcelIndex: index, action, expectedVersion: current?.version ?? null, note,
          ...(action === "PACK" ? { actualWeightGrams: Number(weight), lengthMm: Number(length),
            widthMm: Number(width), heightMm: Number(height) } : {}),
          ...(action === "BOOK" ? { pickupPlannedAt: new Date(pickupTime).toISOString(), pickupReference } : {}),
        }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Paket belum tersimpan.");
      await onSaved();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Paket belum tersimpan."); }
    finally { setBusy(false); }
  };
  const printLabel = () => {
    if (!order.parcels || !current || current.status === "UNPACKED") return;
    try {
      if (!cetakLabelPaketRetail({ code: order.code, parcelIndex: index,
        parcelCount: order.parcels.length, destination: order.destination,
        allocations: order.parcels[index].allocations, items: order.items }))
        setMessage("Izinkan jendela cetak pada browser.");
    } catch { setMessage("Label belum dapat dibuat dari snapshot paket."); }
  };
  const allResi = order.shipments.length === order.summary.parcelCount;
  const blocked = busy || order.paymentHold || order.refundBlocked || order.status !== "PAID";
  return <div className="rounded-xl border border-pink-100 bg-white p-4">
    <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">Paket {index + 1}/{order.summary.parcelCount}</h3>
      <span className="text-sm">{current ? statusLabel[current.status] ?? current.status : "Belum dikemas"}</span></div>
    <ul className="mt-2 list-disc pl-5 text-sm">{order.parcels?.[index].allocations.map((allocation, n) => {
      const item = order.items.find(row => row.productId === allocation.productId && row.variantId === allocation.variantId);
      return <li key={n}>{item?.productName ?? "Barang"}{item?.variantName ? ` · ${item.variantName}` : ""} × {allocation.quantity} pcs</li>;
    })}</ul>
    {(!current || ["UNPACKED", "PACKED"].includes(current.status)) && !order.shipments.length && <div className="mt-3">
      <p className="text-sm font-semibold">Ukuran dan berat fisik paket</p>
      <div className="grid gap-2 sm:grid-cols-4"><label className="text-xs">Berat gram<input className={field} type="number" min="1" value={weight} onChange={event => setWeight(event.target.value)} /></label>
        <label className="text-xs">Panjang mm<input className={field} type="number" min="1" value={length} onChange={event => setLength(event.target.value)} /></label>
        <label className="text-xs">Lebar mm<input className={field} type="number" min="1" value={width} onChange={event => setWidth(event.target.value)} /></label>
        <label className="text-xs">Tinggi mm<input className={field} type="number" min="1" value={height} onChange={event => setHeight(event.target.value)} /></label></div>
      <button type="button" onClick={() => void submit("PACK")} disabled={blocked || !order.summary.qcReady}
        className={`${button} mt-3`}>{current?.status === "PACKED" ? "Perbarui ukuran" : "Tandai dikemas"}</button>
      {current?.status === "PACKED" && <button type="button" onClick={() => void submit("UNPACK")}
        disabled={blocked || !note.trim()} className="ml-2 mt-3 rounded-xl border border-slate-300 px-4 py-2 font-semibold disabled:opacity-50">Buka kemasan</button>}
    </div>}
    <button type="button" onClick={printLabel} disabled={!current || current.status === "UNPACKED"}
      className="mt-3 rounded-xl border border-pink-300 px-4 py-2 font-semibold text-pink-700 disabled:opacity-50">Cetak label paket</button>
    {role === "Owner" && current && ["PACKED", "PICKUP_FAILED"].includes(current.status) && allResi && <div className="mt-3 grid gap-2 sm:grid-cols-2">
      <label className="text-sm">Jadwal pickup<input className={field} type="datetime-local" value={pickupTime}
        onChange={event => setPickupTime(event.target.value)} /></label>
      <label className="text-sm">Rujukan pickup<input className={field} maxLength={200} value={pickupReference}
        onChange={event => setPickupReference(event.target.value)} /></label>
      <button type="button" disabled={blocked || !pickupTime || !pickupReference.trim()} onClick={() => void submit("BOOK")}
        className={button}>Catat jadwal pickup</button></div>}
    {role === "Owner" && current?.status === "PICKUP_BOOKED" && <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={blocked} onClick={() => void submit("PICKED_UP")} className={button}>Diserahkan ke kurir</button>
      <button type="button" disabled={blocked || !note.trim()} onClick={() => void submit("PICKUP_FAILED")}
        className="rounded-xl border border-amber-400 px-4 py-2 font-semibold disabled:opacity-50">Pickup gagal</button></div>}
    {role === "Owner" && current?.status === "PICKED_UP" && <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={blocked || !note.trim()} onClick={() => void submit("DELIVERED")} className={button}>Konfirmasi selesai</button>
      <button type="button" disabled={blocked || !note.trim()} onClick={() => void submit("RETURNED")}
        className="rounded-xl border border-amber-400 px-4 py-2 font-semibold disabled:opacity-50">Catat retur</button></div>}
    <label className="mt-3 block text-sm font-semibold">Catatan/bukti tindakan<input className={field} maxLength={500}
      value={note} onChange={event => setNote(event.target.value)} placeholder="Wajib untuk buka, gagal, selesai atau retur" /></label>
    {current?.events.length ? <details className="mt-3 text-xs text-slate-600"><summary>Riwayat paket</summary>
      <ul className="mt-2 space-y-1">{current.events.map(row => <li key={row.id}>{new Date(row.createdAt).toLocaleString("id-ID")} · {row.actorName}: {statusLabel[row.status] ?? row.status} {row.note && `· ${row.note}`}</li>)}</ul>
    </details> : null}
    {message && <p role="status" className="mt-2 text-sm text-amber-900">{message}</p>}
  </div>;
}

export default function RetailProductionPage() {
  const role = useSyncExternalStore(subscribe, roleSnapshot, () => "");
  const [orders, setOrders] = useState<Order[]>([]);
  const [code, setCode] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const load = async () => {
    const response = await fetch("/api/produksi-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Antrean produksi belum dapat dimuat.");
    const list = await response.json() as Order[];
    if (!code) { setOrders(list); return; }
    const selectedResponse = await fetch("/api/produksi-retail?code=" + encodeURIComponent(code), { cache: "no-store" });
    if (!selectedResponse.ok) throw Error("Pesanan belum dapat dimuat ulang.");
    const selected = await selectedResponse.json() as Order;
    setOrders([selected, ...list.filter(row => row.code !== code)]);
  };
  useEffect(() => { if (!role) return; let active = true;
    fetch("/api/produksi-retail", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw Error(); return response.json(); }).then(data => { if (active) setOrders(data); })
      .catch(() => { if (active) setMessage("Antrean produksi belum dapat dimuat."); });
    return () => { active = false; };
  }, [role]);
  const selected = orders.find(row => row.code === code);
  const find = async (event: FormEvent) => {
    event.preventDefault(); setMessage("");
    try { const response = await fetch("/api/produksi-retail?code=" + encodeURIComponent(search.trim().toUpperCase()), { cache: "no-store" });
      const data = await response.json(); if (!response.ok) throw Error(data.error ?? "Pesanan tidak ditemukan.");
      setOrders(current => [data, ...current.filter(row => row.code !== data.code)]); setCode(data.code);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pesanan tidak ditemukan."); }
  };
  if (!role) return <main className="p-6"><h1 className="text-2xl font-bold">Produksi retail</h1><p>Halaman ini khusus Owner dan Admin.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-800">
    <div><h1 className="text-3xl font-black text-rose-950">Produksi dan pemenuhan retail</h1>
      <p className="mt-2 text-sm text-slate-600">Jumlah, QC, kemasan dan pickup dicatat manual. Tidak ada tugas pengrajin atau upah otomatis. <Link href="/pengiriman-retail" className="font-bold text-pink-700 underline">Buka resi dan ongkir</Link>.</p></div>
    <form onSubmit={find} className="flex flex-wrap gap-2"><input className="rounded-xl border border-slate-300 px-3 py-2 uppercase" value={search}
      onChange={event => setSearch(event.target.value)} aria-label="Cari kode order retail" placeholder="LF-XXXXXXXXXXXX" required maxLength={15} />
      <button className={button}>Cari</button></form>
    <label className="block text-sm font-semibold">Antrean 50 order lunas terbaru<select className={field} value={code} onChange={event => { setCode(event.target.value); setMessage(""); }}>
      <option value="">Pilih order</option>{orders.map(row => <option key={row.code} value={row.code}>{row.code} · QC {row.summary.qcPieces}/{row.summary.totalPieces} pcs · paket {row.summary.packedCount}/{row.summary.parcelCount}</option>)}</select></label>
    {orders.length === 0 && <p>Belum ada pesanan retail lunas.</p>}
    {message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
    {selected && <section className="space-y-5"><div className="rounded-xl bg-rose-50 p-4"><h2 className="text-xl font-bold">{selected.code}</h2>
      <p className="mt-1">Disiapkan {selected.summary.preparedPieces}/{selected.summary.totalPieces} pcs · QC {selected.summary.qcPieces}/{selected.summary.totalPieces} pcs · Paket {selected.summary.packedCount}/{selected.summary.parcelCount}</p>
      <p className="text-sm">Status manual: {selected.summary.fulfillmentStatus}</p>
      {(selected.paymentHold || selected.refundBlocked) && <p className="mt-2 text-sm font-semibold text-amber-900">Pemenuhan ditahan untuk pemeriksaan pembayaran/refund.</p>}
      {!selected.parcels && <p className="mt-2 text-sm font-semibold text-red-800">Snapshot paket tidak sah. Hubungi Owner.</p>}</div>
      <div className="space-y-3"><h2 className="text-xl font-bold">Barang dan QC</h2>{selected.items.map(item => <ItemEditor key={`${item.id}:${item.work?.version ?? "new"}`}
        order={selected} item={item} onSaved={async () => { await load(); setMessage("Progres tersimpan."); }} />)}</div>
      {selected.parcels && <div className="space-y-3"><h2 className="text-xl font-bold">Paket dan pickup</h2>
        <p className="text-sm text-slate-600">Ukur paket nyata sebelum menandai dikemas. Setelah semua paket siap, catat ongkir dan resi di halaman Pengiriman Retail.</p>
        {selected.parcels.map((_, index) => <ParcelEditor key={`${selected.code}:${index}:${selected.parcelWorks.find(row => row.parcelIndex === index)?.version ?? "new"}`}
          order={selected} index={index} role={role} onSaved={async () => { await load(); setMessage("Status paket tersimpan."); }} />)}</div>}
    </section>}
  </main>;
}
