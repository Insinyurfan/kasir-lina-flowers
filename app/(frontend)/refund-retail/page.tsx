"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { rupiah } from "@/lib/retailStorefront";

type Refund = { id: string; orderCode: string; orderStatus: string; paymentHold: boolean;
  shipped: boolean; status: string; version: number; reason: string; decisionReason: string | null;
  amount: number; amountGoods: number; amountPacking: number; amountShipping: number;
  maximum: { amountGoods: number; amountPacking: number; amountShipping: number };
  requestedByName: string; decidedByName: string | null; createdAt: string;
  bankConfirmedAt: string | null; fulfillmentReleasedAt: string | null };
const role = () => { try { return getSavedUserSession<{ role: string }>()?.role ?? ""; } catch { return ""; } };
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};
const labels: Record<string, string> = { REQUESTED: "Menunggu keputusan Owner", APPROVED: "Disetujui, belum dikirim",
  REJECTED: "Ditolak", SUBMITTING: "Instruksi dikirim", UNKNOWN: "Status belum pasti",
  ACCEPTED: "Diterima Midtrans, menunggu konfirmasi", CONFIRMED: "Dikonfirmasi provider",
  MANUAL_REVIEW: "Perlu penanganan manual", REVIEW: "Perlu tinjauan" };

export default function RetailRefundPage() {
  const currentRole = useSyncExternalStore(subscribe, role, () => "");
  const allowed = ["Owner", "Admin"].includes(currentRole);
  const owner = currentRole === "Owner";
  const [items, setItems] = useState<Refund[]>([]);
  const [code, setCode] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [decisionReason, setDecisionReason] = useState("");
  const [goods, setGoods] = useState("0");
  const [packing, setPacking] = useState("0");
  const [shipping, setShipping] = useState("0");
  const [shipmentReviewed, setShipmentReviewed] = useState(false);
  const [operationalReason, setOperationalReason] = useState("");
  const load = async () => {
    const response = await fetch("/api/refund-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Daftar refund belum dapat dimuat.");
    setItems(await response.json());
  };
  useEffect(() => { if (!allowed) return; let active = true;
    fetch("/api/refund-retail", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw Error(); return response.json();
    }).then(data => { if (active) setItems(data); })
      .catch(() => { if (active) setMessage("Daftar refund belum dapat dimuat."); });
    return () => { active = false; };
  }, [allowed]);
  const create = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/refund-retail", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: crypto.randomUUID(),
          code: code.trim().toUpperCase(), reason: reason.trim() }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Permintaan belum dapat dibuat.");
      setCode(""); setReason(""); await load(); setMessage("Permintaan dicatat untuk keputusan Owner.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Permintaan belum dapat dibuat."); }
    finally { setBusy(false); }
  };
  const decide = async (item: Refund, decision: "APPROVE" | "REJECT") => {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/refund-retail", { method: "PATCH", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id,
          expectedVersion: item.version, decision, decisionReason: decisionReason.trim(),
          amountGoods: decision === "APPROVE" ? Number(goods) : 0,
          amountPacking: decision === "APPROVE" ? Number(packing) : 0,
          amountShipping: decision === "APPROVE" ? Number(shipping) : 0,
          shipmentReviewed }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Keputusan belum dapat disimpan.");
      await load(); setSelected(null);
      setMessage(decision === "APPROVE" ? "Nominal disetujui. Dana belum dikirim atau dikembalikan." :
        "Permintaan refund ditolak dan tercatat.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Keputusan belum dapat disimpan."); }
    finally { setBusy(false); }
  };
  const act = async (item: Refund, endpoint: "eksekusi" | "rekonsiliasi" | "operasional",
    action?: "RELEASE" | "CLOSE") => {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const body = endpoint === "eksekusi" ? { id: item.id, expectedVersion: item.version } :
        endpoint === "operasional" ? { id: item.id, expectedVersion: item.version,
          action, reason: operationalReason.trim() } : { id: item.id };
      const response = await fetch(`/api/refund-retail/${endpoint}`, { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Tindakan belum dapat disimpan.");
      await load(); setOperationalReason("");
      setMessage(endpoint === "eksekusi" ? "Instruksi tercatat. Periksa status provider hingga dikonfirmasi." :
        endpoint === "rekonsiliasi" ? "Status provider diperiksa. Perhatikan hasil terkini." :
        action === "CLOSE" ? "Order ditutup oleh Owner." : "Pemenuhan dapat dilanjutkan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Tindakan gagal."); }
    finally { setBusy(false); }
  };
  if (!allowed) return <main className="p-6"><h1 className="text-2xl font-bold">Refund retail</h1>
    <p>Halaman ini khusus Owner dan Admin.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-800">
    <div><h1 className="text-3xl font-black text-rose-950">Refund retail</h1>
      <p className="mt-2 text-sm text-slate-600">Admin mencatat permintaan. Owner menyetujui nominal. Status selesai memerlukan konfirmasi resmi provider.</p></div>
    <form onSubmit={create} className="space-y-3 rounded-2xl border border-pink-100 bg-white p-5">
      <h2 className="text-lg font-bold">Catat permintaan pembeli</h2>
      <label className="block text-sm font-semibold">Kode pesanan
        <input value={code} onChange={event => setCode(event.target.value)} required maxLength={15}
          placeholder="LF-XXXXXXXXXXXX" className="mt-1 w-full rounded-xl border p-2 uppercase" /></label>
      <label className="block text-sm font-semibold">Alasan dari WhatsApp
        <textarea value={reason} onChange={event => setReason(event.target.value)} required maxLength={500}
          className="mt-1 min-h-20 w-full rounded-xl border p-2" /></label>
      <button disabled={busy} className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">Catat permintaan</button>
    </form>
    <button type="button" onClick={() => void load().catch(error => setMessage(error.message))}
      className="rounded-xl border border-pink-300 bg-white px-4 py-2 font-bold text-pink-800">Muat ulang</button>
    {message && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}
    {items.length === 0 ? <p className="rounded-xl bg-white p-5">Belum ada permintaan refund.</p> :
      <div className="space-y-3">{items.map(item => <article key={item.id} className="rounded-2xl border border-pink-100 bg-white p-5">
        <div className="flex flex-wrap justify-between gap-3"><div>
          <h2 className="text-lg font-bold">{item.orderCode}</h2>
          <p className="text-sm">{labels[item.status] ?? item.status} · {item.orderStatus}</p>
          <p className="mt-1 text-sm">{item.reason}</p>
          <p className="mt-1 text-xs text-slate-500">Dicatat {item.requestedByName} · {new Date(item.createdAt).toLocaleString("id-ID")}</p>
          {item.shipped && <p className="mt-2 font-bold text-amber-800">Sudah ada resi: tinjauan pengiriman wajib.</p>}
          {item.decisionReason && <p className="mt-2 text-sm">Keputusan: {item.decisionReason}</p>}
          {item.amount > 0 && <p className="mt-2 font-bold">Disetujui: {rupiah(item.amount)}
            <span className="block text-xs font-normal">Barang {rupiah(item.amountGoods)}, packing {rupiah(item.amountPacking)}, ongkir {rupiah(item.amountShipping)}</span></p>}
          {item.fulfillmentReleasedAt && <p className="mt-2 text-xs text-emerald-800">Keputusan operasional Owner tercatat.</p>}
        </div>{owner && item.status === "REQUESTED" && <button type="button"
          onClick={() => { setSelected(item.id === selected ? null : item.id); setDecisionReason("");
            setGoods("0"); setPacking("0"); setShipping("0"); setShipmentReviewed(false); }}
          className="rounded-xl border border-pink-300 px-3 py-2 font-bold text-pink-800">Beri keputusan</button>}</div>
        {owner && selected === item.id && item.status === "REQUESTED" && <div className="mt-4 space-y-3 border-t pt-4">
          <p className="text-sm">Batas awal: barang {rupiah(item.maximum.amountGoods)}, packing {rupiah(item.maximum.amountPacking)}, ongkir {rupiah(item.maximum.amountShipping)}. Refund lain yang masih berjalan mengurangi sisa; server memeriksa ulang saat disetujui.</p>
          <div className="grid gap-3 sm:grid-cols-3">{([
            ["Barang", goods, setGoods], ["Packing", packing, setPacking], ["Ongkir", shipping, setShipping],
          ] as const).map(([label, value, setValue]) => <label key={label} className="text-sm font-semibold">{label} (Rp)
            <input type="number" min="0" step="1" value={value} onChange={event => setValue(event.target.value)}
              className="mt-1 w-full rounded-xl border p-2" /></label>)}</div>
          <label className="block text-sm font-semibold">Alasan keputusan
            <textarea value={decisionReason} onChange={event => setDecisionReason(event.target.value)} maxLength={500}
              className="mt-1 min-h-20 w-full rounded-xl border p-2" /></label>
          {item.shipped && <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={shipmentReviewed}
            onChange={event => setShipmentReviewed(event.target.checked)} />Saya sudah meninjau status pengiriman order ini.</label>}
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy || !decisionReason.trim()}
            onClick={() => void decide(item, "APPROVE")}
            className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">Setujui nominal</button>
            <button type="button" disabled={busy || !decisionReason.trim()} onClick={() => void decide(item, "REJECT")}
              className="rounded-xl border border-slate-300 px-4 py-2 font-bold disabled:opacity-50">Tolak</button></div>
        </div>}
        <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
          {owner && item.status === "APPROVED" && <button type="button" disabled={busy}
            onClick={() => void act(item, "eksekusi")}
            className="rounded-xl bg-pink-700 px-3 py-2 font-bold text-white disabled:opacity-50">Kirim instruksi refund</button>}
          {["SUBMITTING", "UNKNOWN", "ACCEPTED", "CONFIRMED", "REVIEW"].includes(item.status) &&
            <button type="button" disabled={busy} onClick={() => void act(item, "rekonsiliasi")}
              className="rounded-xl border border-pink-300 px-3 py-2 font-bold text-pink-800 disabled:opacity-50">Periksa status provider</button>}
        </div>
        {owner && item.status === "CONFIRMED" && !item.fulfillmentReleasedAt && item.orderStatus === "PAID" &&
          <div className="mt-3 space-y-2 rounded-xl bg-amber-50 p-3">
            <label className="block text-sm font-semibold">Alasan keputusan operasional
              <textarea value={operationalReason} onChange={event => setOperationalReason(event.target.value)}
                maxLength={500} className="mt-1 w-full rounded-lg border p-2" /></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy || !operationalReason.trim()}
                onClick={() => void act(item, "operasional", "RELEASE")}
                className="rounded-xl border border-emerald-300 px-3 py-2 font-bold text-emerald-800 disabled:opacity-50">Lanjutkan pemenuhan refund parsial</button>
              {!item.shipped && <button type="button" disabled={busy || !operationalReason.trim()}
                onClick={() => void act(item, "operasional", "CLOSE")}
                className="rounded-xl border border-rose-300 px-3 py-2 font-bold text-rose-800 disabled:opacity-50">Tutup order refund penuh</button>}
            </div>
          </div>}
      </article>)}</div>}
  </main>;
}
