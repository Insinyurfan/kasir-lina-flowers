// Perender struk 58mm ke <canvas>, untuk dicetak ke printer termal Bluetooth.
//
// KENAPA MENGGAMBAR SENDIRI, bukan memotret DOM: proyek ini tidak memakai
// html2canvas, dan menambahkannya berarti dependensi baru demi satu fitur.
// Pola menggambar manual sudah mapan di `lib/notaDocument.ts` (nota A4), dan
// menggambar sendiri memberi kendali penuh atas ambang hitam-putih — hal yang
// justru menentukan keterbacaan di kertas termal. Lihat design.md keputusan 2.
//
// ISI HARUS SETIA pada `app/struk/[id]/page.tsx`. Urutan blok di sini sengaja
// dibuat sama persis dengan urutan di halaman itu: kepala toko, garis, judul,
// meta, garis, rincian, garis, total, garis, penutup. Kalau isi struk di layar
// diubah, berkas ini harus ikut diubah secara sadar.

import { loadImage, wrapCanvasText } from "@/lib/notaDocument";
import { formatQtySatuan, formatUnitPriceSatuan } from "@/lib/satuan";
import { retailSaleRows } from "@/lib/retailSaleDisplay";
import { LEBAR_TITIK_58MM, ditherGambar } from "@/lib/escposTermal";

export type ModeStruk = "struk" | "surat-jalan";

export type StrukStoreInfo = {
  brand?: string | null;
  address?: string | null;
  footer?: string | null;
  receiptLogo?: string | null;
};

export type StrukItem = {
  id?: number;
  jumlah: number;
  subtotal: number;
  satuanHarga?: string | null;
  variantName?: string | null;
  label?: string | null;
  product: { nama_produk: string };
};

export type StrukTransaksi = {
  id: number;
  trxNumber?: number | null;
  retailCode?: string | null;
  retailBreakdown?: unknown;
  tanggal: string;
  total_harga: number;
  nama_kasir?: string | null;
  nama_pembeli?: string | null;
  items: StrukItem[];
};

export type DataStruk = {
  transaksi: StrukTransaksi;
  toko: StrukStoreInfo;
  mode: ModeStruk;
};

