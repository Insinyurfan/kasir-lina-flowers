"use client";

// Bagian "Printer Termal" di halaman Akun.
//
// Dipisah dari app/(frontend)/akun/page.tsx yang sudah ~880 baris: menambah
// satu bagian utuh ke dalamnya akan membuat halaman itu makin sulit dibaca
// (design.md keputusan 9).

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Bluetooth, Check, Printer, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import {
  cetakGambar,
  langgananPrinter,
  langgananStatus,
  lupakanPrinter,
  periksaDukungan,
  pesanGalat,
  pilihDanSimpanPrinter,
  siapkanSambungan,
  snapshotPrinter,
  snapshotPrinterServer,
  snapshotStatus,
  snapshotStatusServer,
  type Dukungan,
} from "@/lib/printerTermal";
import { renderStrukKeImageData, type DataStruk } from "@/lib/strukTermalCanvas";

type Kabar = { tipe: "ok" | "galat"; teks: string } | null;

/** Struk contoh untuk test print: identitas toko + dua baris barang, supaya
 *  kasir bisa menilai ketajaman cetak dan kelurusan kertas tanpa perlu
 *  membuat transaksi palsu di basis data. */
const strukContoh = (toko: DataStruk["toko"]): DataStruk => ({
  toko,
  mode: "struk",
  transaksi: {
    id: 0,
    trxNumber: 0,
    tanggal: new Date().toISOString(),
    total_harga: 155000,
    nama_kasir: "TES PRINTER",
    nama_pembeli: "CONTOH",
    items: [
      { id: 1, jumlah: 1, subtotal: 77500, satuanHarga: "lusin", product: { nama_produk: "CONTOH BARANG PERTAMA" } },
      { id: 2, jumlah: 1, subtotal: 77500, satuanHarga: "lusin", product: { nama_produk: "CONTOH BARANG KEDUA DENGAN NAMA PANJANG" } },
    ],
  },
});

