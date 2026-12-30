"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSavedUserSession } from "@/lib/userSession";
import type { buildLaporanKanal } from "@/lib/laporanKanal";
import { tanggalWIBString } from "@/lib/waktu";

type Report = ReturnType<typeof buildLaporanKanal>;
const rupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;
const wibDate = () => tanggalWIBString(new Date());
const csvCell = (value: string | number) => {
  const text = String(value);
  const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export default function LaporanKanalPage() {
  const [owner, setOwner] = useState(false);
  const [mode, setMode] = useState<"day" | "month">("month");
  const [date, setDate] = useState(wibDate);
  const [channel, setChannel] = useState("ALL");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = getSavedUserSession<{ role?: string }>();
    if (saved?.role !== "Owner") window.location.replace("/dashboard");
    else {
      const timeout = window.setTimeout(() => setOwner(true), 0);
      return () => window.clearTimeout(timeout);
    }
  }, []);
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    const selected = mode === "month" ? `${date.slice(0, 7)}-01` : date;
    const monthEnd = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0));
    const end = mode === "month" ? monthEnd.toISOString().slice(0, 10) : date;
    const query = new URLSearchParams({ mulai: selected, selesai: end, channel });
    const timeout = window.setTimeout(() => { setLoading(true); setError("");
    fetch(`/api/laporan-kanal?${query}`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Laporan belum dapat dimuat.");
        return body as Report;
      })
      .then(setReport)
      .catch(e => { if (!controller.signal.aborted) { setReport(null); setError(e.message); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }); }, 0);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [owner, mode, date, channel]);

  function downloadCsv() {
    if (!report) return;
    const lines: (string | number)[][] = [
      ["Laporan kanal operasional", report.period.mulai, report.period.selesai, report.filter],
      ["Jenis", "Kode", "Kanal", "Tanggal WIB", "Jumlah", "Keterangan"],
      ["Ringkasan", "Nilai transaksi", "", "", report.totals.sales, "Tanggal jual"],
      ["Ringkasan", "Pembayaran", "", "", report.totals.receipts, "Tanggal penerimaan"],
      ["Ringkasan", "Refund terkonfirmasi", "", "", report.totals.refunds, "Tanggal konfirmasi"],
      ["Ringkasan", "Penerimaan setelah refund", "", "", report.totals.cashAfterRefund, "Sebelum pengeluaran"],
      ...report.channels.map(row => ["Kanal", "Transaksi", row.channel, "", row.sales, `Jumlah ${row.saleCount}; pembayaran ${row.receipts}; refund ${row.refunds}`]),
      ...Object.entries(report.totals.retail).map(([key, value]) => ["Retail", key, "RETAIL", "", value, "Snapshot sale dan biaya kurir tercatat"]),
      ...Object.entries(report.totals.production).map(([key, value]) => ["Produksi", key, "RETAIL", "", value, "Pcs atau paket sesuai label"]),
      ...report.rows.map(row => ["Transaksi", row.code || row.id, row.channel, row.date, row.total, row.status]),
      ...report.days.map(row => ["Harian", "", "", row.date, row.sales, `Pembayaran ${row.receipts}; refund ${row.refunds}`]),
      ...report.topProducts.map(row => ["Produk", row.productId, "", "", row.quantity, `${row.name} (${row.unit}); bruto ${row.gross}`]),
      ...report.exceptions.map(row => ["Pengecualian", row.code, "", "", "", `${row.kind}: ${row.detail}`]),
    ];
    const csv = "\uFEFF" + lines.map(row => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = `laporan-kanal-${report.period.mulai}-${report.period.selesai}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  if (!owner) return <main className="p-6">Memeriksa akses Owner…</main>;
  const totals = report?.totals;
  return <main className="lina-page-stack space-y-6 p-3 text-slate-800">
    <header className="rounded-2xl bg-white p-5 shadow-sm">
      <h1 className="text-2xl font-bold">Laporan kanal operasional</h1>
      <p className="mt-2 text-sm text-slate-600">Nilai transaksi menurut tanggal jual; pembayaran dan refund menurut tanggal kejadian (WIB). Angka ini belum merupakan omzet atau laba resmi. Transaksi retail dihitung sekali dari histori penjualan.</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">Periode<br/><select className="mt-1 rounded-lg border p-2" value={mode} onChange={e => setMode(e.target.value as "day" | "month")}><option value="month">Bulanan</option><option value="day">Harian</option></select></label>
        <label className="text-sm">Tanggal {mode === "month" ? "bulan" : "hari"}<br/><input className="mt-1 rounded-lg border p-2" type={mode === "month" ? "month" : "date"} value={mode === "month" ? date.slice(0, 7) : date} onChange={e => setDate(mode === "month" ? `${e.target.value}-01` : e.target.value)} /></label>
        <label className="text-sm">Kanal<br/><select className="mt-1 rounded-lg border p-2" value={channel} onChange={e => setChannel(e.target.value)}><option value="ALL">Semua</option><option value="POS">POS</option><option value="MANUAL">Manual</option><option value="RETAIL">Retail</option><option value="LEGACY">Histori lama</option><option value="UNKNOWN">Perlu pemeriksaan</option></select></label>
        <button type="button" onClick={downloadCsv} disabled={!report || loading} className="rounded-lg bg-rose-800 px-4 py-2 font-semibold text-white disabled:opacity-50">Unduh CSV</button>
      </div>
    </header>
    {loading && <p role="status">Memuat laporan…</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {report && !loading && <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {([ ["Nilai transaksi tercatat", rupiah(totals!.sales)], ["Jumlah transaksi", totals!.saleCount], ["Pembayaran diterima", rupiah(totals!.receipts)], ["Refund terkonfirmasi", rupiah(totals!.refunds)], ["Penerimaan setelah refund", rupiah(totals!.cashAfterRefund)] ] as const).map(([label, value]) =>
          <div className="rounded-xl bg-white p-4 shadow-sm" key={label}><p className="text-sm text-slate-500">{label}</p><strong className="text-xl">{value}</strong></div>)}
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Menurut kanal</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="py-2">Kanal</th><th>TRX</th><th>Nilai</th><th>Dibayar</th><th>Refund</th></tr></thead><tbody>{report.channels.map(row => <tr className="border-b" key={row.channel}><td className="py-2">{row.channel}</td><td>{row.saleCount}</td><td>{rupiah(row.sales)}</td><td>{rupiah(row.receipts)}</td><td>{rupiah(row.refunds)}</td></tr>)}</tbody></table></div></article>
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Komponen retail</h2><dl className="grid grid-cols-2 gap-2 text-sm"><dt>Barang bruto</dt><dd className="text-right">{rupiah(totals!.retail.goodsGross)}</dd><dt>Diskon barang</dt><dd className="text-right">{rupiah(totals!.retail.discountGoods)}</dd><dt>Kemasan</dt><dd className="text-right">{rupiah(totals!.retail.packingFee)}</dd><dt>Ongkir pelanggan</dt><dd className="text-right">{rupiah(totals!.retail.shippingFee - totals!.retail.discountShipping)}</dd><dt>Biaya kurir tercatat</dt><dd className="text-right">{rupiah(totals!.retail.actualCourierCost)}</dd><dt>Selisih ongkir tercatat</dt><dd className="text-right">{rupiah(totals!.retailCourierDifference)}</dd></dl><p className="mt-3 text-xs text-slate-500">Biaya belum tercatat pada {totals!.retail.costMissingOrders} order; selisih ini bukan laba final.</p></article>
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Produksi retail</h2><p>Kebutuhan {totals!.production.needed} pcs · Disiapkan {totals!.production.prepared} pcs · Lolos QC {totals!.production.qc} pcs</p><p className="mt-2">Paket tercatat {totals!.production.packed}/{totals!.production.parcels}</p></article>
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Pengecualian ({report.exceptions.length})</h2><div className="max-h-52 overflow-auto text-sm">{report.exceptions.length ? report.exceptions.map((item, index) => <p className="border-b py-2" key={`${item.code}-${item.kind}-${index}`}><strong>{item.code}</strong> · {item.detail}</p>) : <p>Tidak ada pengecualian pada transaksi terpilih.</p>}</div></article>
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Harian (WIB)</h2><div className="max-h-80 overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th>Hari</th><th>TRX</th><th>Nilai</th><th>Dibayar</th><th>Refund</th></tr></thead><tbody>{report.days.map(row => <tr className="border-t" key={row.date}><td className="py-2">{row.date}</td><td>{row.saleCount}</td><td>{rupiah(row.sales)}</td><td>{rupiah(row.receipts)}</td><td>{rupiah(row.refunds)}</td></tr>)}</tbody></table></div></article>
        <article className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Produk terlaris per satuan</h2><ol className="max-h-80 overflow-auto text-sm">{report.topProducts.map((row, index) => <li className="border-b py-2" key={`${row.productId}-${row.name}-${row.unit}`}>{index + 1}. {row.name}: {row.quantity} {row.unit} · {rupiah(row.gross)}</li>)}</ol></article>
      </section>
      <section className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Sumber transaksi</h2><div className="max-h-96 overflow-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr className="text-left"><th>Tanggal WIB</th><th>ID</th><th>Kanal</th><th>Kode order</th><th>Status</th><th>Nilai</th></tr></thead><tbody>{report.rows.map(row => <tr className="border-t" key={row.id}><td className="py-2">{row.date}</td><td>{row.id}</td><td>{row.channel}</td><td>{row.code || "—"}</td><td>{row.status}</td><td>{rupiah(row.total)}</td></tr>)}</tbody></table></div><Link href="/penjualan" className="mt-3 inline-block text-rose-800 underline">Buka riwayat penjualan</Link></section>
    </>}
  </main>;
}
