"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { calculateRetailPackingFee, readRetailPackingFeeInput, type RetailPackingFeePolicy } from "@/lib/retailPackingFee";

type DraftTier = { upToPieces: string; fee: string };
type Draft = { basis: "" | "ORDER" | "PARCEL"; maxOrderFee: string; tiers: DraftTier[]; active: boolean };
const blank = (): Draft => ({ basis: "", maxOrderFee: "", tiers: [{ upToPieces: "", fee: "" }], active: false });
const ownerSnapshot = () => {
  try { return getSavedUserSession<{ role: string }>()?.role === "Owner"; } catch { return false; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};
const fieldClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900";

export default function RetailPackingFeesPage() {
  const isOwner = useSyncExternalStore(subscribe, ownerSnapshot, () => false);
  const [policy, setPolicy] = useState<RetailPackingFeePolicy | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [previewInput, setPreviewInput] = useState("");
  const hydrate = (value: RetailPackingFeePolicy | null) => {
    setPolicy(value);
    setDraft(value ? { basis: value.basis, maxOrderFee: String(value.maxOrderFee), active: value.active,
      tiers: value.tiers.map(tier => ({ upToPieces: tier.upToPieces === null ? "" : String(tier.upToPieces), fee: String(tier.fee) })) } : blank());
    setState("ready");
  };
  useEffect(() => {
    if (!isOwner) return;
    const controller = new AbortController();
    fetch("/api/biaya-kemasan-retail", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw Error(); return response.json(); })
      .then((data: { policy: RetailPackingFeePolicy | null }) => { if (!controller.signal.aborted) hydrate(data.policy); })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [isOwner]);
  const reload = async () => {
    const response = await fetch("/api/biaya-kemasan-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Kebijakan belum dapat dimuat.");
    const data: { policy: RetailPackingFeePolicy | null } = await response.json();
    hydrate(data.policy);
  };
  const setTier = (index: number, key: keyof DraftTier, value: string) => {
    setDraft(current => ({ ...current, tiers: current.tiers.map((tier, i) => i === index ? { ...tier, [key]: value } : tier) }));
  };
  const toInput = () => readRetailPackingFeeInput({
    expectedVersion: policy?.version ?? null,
    active: draft.active, basis: draft.basis, maxOrderFee: draft.maxOrderFee.trim() ? Number(draft.maxOrderFee) : NaN,
    tiers: draft.tiers.map((tier, index) => ({ upToPieces: index === draft.tiers.length - 1 ? null :
      tier.upToPieces.trim() ? Number(tier.upToPieces) : NaN, fee: tier.fee.trim() ? Number(tier.fee) : NaN })),
  });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    try {
      const input = toInput();
      setBusy(true);
      const response = await fetch("/api/biaya-kemasan-retail", { method: "PUT",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const data: { policy?: RetailPackingFeePolicy; error?: string } = await response.json().catch(() => ({}));
      if (!response.ok || !data.policy) throw Error(data.error ?? "Kebijakan belum dapat disimpan.");
      hydrate(data.policy);
      setMessage("Kebijakan biaya packing tersimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kebijakan belum sah."); }
    finally { setBusy(false); }
  };
  let preview = null;
  try {
    const input = toInput();
    const pieces = previewInput.split(",").map(part => Number(part.trim()));
    if (previewInput.trim() && pieces.every(Number.isSafeInteger)) {
      preview = calculateRetailPackingFee({ id: 1, version: policy?.version ?? 0, ...input }, pieces);
    }
  } catch { /* Form belum lengkap. */ }
  if (!isOwner) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Biaya packing retail</h1><p className="mt-3">Halaman ini khusus Owner.</p></main>;
  return <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-800 sm:px-6">
    <div><h1 className="text-3xl font-black text-rose-950">Biaya packing retail</h1>
      <p className="mt-2 text-sm text-slate-600">Tentukan kebijakan resmi sebelum checkout dapat membuat tagihan. Tidak ada tarif awal otomatis. Biaya ini terpisah dari ongkir kurir dan biaya bahan toko.</p>
      <Link href="/aturan-kemasan-retail" className="mt-2 inline-block font-bold text-pink-700 underline">Aturan kemasan fisik</Link>
    </div>
    {state === "loading" && <p role="status">Memuat kebijakan…</p>}
    {state === "error" && <button type="button" onClick={() => void reload().catch(() => setState("error"))} className="font-bold text-pink-700 underline">Gagal memuat. Coba lagi</button>}
    {state === "ready" && <form onSubmit={save} className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-600">{policy ? `Versi ${policy.version} · ${policy.active ? "Aktif" : "Nonaktif"}` : "Belum ada kebijakan. Checkout belum dapat menghitung biaya packing."}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Dasar perhitungan
          <select className={fieldClass} value={draft.basis} onChange={event => setDraft(current => ({ ...current, basis: event.target.value as Draft["basis"] }))} required>
            <option value="">Pilih dasar</option><option value="ORDER">Sekali per order</option><option value="PARCEL">Per paket, dibatasi per order</option>
          </select></label>
        <label className="text-sm font-semibold">Batas total per order (Rp2.000–Rp10.000)
          <input className={fieldClass} type="number" min="2000" max="10000" step="1" value={draft.maxOrderFee}
            onChange={event => setDraft(current => ({ ...current, maxOrderFee: event.target.value }))} required />
        </label>
      </div>
      <div className="mt-5"><h2 className="font-bold">Tingkat biaya menurut jumlah pcs</h2>
        <p className="mt-1 text-sm text-slate-600">Tingkat pertama mulai dari 1 pcs. Batas atas terakhir selalu terbuka.</p>
        <div className="mt-3 space-y-3">{draft.tiers.map((tier, index) => <div key={index} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="text-sm font-semibold">{index === draft.tiers.length - 1 ? "Batas atas: tidak terbatas" : "Sampai jumlah pcs"}
            <input className={fieldClass} type="number" min="1" step="1" disabled={index === draft.tiers.length - 1}
              value={index === draft.tiers.length - 1 ? "" : tier.upToPieces} onChange={event => setTier(index, "upToPieces", event.target.value)} />
          </label>
          <label className="text-sm font-semibold">Biaya tingkat (Rp)
            <input className={fieldClass} type="number" min="2000" max="10000" step="1" value={tier.fee}
              onChange={event => setTier(index, "fee", event.target.value)} required /></label>
          <button type="button" disabled={draft.tiers.length === 1} onClick={() => setDraft(current => ({ ...current,
            tiers: current.tiers.filter((_, i) => i !== index) }))} className="self-end font-bold text-red-700 underline disabled:opacity-40">Hapus</button>
        </div>)}</div>
        <button type="button" disabled={draft.tiers.length >= 30} onClick={() => setDraft(current => ({ ...current,
          tiers: [...current.tiers, { upToPieces: "", fee: "" }] }))} className="mt-3 font-bold text-pink-700 underline">Tambah tingkat</button>
      </div>
      <label className="mt-5 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.active}
        onChange={event => setDraft(current => ({ ...current, active: event.target.checked }))} /> Aktifkan kebijakan</label>
      <div className="mt-5 rounded-xl bg-pink-50 p-4"><label className="text-sm font-semibold">Pratinjau jumlah pcs per paket (pisahkan dengan koma)
        <input className={fieldClass} value={previewInput} onChange={event => setPreviewInput(event.target.value)} inputMode="numeric" placeholder="Isi jumlah nyata untuk pratinjau" /></label>
        {preview?.status === "READY" && <p role="status" className="mt-2 font-bold">Biaya packing: Rp{preview.amount.toLocaleString("id-ID")} · {preview.basis === "ORDER" ? "per order" : "per paket dengan batas order"}</p>}
        {preview?.status === "NOT_READY" && <p role="status" className="mt-2 text-sm text-amber-800">{preview.reason}</p>}
      </div>
      <button type="submit" disabled={busy} className="mt-5 rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan…" : "Simpan kebijakan"}</button>
      {message && <p role="status" className="mt-3 rounded-xl bg-pink-50 p-3 text-sm text-rose-900">{message}</p>}
    </form>}
  </main>;
}