// Subset CanvasRenderingContext2D yang benar-benar dipakai. Dipisahkan supaya
// tata letak bisa diverifikasi dengan konteks tiruan di node — tanpa itu,
// satu-satunya cara menguji perender adalah mencetak kertas sungguhan.
export type KonteksGambar = {
  font: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  fillText(teks: string, x: number, y: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  measureText(teks: string): { width: number };
  drawImage(gambar: CanvasImageSource, x: number, y: number, w: number, h: number): void;
};

/** Ukuran logo hasil hitungan, dalam titik cetak. */
export type UkuranLogo = { lebar: number; tinggi: number };

/** Tinggi maksimum logo supaya tidak memakan seluruh struk. */
const TINGGI_LOGO_MAKS = 190;

export const LEBAR = LEBAR_TITIK_58MM;
const TEPI = 10;
const LEBAR_ISI = LEBAR - TEPI * 2;

// Tinggi baris untuk tiap jenis teks.
const SPASI_KEPALA = 30;
const SPASI_META = 22;
const SPASI_ISI = 23;

const FONT_BRAND = "bold 27px Arial, sans-serif";
const FONT_ALAMAT = "17px Arial, sans-serif";
const FONT_JUDUL = "bold 23px Arial, sans-serif";
// Monospace untuk meta: label di layar sudah diratakan dengan spasi
// ("DATE      :"), yang hanya lurus bila lebar tiap huruf sama.
const FONT_META = "18px 'Courier New', monospace";
const FONT_NAMA = "18px Arial, sans-serif";
const FONT_BARIS = "17px Arial, sans-serif";
const FONT_TOTAL = "bold 21px Arial, sans-serif";
const FONT_PENUTUP = "16px Arial, sans-serif";

const rupiah = (nilai: number) => `Rp ${nilai.toLocaleString("id-ID")}`;

/** Garis putus-putus, sepadan `.dash` di halaman struk. */
const garisPutus = (ctx: KonteksGambar, y: number): number => {
  const lebarStrip = 6;
  const jeda = 4;
  for (let x = TEPI; x < LEBAR - TEPI; x += lebarStrip + jeda) {
    ctx.fillRect(x, y, Math.min(lebarStrip, LEBAR - TEPI - x), 2);
  }
  return y + 12;
};

/** Satu baris dengan teks kiri dan teks kanan, seperti `.receipt-row`. */
const barisKiriKanan = (ctx: KonteksGambar, kiri: string, kanan: string, y: number): number => {
  ctx.textAlign = "left";
  ctx.fillText(kiri, TEPI, y);
  ctx.textAlign = "right";
  ctx.fillText(kanan, LEBAR - TEPI, y);
  ctx.textAlign = "left";
  return y + SPASI_ISI;
};

/** Teks rata tengah yang membungkus bila melebihi lebar kertas. */
const tengahMembungkus = (ctx: KonteksGambar, teks: string, y: number, spasi: number): number => {
  if (!teks) return y;
  // wrapCanvasText milik notaDocument.ts menerima CanvasRenderingContext2D;
  // bentuk yang dipakainya persis sama dengan KonteksGambar.
  return wrapCanvasText(ctx as unknown as CanvasRenderingContext2D, teks, TEPI, y, LEBAR_ISI, spasi, "center");
};

/**
 * Tulis seluruh struk ke konteks, kembalikan Y akhir (= tinggi yang dibutuhkan).
 *
 * Dipanggil DUA KALI: sekali pada kanvas kecil hanya untuk mengukur tinggi,
 * sekali lagi pada kanvas sebenarnya untuk menggambar. Menggambar dua kali jauh
 * lebih murah daripada menebak tinggi lalu memotong.
 */
export const tuliskanStruk = (
  ctx: KonteksGambar,
  data: DataStruk,
  logo: CanvasImageSource | null,
  ukuranLogo: UkuranLogo | null = null,
): number => {
  const { transaksi, toko, mode } = data;
  const adalahStruk = mode === "struk";

  ctx.fillStyle = "#000000";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  let y = 16;

  // ===== Kepala toko =====
  // Logo hanya memakan ruang bila memang ada. Tanpa penjagaan ini, toko tanpa
  // receiptLogo akan mendapat ruang kosong menggantung di atas nama toko.
  if (logo && ukuranLogo && ukuranLogo.tinggi > 0) {
    // Lebar DAN tinggi keduanya berasal dari rasio gambar aslinya. Menurunkan
    // lebar dari tinggi lewat angka tetap membuat logo gepeng atau melar —
    // rasio tiap logo berbeda.
    const { lebar: lebarLogo, tinggi: tinggiLogo } = ukuranLogo;
    ctx.drawImage(logo, Math.round((LEBAR - lebarLogo) / 2), y, lebarLogo, tinggiLogo);
    y += tinggiLogo + 12;
  }

  ctx.font = FONT_BRAND;
  y = tengahMembungkus(ctx, toko.brand || "Lina Flowers", y + 20, SPASI_KEPALA);

  if (toko.address) {
    ctx.font = FONT_ALAMAT;
    // `pre-wrap` di layar: baris baru dihormati, sisanya membungkus sendiri.
    for (const baris of String(toko.address).split("\n")) {
      y = baris.trim() ? tengahMembungkus(ctx, baris, y, 21) : y + 21;
    }
  }

  y += 6;
  y = garisPutus(ctx, y);

  // ===== Judul =====
  ctx.font = FONT_JUDUL;
  y = tengahMembungkus(ctx, adalahStruk ? "STRUK PENJUALAN" : "SURAT JALAN", y + 18, 26);
  y += 6;

  // ===== Meta =====
  const tanggal = new Date(transaksi.tanggal);
  ctx.font = FONT_META;
  ctx.textAlign = "left";
  const meta = [
    `DATE      : ${tanggal.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}`,
    `TIME      : ${tanggal.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}`,
    `CASHIER   : ${(transaksi.nama_kasir || "-").toUpperCase()}`,
    `PELANGGAN : ${(transaksi.nama_pembeli || "-").toUpperCase()}`,
    `NO TRX    : ${transaksi.retailCode ?? `TRX-${String(transaksi.trxNumber ?? transaksi.id).padStart(4, "0")}`}`,
  ];
  for (const baris of meta) {
    ctx.fillText(baris, TEPI, y);
    y += SPASI_META;
  }

  y += 4;
  y = garisPutus(ctx, y);
  y += 16;

  // ===== Rincian barang =====
  for (const item of transaksi.items) {
    const namaPenuh =
      item.product.nama_produk +
      (item.variantName ? ` (${item.variantName})` : "") +
      (item.label ? ` — ${item.label}` : "");

    ctx.font = FONT_NAMA;
    ctx.textAlign = "left";
    // Nama panjang TURUN ke baris berikutnya, tidak terpangkas dan tidak meluber.
    y = wrapCanvasText(ctx as unknown as CanvasRenderingContext2D, namaPenuh, TEPI, y, LEBAR_ISI, SPASI_ISI, "left");

    const hargaSatuan = item.jumlah > 0 ? item.subtotal / item.jumlah : 0;
    const satuan = formatUnitPriceSatuan(hargaSatuan, item.satuanHarga);
    const qty = formatQtySatuan(item.jumlah, item.satuanHarga);

    ctx.font = FONT_BARIS;
    if (adalahStruk) {
      y = barisKiriKanan(ctx, `${qty} x ${satuan.value.toLocaleString("id-ID")}`, rupiah(item.subtotal), y);
    } else {
      // Surat jalan: jumlah saja, tanpa harga satuan maupun subtotal.
      ctx.textAlign = "left";
      ctx.fillText(qty, TEPI, y);
      y += SPASI_ISI;
    }
    y += 6;
  }

  y += 2;
  y = garisPutus(ctx, y);

  // ===== Total (hanya mode struk) =====
  if (adalahStruk) {
    ctx.font = FONT_META;
    for (const row of retailSaleRows(transaksi.retailBreakdown))
      y = barisKiriKanan(ctx, row.label, `${row.amount < 0 ? "-" : ""}${rupiah(Math.abs(row.amount))}`, y + 10);
    ctx.font = FONT_TOTAL;
    y = barisKiriKanan(ctx, "TOTAL", rupiah(transaksi.total_harga), y + 20);
    y += 4;
    y = garisPutus(ctx, y);
  }

  // ===== Penutup =====
  if (toko.footer) {
    ctx.font = FONT_PENUTUP;
    y += 16;
    for (const baris of String(toko.footer).split("\n")) {
      y = baris.trim() ? tengahMembungkus(ctx, baris, y, 20) : y + 20;
    }
  }

  // Ruang kosong di kaki supaya baris terakhir tidak menempel pisau/sobekan.
  return y + 16;
};

/**
 * Ukuran cetak logo, menjaga rasio aslinya.
 *
 * Lebar diutamakan memenuhi lebar isi kertas; tinggi mengikuti rasio. Bila
 * hasilnya terlalu jangkung, tingginya dipangkas dan lebarnya ikut menyusut —
 * bukan dipaksa, supaya gambar tidak pernah gepeng.
 */
export const hitungUkuranLogo = (lebarAsli: number, tinggiAsli: number): UkuranLogo | null => {
  if (!(lebarAsli > 0) || !(tinggiAsli > 0)) return null;
  const rasio = tinggiAsli / lebarAsli;
  let lebar = LEBAR_ISI;
  let tinggi = Math.round(lebar * rasio);
  if (tinggi > TINGGI_LOGO_MAKS) {
    tinggi = TINGGI_LOGO_MAKS;
    lebar = Math.round(tinggi / rasio);
  }
  return { lebar, tinggi: Math.max(1, tinggi) };
};

/**
 * Siapkan logo sebagai kanvas yang SUDAH di-halftone, pada ukuran cetak final.
 *
 * Dua hal penting:
 *   1. Dithering dilakukan pada ukuran akhir. Kalau digambar lalu diperkecil,
 *      penskalaan mencampur titik hitam-putih menjadi abu lagi dan hasil
 *      halftone-nya hilang.
 *   2. Latar dicat putih dulu, supaya bagian transparan logo tidak ikut
 *      dihitung sebagai nada gelap.
 */
export const siapkanKanvasLogo = (
  gambar: CanvasImageSource,
  ukuran: UkuranLogo,
): HTMLCanvasElement | null => {
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, ukuran.lebar);
  kanvas.height = Math.max(1, ukuran.tinggi);
  const ctx = kanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, kanvas.width, kanvas.height);
  ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  const isi = ctx.getImageData(0, 0, kanvas.width, kanvas.height);
  ditherGambar(isi);
  ctx.putImageData(isi, 0, 0);
  return kanvas;
};

