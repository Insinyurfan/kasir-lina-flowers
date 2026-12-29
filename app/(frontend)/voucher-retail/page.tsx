"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { rupiah } from "@/lib/retailStorefront";

type Voucher = { id: number; code: string; name: string; kind: "GOODS" | "SHIPPING"; amount: number;
  quota: number | null; active: boolean; startsAt: string | null; endsAt: string | null; version: number;
  reserved: number; redeemed: number };
type Draft = { code: string; name: string; kind: "GOODS" | "SHIPPING"; amount: string; quota: string;
  active: boolean; startsAt: string; endsAt: string };
const empty = (): Draft => ({ code: "", name: "", kind: "GOODS", amount: "", quota: "", active: false,
  startsAt: "", endsAt: "" });
const dateLocal = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const roleSnapshot = () => {
  try { return ["Owner", "Admin"].includes(getSavedUserSession<{ role: string }>()?.role ?? ""); }
  catch { return false; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};
const fieldClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2";

export default function RetailVoucherPage() {
  const allowed = useSyncExternalStore(subscribe, roleSnapshot, () => false);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [history, setHistory] = useState<{ orderCode: string; status: string; discount: number }[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const response = await fetch("/api/voucher-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Daftar voucher belum dapat dimuat.");
    setVouchers(await response.json());
  };
  useEffect(() => { if (!allowed) return; let active = true;
    fetch("/api/voucher-retail", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw Error(); return response.json(); })
      .then(data => { if (active) setVouchers(data); })
      .catch(() => { if (active) setMessage("Daftar voucher belum dapat dimuat."); });
    return () => { active = false; };
  }, [allowed]);
  const set = (key: keyof Draft, value: string | boolean) => setDraft(current => ({ ...current, [key]: value }));
  const edit = async (voucher: Voucher) => {
    setEditing(voucher); setMessage(""); setHistory([]);
    setDraft({ code: voucher.code, name: voucher.name, kind: voucher.kind,
      amount: String(voucher.amount), quota: voucher.quota === null ? "" : String(voucher.quota),
      active: voucher.active, startsAt: dateLocal(voucher.startsAt), endsAt: dateLocal(voucher.endsAt) });
    try {
      const response = await fetch("/api/voucher-retail?id=" + voucher.id, { cache: "no-store" });
      if (!response.ok) throw Error();
      setHistory((await response.json()).claims);
    } catch { setMessage("Riwayat penggunaan belum dapat dimuat."); }
  };
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return;
    setBusy(true); setMessage("");
    try {
      const body = { ...(editing && { id: editing.id }), expectedVersion: editing?.version ?? null,
        code: draft.code, name: draft.name, kind: draft.kind, amount: Number(draft.amount),
        quota: draft.quota.trim() ? Number(draft.quota) : null, active: draft.active,
        startsAt: draft.startsAt ? new Date(draft.startsAt).toISOString() : null,
        endsAt: draft.endsAt ? new Date(draft.endsAt).toISOString() : null };
      const response = await fetch("/api/voucher-retail", { method: editing ? "PATCH" : "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Voucher belum dapat disimpan.");
      await load(); setEditing(null); setDraft(empty()); setHistory([]);
      setMessage("Voucher tersimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Voucher belum dapat disimpan."); }
    finally { setBusy(false); }
  };
  if (!allowed) return <main className="p-6"><h1 className="text-2xl font-bold">Voucher retail</h1><p>Halaman ini khusus Owner dan Admin.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-800">
    <div><h1 className="text-3xl font-black text-rose-950">Voucher retail</h1>
      <p className="mt-2 text-sm text-slate-600">Kode dimasukkan pembeli saat checkout. Kosongkan kuota untuk tanpa batas. Tidak ada kode atau nominal awal otomatis.</p></div>
    {message && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-pink-100 bg-white p-5">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">{editing ? `Ubah ${editing.code} · versi ${editing.version}` : "Buat kode"}</h2>
        {editing && <button type="button" className="text-pink-700 underline" onClick={() => { setEditing(null); setDraft(empty()); setHistory([]); }}>Kode baru</button>}</div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Kode
        <input className={`${fieldClass} uppercase`} value={draft.code} onChange={event => set("code", event.target.value.toUpperCase())}
          required minLength={4} maxLength={24} pattern="[A-Z0-9_-]+" /></label>
        <label className="text-sm font-semibold">Nama promo
          <input className={fieldClass} value={draft.name} onChange={event => set("name", event.target.value)} required maxLength={120} /></label>
        <label className="text-sm font-semibold">Jenis
          <select className={fieldClass} value={draft.kind} onChange={event => set("kind", event.target.value)}>
            <option value="GOODS">Diskon nominal barang</option><option value="SHIPPING">Diskon ongkir</option></select></label>
        <label className="text-sm font-semibold">Nominal potongan (Rp)
          <input className={fieldClass} type="number" min="1" max="2147483647" step="1" value={draft.amount}
            onChange={event => set("amount", event.target.value)} required /></label>
        <label className="text-sm font-semibold">Kuota (kosong = tanpa batas)
          <input className={fieldClass} type="number" min="1" max="2147483647" step="1" value={draft.quota}
            onChange={event => set("quota", event.target.value)} /></label>
        <label className="flex items-end gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.active}
          onChange={event => set("active", event.target.checked)} /> Aktifkan kode</label>
        <label className="text-sm font-semibold">Mulai (opsional, waktu perangkat)
          <input className={fieldClass} type="datetime-local" value={draft.startsAt} onChange={event => set("startsAt", event.target.value)} /></label>
        <label className="text-sm font-semibold">Berakhir (opsional, waktu perangkat)
          <input className={fieldClass} type="datetime-local" value={draft.endsAt} onChange={event => set("endsAt", event.target.value)} /></label></div>
      <button type="submit" disabled={busy} className="rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan…" : "Simpan voucher"}</button>
    </form>
    <section className="rounded-2xl border border-pink-100 bg-white p-5"><h2 className="text-xl font-bold">Kode tersimpan</h2>
      {vouchers.length === 0 ? <p className="mt-2 text-sm">Belum ada voucher.</p> : <div className="mt-3 space-y-3">
        {vouchers.map(voucher => <article key={voucher.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div><p className="font-bold">{voucher.code} · {voucher.name}</p><p className="text-sm text-slate-600">
            {voucher.kind === "GOODS" ? "Barang" : "Ongkir"} · {rupiah(voucher.amount)} · {voucher.active ? "Aktif" : "Nonaktif"} ·
            Kuota {voucher.quota ?? "tanpa batas"} · tertahan {voucher.reserved} · terpakai {voucher.redeemed}</p></div>
          <button type="button" className="font-bold text-pink-700 underline" onClick={() => void edit(voucher)}>Ubah dan lihat riwayat</button></article>)}</div>}
      {editing && <div className="mt-5"><h3 className="font-bold">Riwayat {editing.code} (100 terbaru)</h3>
        {history.length === 0 ? <p className="text-sm">Belum ada penggunaan.</p> : <ul className="mt-2 space-y-1 text-sm">
          {history.map((claim, index) => <li key={index}>{claim.orderCode} · {claim.status} · {rupiah(claim.discount)}</li>)}</ul>}</div>}
    </section>
  </main>;
}
