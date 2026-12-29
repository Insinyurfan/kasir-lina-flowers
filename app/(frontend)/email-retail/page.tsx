"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getSavedUserSession } from "@/lib/userSession";

type EmailJob = { id: string; code: string; kind: string; toEmail: string; status: string;
  attemptCount: number; errorCode: string | null; hasMessage: boolean; createdAt: string;
  sentAt: string | null; version: number };
const role = () => { try { return getSavedUserSession<{ role: string }>()?.role ?? ""; } catch { return ""; } };
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};
const labels: Record<string, string> = { PENDING: "Menunggu", SENDING: "Mengirim", RETRY: "Coba lagi",
  UNKNOWN: "Hasil belum pasti", REVIEW: "Perlu tinjauan", SENT: "Terkirim", STALE: "Akses lama dibatalkan",
  CANCELLED: "Dibatalkan", FAILED: "Gagal" };

export default function RetailEmailPage() {
  const currentRole = useSyncExternalStore(subscribe, role, () => "");
  const allowed = currentRole === "Owner" || currentRole === "Admin";
  const owner = currentRole === "Owner";
  const [jobs, setJobs] = useState<EmailJob[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [configurationIssue, setConfigurationIssue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [providerChecked, setProviderChecked] = useState(false);
  const load = async () => {
    const response = await fetch("/api/email-retail", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw Error(data.error ?? "Antrean belum dapat dimuat.");
    setJobs(data.rows); setEnabled(data.enabled); setConfigurationIssue(data.configurationIssue);
  };
  useEffect(() => { if (!allowed) return; let active = true;
    fetch("/api/email-retail", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw Error(); return response.json();
    }).then(data => { if (active) { setJobs(data.rows); setEnabled(data.enabled); setConfigurationIssue(data.configurationIssue); } })
      .catch(() => { if (active) setMessage("Antrean belum dapat dimuat."); });
    return () => { active = false; };
  }, [allowed]);
  const act = async (action: string, job?: EmailJob) => {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/email-retail", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(job ?
          { action, id: job.id, version: job.version, reason: reason.trim(), providerChecked } : { action }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error ?? "Tindakan belum berhasil.");
      await load(); setReason(""); setProviderChecked(false);
      setMessage(action === "PROCESS" ? `${data.processed} pekerjaan diproses.` : "Keputusan tersimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Tindakan belum berhasil."); }
    finally { setBusy(false); }
  };
  if (!allowed) return <main className="mx-auto max-w-5xl p-6"><h1 className="text-2xl font-bold">Email Retail</h1><p>Akses Owner atau Admin diperlukan.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
    <header><h1 className="text-2xl font-bold">Email Retail</h1>
      <p className="text-sm text-slate-600">Status pengiriman pesan order. Isi email dan kunci akses tidak ditampilkan di sini.</p></header>
    <section className="rounded-xl border bg-white p-4">
      <p className="mb-3">Pengiriman otomatis: <strong>{enabled ? "Aktif" : "Belum aktif"}</strong></p>
      {configurationIssue && <p className="mb-3 text-sm text-amber-800">{configurationIssue}</p>}
      <button type="button" disabled={busy || !enabled} onClick={() => void act("PROCESS")}
        className="rounded-lg bg-rose-700 px-4 py-2 text-white disabled:opacity-50">Proses antrean sekarang</button>
    </section>
    {message && <p role="status" className="rounded-lg bg-rose-50 p-3">{message}</p>}
    {owner && <section className="rounded-xl border bg-white p-4">
      <label className="block text-sm font-semibold" htmlFor="email-decision-reason">Alasan keputusan Owner</label>
      <textarea id="email-decision-reason" value={reason} onChange={event => setReason(event.target.value)}
        maxLength={500} className="mt-2 w-full rounded-lg border p-2" />
      <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={providerChecked}
        onChange={event => setProviderChecked(event.target.checked)} />Saya sudah memeriksa status di provider sebelum mengirim ulang dengan kunci baru.</label>
    </section>}
    <section className="space-y-3" aria-label="Daftar pekerjaan email">
      {jobs.length === 0 && <p className="rounded-xl border bg-white p-5">Belum ada email retail.</p>}
      {jobs.map(job => <article key={job.id} className="rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>{job.code} · {job.kind.replaceAll("_", " ")}</strong>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">{labels[job.status] ?? job.status}</span></div>
        <p className="mt-2 text-sm">Tujuan: {job.toEmail}</p>
        <p className="text-sm text-slate-600">Percobaan: {job.attemptCount} · Dibuat: {new Date(job.createdAt).toLocaleString("id-ID")}</p>
        {job.errorCode && <p className="text-sm text-amber-800">Kode masalah: {job.errorCode}</p>}
        {job.status === "REVIEW" && owner && <div className="mt-3 flex flex-wrap gap-2">
          {job.hasMessage && <button type="button" disabled={busy || !enabled || !reason.trim()}
            onClick={() => void act("RETRY", job)} className="rounded-lg border px-3 py-2 disabled:opacity-50">Coba lagi</button>}
          <button type="button" disabled={busy || !reason.trim()} onClick={() => void act("CANCEL", job)}
            className="rounded-lg border px-3 py-2 disabled:opacity-50">Batalkan</button>
          {job.hasMessage && <button type="button" disabled={busy || !enabled || !reason.trim() || !providerChecked}
            onClick={() => void act("RESEND_NEW", job)} className="rounded-lg border px-3 py-2 disabled:opacity-50">Kirim ulang setelah cek provider</button>}
        </div>}
      </article>)}
    </section>
  </main>;
}