/**
 * Render struk menjadi ImageData siap disandikan ESC/POS.
 *
 * Latar sengaja dicat PUTIH lebih dulu: kanvas baru bersifat transparan, dan
 * ambang hitam-putih memperlakukan transparan sebagai kertas — mengecat putih
 * membuat niat itu tegas alih-alih bergantung pada nilai bawaan.
 */
export const renderStrukKeImageData = async (data: DataStruk): Promise<ImageData> => {
  let logo: CanvasImageSource | null = null;
  let ukuranLogo: UkuranLogo | null = null;

  if (data.toko.receiptLogo) {
    try {
      const asli = await loadImage(data.toko.receiptLogo);
      ukuranLogo = hitungUkuranLogo(asli.width, asli.height);
      // Logo dipakai dalam bentuk kanvas ter-halftone, bukan gambar aslinya:
      // tanpa itu logo terang (luminansi rata-rata 235) hampir seluruhnya
      // lenyap saat diambang, dan di kertas tampak tidak tercetak.
      logo = (ukuranLogo && siapkanKanvasLogo(asli, ukuranLogo)) || asli;
    } catch {
      // Logo gagal dimuat bukan alasan membatalkan cetak — struk tetap keluar
      // dengan nama toko sebagai kepala.
      logo = null;
      ukuranLogo = null;
    }
  }

  // Lintasan 1: ukur tinggi pada kanvas kecil.
  const kanvasUkur = document.createElement("canvas");
  kanvasUkur.width = LEBAR;
  kanvasUkur.height = 8;
  const ctxUkur = kanvasUkur.getContext("2d");
  if (!ctxUkur) throw new Error("Peramban tidak menyediakan konteks canvas 2D.");
  const tinggi = Math.ceil(tuliskanStruk(ctxUkur, data, logo, ukuranLogo));

  // Lintasan 2: gambar sungguhan.
  const kanvas = document.createElement("canvas");
  kanvas.width = LEBAR;
  kanvas.height = tinggi;
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("Peramban tidak menyediakan konteks canvas 2D.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, LEBAR, tinggi);
  tuliskanStruk(ctx, data, logo, ukuranLogo);

  return ctx.getImageData(0, 0, LEBAR, tinggi);
};
