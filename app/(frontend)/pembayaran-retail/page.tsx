"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { rupiah } from "@/lib/retailStorefront";

type Attempt = { providerOrderId: string; orderCode: string; orderStatus: string; paymentHold: boolean;
  status: string; amount: number; environment: string; createdAt: string; lastCheckedAt: string | null;
  anomalies: { id: number; reason: string; createdAt: string }[] };
const roleSnapshot = () => {
  try { return ["Owner", "Admin"].includes(getSavedUserSession<{ role: string }>()?.role ?? ""); }
  catch { return false; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};

export default function RetailPaymentsPage() {
  const allowed = useSyncExternalStore(subscribe, roleSnapshot, () => false);
  const [items, setItems] = useState<Attempt[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const load = async () => {
    const response = await fetch("/api/pembayaran-retail/rekonsiliasi", { cache: "no-store" });
    if (!response.ok) throw Error("Daftar pembayaran belum dapat dimuat.");
    setItems(await response.json());
  };
  useEffect(() => { if (!allowed) return; let active = true;
    fetch("/api/pembayaran-retail/rekonsiliasi", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw Error(); return response.json(); })
      .then(data => { if (active) setItems(data); })
      .catch(() => { if (active) setMessage("Daftar pembayaran belum dapat dimuat."); });
    return () => { active = false; };
  }, [allowed]);
  const check = async (providerOrderId: string) => {
    if (busy) return;
    setBusy(providerOrderId); setMessage("");
    try {
      const response = await fetch("/api/pembayaran-retail/rekonsiliasi", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ providerOrderId }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Status belum dapat diperiksa.");
      await load();
      setMessage(data.status === "UNCONFIRMED" ? "Provider belum mempunyai status pasti. Periksa kembali nanti." :
        `Hasil pemeriksaan ${providerOrderId}: ${data.status}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Status belum dapat diperiksa."); }
    finally { setBusy(null); }
  };
  if (!allowed) return <main className="p-6"><h1 className="text-2xl font-bold">Pembayaran retail</h1><p>Halaman ini khusus Owner dan Admin.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 text-slate-800">
    <div><h1 className="text-3xl font-black text-rose-950">Pembayaran retail</h1>
      <p className="mt-2 text-sm text-slate-600">Status dan anomali dari Midtrans. Pemeriksaan ulang tidak membuat tagihan baru.</p></div>
    <button type="button" className="rounded-xl border border-pink-300 bg-white px-4 py-2 font-bold text-pink-800"
      onClick={() => void load().catch(error => setMessage(error.message))}>Muat ulang</button>
    {message && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}
    {items.length === 0 ? <p className="rounded-xl bg-white p-5">Belum ada percobaan pembayaran.</p> :
      <div className="space-y-3">{items.map(item => <article key={item.providerOrderId}
        className="rounded-2xl border border-pink-100 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div>
          <h2 className="font-bold">{item.orderCode} · {rupiah(item.amount)}</h2>
          <p className="mt-1 break-all text-xs text-slate-600">{item.providerOrderId} · {item.environment}</p>
          <p className="mt-2 text-sm">Tagihan: <strong>{item.status}</strong> · Pesanan: <strong>{item.orderStatus}</strong></p>
          {item.paymentHold && <p className="mt-1 font-bold text-red-700">Pemenuhan ditahan karena anomali pembayaran.</p>}
        </div><button type="button" disabled={busy !== null}
          onClick={() => void check(item.providerOrderId)}
          className="rounded-xl bg-pink-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            {busy === item.providerOrderId ? "Memeriksa…" : "Periksa status resmi"}</button></div>
        {item.anomalies.length > 0 && <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-900">
          <h3 className="font-bold">Perlu tindak lanjut</h3>
          <ul className="mt-1 list-inside list-disc">{item.anomalies.map(anomaly =>
            <li key={anomaly.id}>{anomaly.reason}</li>)}</ul></div>}
        <p className="mt-3 text-xs text-slate-500">Dibuat {new Date(item.createdAt).toLocaleString("id-ID")} ·
          Pemeriksaan terakhir {item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleString("id-ID") : "belum ada"}</p>
      </article>)}</div>}
  </main>;
}
