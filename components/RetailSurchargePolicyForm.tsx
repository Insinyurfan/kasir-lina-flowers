"use client";

import { useEffect, useState, type FormEvent } from "react";

type Policy = { id: number; version: number; active: boolean; percentage: number; approvedAt?: string | null };
export function RetailSurchargePolicyForm() {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [percentage, setPercentage] = useState("100");
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/kebijakan-ongkir-retail", { cache: "no-store", signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw Error("Kebijakan ongkir belum dapat dimuat."); return response.json() as Promise<Policy>; })
      .then((row) => { if (!controller.signal.aborted) { setPolicy(row); setPercentage(String(row.percentage)); setActive(row.active); } })
      .catch((error) => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, []);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!policy || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/kebijakan-ongkir-retail", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: policy.version, percentage: Number(percentage), active }) });
      const result = await response.json() as Policy & { error?: string };
      if (!response.ok) throw Error(result.error || "Kebijakan belum dapat disimpan.");
      setPolicy(result); setPercentage(String(result.percentage)); setActive(result.active);
      setMessage("Kebijakan tersimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kebijakan belum sah."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={save} className="rounded-2xl border border-rose-200 bg-white p-6">
    <h2 className="text-xl font-bold">Tambahan ongkir</h2>
    <p className="mt-2 text-sm">Tarif resmi kurir dikutip saat checkout. Pembeli melihat satu angka biaya kirim akhir. Contoh tambahan 100%: tarif Rp10.000 menjadi Rp20.000.</p>
    <label className="mt-5 block font-semibold">Persentase tambahan
      <input className="mt-1 block w-full rounded-xl border border-rose-200 px-3 py-2" type="number" min="0" max="1000" step="1"
        value={percentage} onChange={(event) => setPercentage(event.target.value)} required /></label>
    <label className="mt-4 flex items-center gap-2"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Saya menyetujui kebijakan ini untuk penawaran baru</label>
    <p className="mt-2 text-sm">{policy?.active ? `Aktif · versi ${policy.version}` : "Belum aktif; checkout tetap tertahan."}</p>
    <button className="mt-5 rounded-xl bg-[var(--lina-rose-accent)] px-5 py-2.5 font-bold text-white disabled:opacity-50" disabled={!policy || busy}>Simpan kebijakan</button>
    {message && <p role="status" className="mt-3 text-sm">{message}</p>}
  </form>;
}