export default function PengaturanPrinterTermal() {
  const [dukungan, setDukungan] = useState<Dukungan | null>(null);
  const [sibuk, setSibuk] = useState<"hubung" | "tes" | null>(null);
  const [kabar, setKabar] = useState<Kabar>(null);

  // Pilihan printer (localStorage) dan status sambungan (tumpukan Bluetooth)
  // hidup di luar React, jadi dibaca sebagai external store — bukan disalin ke
  // useState lewat efek, yang membuat keduanya rawan tidak sinkron.
  const printer = useSyncExternalStore(langgananPrinter, snapshotPrinter, snapshotPrinterServer);
  const tersambung = useSyncExternalStore(langgananStatus, snapshotStatus, snapshotStatusServer);

  useEffect(() => {
    let batal = false;
    periksaDukungan().then((d) => {
      if (!batal) setDukungan(d);
    });
    return () => {
      batal = true;
    };
  }, []);

  const hubungkan = useCallback(async () => {
    setSibuk("hubung");
    setKabar(null);
    try {
      const dipilih = await pilihDanSimpanPrinter();
      setKabar({ tipe: "ok", teks: `Tersambung ke ${dipilih.nama}.` });
    } catch (e) {
      // Menutup pemilih tanpa memilih bukan kegagalan — jangan diteriaki.
      const kode = (e as { kode?: string })?.kode;
      if (kode !== "dibatalkan") setKabar({ tipe: "galat", teks: pesanGalat(e) });
    } finally {
      setSibuk(null);
    }
  }, []);

  const testPrint = useCallback(async () => {
    setSibuk("tes");
    setKabar(null);
    try {
      await siapkanSambungan();
      // Pengaturan lengkap (termasuk receiptLogo) baru diambil SAAT DITEKAN,
      // bukan saat halaman dibuka: muatan penuhnya besar, dan halaman Akun
      // tidak butuh logo struk untuk apa pun selain cetakan ini.
      const res = await fetch("/api/pengaturan", { cache: "no-store" });
      const toko = (await res.json()) as DataStruk["toko"];
      const gambar = await renderStrukKeImageData(strukContoh(toko ?? {}));
      await cetakGambar(gambar);
      // Konfirmasi HANYA setelah pengiriman benar-benar selesai.
      setKabar({ tipe: "ok", teks: "Cetakan contoh sudah dikirim ke printer." });
    } catch (e) {
      setKabar({ tipe: "galat", teks: pesanGalat(e) });
    } finally {
      setSibuk(null);
    }
  }, []);

  const lepas = useCallback(() => {
    lupakanPrinter();
    setKabar({ tipe: "ok", teks: "Printer dilepas dari perangkat ini." });
  }, []);

  const judul = (
    <div className="mb-4 flex items-start gap-2">
      <Printer className="mt-0.5 shrink-0 text-pink-500" size={22} />
      <div>
        <h3 className="text-lg font-bold text-slate-800">Printer Termal</h3>
        <p className="mt-0.5 text-sm text-slate-500">
          Cetak struk 58mm langsung ke printer Bluetooth, tanpa lewat dialog cetak.
        </p>
      </div>
    </div>
  );

  const bingkai = (isi: React.ReactNode) => (
    <section className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
      {judul}
      {isi}
    </section>
  );

  if (dukungan === null) {
    return bingkai(<p className="text-sm font-semibold text-slate-400">Memeriksa dukungan peramban...</p>);
  }

  // Peramban tanpa Web Bluetooth — seluruh iOS termasuk di sini. Tidak ada
  // tombol yang tampak bisa ditekan; yang ada penjelasan dan jalan keluarnya.
  if (!dukungan.didukung) {
    return bingkai(
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="flex items-start gap-2 text-sm font-bold text-amber-800">
          <TriangleAlert className="mt-0.5 shrink-0" size={18} />
          Peramban ini tidak mendukung printer Bluetooth.
        </p>
        <p className="mt-2 text-sm text-amber-800/90">
          Fitur ini butuh <b>Chrome</b> atau <b>Edge</b> di Android, Windows, macOS, atau Linux.
          Di iPhone dan iPad tidak tersedia sama sekali, apa pun peramban yang dipakai.
        </p>
        <p className="mt-2 text-sm text-amber-800/90">
          Struk tetap bisa dicetak seperti biasa lewat tombol <b>Cetak</b> di halaman struk.
        </p>
      </div>
    );
  }

  const radioMati = dukungan.radioHidup === false;

  return bingkai(
    <div className="space-y-4">
      {radioMati && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">
          Bluetooth perangkat ini sedang mati. Nyalakan dulu lewat setelan sistem.
        </div>
      )}

      {printer ? (
        <div className="rounded-xl border border-pink-100 bg-pink-50/50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-bold text-slate-800">{printer.nama}</p>
              <p
                className={`mt-0.5 flex items-center gap-1.5 text-xs font-bold ${
                  tersambung ? "text-emerald-600" : "text-slate-400"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${tersambung ? "bg-emerald-500" : "bg-slate-300"}`} />
                {tersambung ? "Tersambung" : "Terputus"}
              </p>
            </div>
            <button
              type="button"
              onClick={lepas}
              className="shrink-0 rounded-xl border border-slate-200 p-2.5 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-500"
              title="Lepas printer dari perangkat ini"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-500">
          Belum ada printer di perangkat ini. Pasangkan printer lewat setelan Bluetooth perangkat
          dulu, lalu hubungkan di sini.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={hubungkan}
          disabled={sibuk !== null}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-pink-200 transition-colors hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sibuk === "hubung" ? <RefreshCw className="animate-spin" size={18} /> : <Bluetooth size={18} />}
          {printer ? "Ganti Printer" : "Hubungkan Printer"}
        </button>

        <button
          type="button"
          onClick={testPrint}
          // Tanpa printer terkonfigurasi, tombol ini memang tidak bisa ditekan.
          disabled={!printer || sibuk !== null}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-3 text-sm font-bold text-pink-700 transition-colors hover:bg-pink-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-white"
        >
          {sibuk === "tes" ? <RefreshCw className="animate-spin" size={18} /> : <Printer size={18} />}
          {sibuk === "tes" ? "Mencetak..." : "Test Print"}
        </button>
      </div>

      {kabar && (
        <p
          className={`flex items-start gap-2 rounded-xl p-3 text-sm font-semibold ${
            kabar.tipe === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {kabar.tipe === "ok" ? (
            <Check className="mt-0.5 shrink-0" size={16} />
          ) : (
            <TriangleAlert className="mt-0.5 shrink-0" size={16} />
          )}
          {kabar.teks}
        </p>
      )}
    </div>
  );
}
