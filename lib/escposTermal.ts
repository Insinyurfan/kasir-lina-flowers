// Perintah ESC/POS untuk printer termal 58mm.
//
// Modul MURNI: tidak menyentuh DOM, Bluetooth, atau React — supaya bisa diuji
// sendirian dengan skrip node biasa, dan supaya kesalahan penyandian bisa
// ditemukan tanpa printer di tangan.
//
// Isi struk dikirim sebagai GAMBAR (raster), bukan teks. Alasannya ada di
// design.md keputusan 1: struk memuat logo toko dan tata letak yang sudah
// mapan; menyusun ulang jadi teks ESC/POS akan membuang logo dan memaksa
// tata letak baru dalam batas 32 karakter per baris.

// Lebar cetak printer 58mm pada 203 dpi. Kelipatan 8 supaya pas satu byte
// per 8 titik — 384 / 8 = 48 byte per baris.
export const LEBAR_TITIK_58MM = 384;

// Tinggi maksimum satu perintah raster. Banyak printer termal murah punya
// penyangga terbatas dan menggantung bila diberi raster setinggi ribuan baris,
// jadi gambar dipecah menjadi pita (design.md keputusan 4).
export const TINGGI_PITA = 128;

// Ambang luminansi untuk TEKS: di bawah ini dianggap hitam (tinta).
//
// Sengaja jauh di atas titik tengah 128. Teks digambar dengan anti-alias, jadi
// tepi setiap huruf berupa abu-abu. Pada 128, tepi itu dibuang dan huruf kecil
// tercetak tipis dan putus-putus di kertas termal. Pada 176 tepinya ikut jadi
// tinta, sehingga huruf utuh. Latar kertas (255) tetap aman jauh di atasnya.
export const AMBANG_HITAM = 176;

const ESC = 0x1b;
const GS = 0x1d;

/** `ESC @` — kembalikan printer ke setelan awal. Selalu dikirim paling depan. */
export const perintahInisialisasi = (): Uint8Array => new Uint8Array([ESC, 0x40]);

/** Umpan kertas sebanyak `baris` baris teks. Dipakai di akhir agar struk bisa disobek. */
export const perintahUmpanBaris = (baris: number): Uint8Array => {
  const n = Math.max(0, Math.min(255, Math.round(baris)));
  // ESC d n — umpan n baris sekaligus, lebih hemat daripada mengirim n buah LF.
  return new Uint8Array([ESC, 0x64, n]);
};

/**
 * `GS V 66 n` — potong sebagian, setelah mengumpan n titik.
 *
 * Printer saku umumnya TIDAK punya pisau dan akan mengabaikan perintah ini
 * dengan aman. Disediakan terpisah dan tidak dipakai secara default; pengirim
 * struk memilih umpan baris saja supaya perilakunya sama di semua printer.
 */
export const perintahPotong = (umpanTitik = 0): Uint8Array => {
  const n = Math.max(0, Math.min(255, Math.round(umpanTitik)));
  return new Uint8Array([GS, 0x56, 66, n]);
};

// ===== Gambar → bitmap 1 bit =====

/** Bentuk data gambar yang diterima. Sengaja lebih longgar dari `ImageData`
 *  supaya bisa diuji di node tanpa canvas. */
export type DataGambar = {
  width: number;
  height: number;
  data: Uint8ClampedArray | Uint8Array;
};

export type BitmapMono = {
  lebar: number;
  tinggi: number;
  /** 1 bit per titik, MSB dulu. Bit bernilai 1 = hitam (dicetak). */
  bit: Uint8Array;
  /** Byte per baris = lebar / 8. */
  byktPerBaris: number;
};

/**
 * Ubah gambar RGBA menjadi bitmap 1 bit dengan ambang luminansi.
 *
 * Ambang keras, bukan dithering: isi struk hampir seluruhnya teks dan garis,
 * yang justru rusak oleh dithering — hurufnya jadi berbintik. Logo ditangani
 * terpisah dengan ditherGambar() SEBELUM sampai ke sini, sehingga pikselnya
 * sudah murni hitam/putih dan tidak terpengaruh ambang ini.
 *
 * Piksel transparan dianggap PUTIH, bukan hitam. Kalau tidak, area kosong pada
 * logo ber-alpha akan keluar sebagai blok tinta pekat.
 */
export const gambarKeBitmapMono = (gambar: DataGambar, ambang = AMBANG_HITAM): BitmapMono => {
  const { width: lebar, height: tinggi, data } = gambar;

  if (!Number.isInteger(lebar) || lebar <= 0) {
    throw new Error(`Lebar gambar harus bilangan bulat positif, diterima ${lebar}.`);
  }
  if (lebar % 8 !== 0) {
    throw new Error(
      `Lebar gambar harus kelipatan 8 titik (satu byte = 8 titik), diterima ${lebar}. ` +
        `Untuk printer 58mm pakai ${LEBAR_TITIK_58MM}.`
    );
  }
  if (!Number.isInteger(tinggi) || tinggi <= 0) {
    throw new Error(`Tinggi gambar harus bilangan bulat positif, diterima ${tinggi}.`);
  }
  if (data.length < lebar * tinggi * 4) {
    throw new Error(`Data gambar kurang panjang: butuh ${lebar * tinggi * 4} byte, ada ${data.length}.`);
  }

  const byktPerBaris = lebar / 8;
  const bit = new Uint8Array(byktPerBaris * tinggi);

  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const i = (y * lebar + x) * 4;
      const alpha = data[i + 3];
      // Transparan = kertas kosong.
      if (alpha < 128) continue;

      const luminansi = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (luminansi < ambang) {
        bit[y * byktPerBaris + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }

  return { lebar, tinggi, bit, byktPerBaris };
};

/**
 * Halftone Floyd–Steinberg, di tempat, menghasilkan piksel murni hitam/putih.
 *
 * KENAPA PERLU: ambang keras membuang seluruh nada tengah. Logo toko yang
 * terang (luminansi rata-rata 235) nyaris hilang seluruhnya — hanya 2,4% piksel
 * yang lolos jadi hitam, sehingga di kertas tampak seperti tidak tercetak.
 * Driver printer Windows tidak mengalami ini karena ia menghalftone sendiri.
 * Dithering menyebarkan galat pembulatan ke piksel tetangga, sehingga nada
 * terang muncul sebagai pola titik renggang — persis cara kerja driver itu.
 *
 * Dipakai HANYA untuk gambar (logo). Teks tetap memakai ambang keras, karena
 * dithering justru membuat huruf berbintik dan sulit dibaca.
 */
export const ditherGambar = (gambar: DataGambar): void => {
  const { width: lebar, height: tinggi, data } = gambar;

  // Galat disimpan terpisah dalam angka pecahan. Menyimpannya kembali ke
  // Uint8ClampedArray akan membulatkan dan memangkas di 0..255, sehingga galat
  // yang seharusnya merambat justru hilang.
  const abu = new Float32Array(lebar * tinggi);
  for (let i = 0; i < lebar * tinggi; i++) {
    const o = i * 4;
    const alpha = data[o + 3] / 255;
    const lum = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    // Piksel transparan diperlakukan sebagai kertas putih.
    abu[i] = lum * alpha + 255 * (1 - alpha);
  }

  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const i = y * lebar + x;
      const lama = abu[i];
      const baru = lama < 128 ? 0 : 255;
      const galat = lama - baru;
      abu[i] = baru;

      // Sebarkan galat ke tetangga kanan dan baris bawah (7/3/5/1 per 16).
      if (x + 1 < lebar) abu[i + 1] += (galat * 7) / 16;
      if (y + 1 < tinggi) {
        if (x > 0) abu[i + lebar - 1] += (galat * 3) / 16;
        abu[i + lebar] += (galat * 5) / 16;
        if (x + 1 < lebar) abu[i + lebar + 1] += (galat * 1) / 16;
      }
    }
  }

  for (let i = 0; i < lebar * tinggi; i++) {
    const o = i * 4;
    const v = abu[i] <= 0 ? 0 : 255;
    data[o] = v;
    data[o + 1] = v;
    data[o + 2] = v;
    data[o + 3] = 255;
  }
};

// ===== Bitmap → perintah raster =====

/**
 * Susun perintah `GS v 0` untuk satu bitmap, dipecah menjadi pita setinggi
 * `tinggiPita` baris. Mengembalikan satu potongan per pita, supaya pemanggil
 * bisa mengirimnya bertahap dan kegagalan terlihat lebih awal.
 *
 * Format tiap perintah: GS v 0 m xL xH yL yH <data>
 *   m       = 0 (ukuran normal)
 *   xL, xH  = byte per baris, 16 bit little-endian
 *   yL, yH  = jumlah baris pada pita ini, 16 bit little-endian
 */
export const perintahRaster = (bitmap: BitmapMono, tinggiPita = TINGGI_PITA): Uint8Array[] => {
  const { lebar, tinggi, bit, byktPerBaris } = bitmap;
  const tinggiMaks = Math.max(1, Math.min(255, Math.round(tinggiPita)));
  const potongan: Uint8Array[] = [];

  for (let mulai = 0; mulai < tinggi; mulai += tinggiMaks) {
    const barisPita = Math.min(tinggiMaks, tinggi - mulai);
    const panjangData = barisPita * byktPerBaris;
    const buf = new Uint8Array(8 + panjangData);

    buf[0] = GS;
    buf[1] = 0x76; // 'v'
    buf[2] = 0x30; // '0'
    buf[3] = 0x00; // m — ukuran normal
    buf[4] = byktPerBaris & 0xff;
    buf[5] = (byktPerBaris >> 8) & 0xff;
    buf[6] = barisPita & 0xff;
    buf[7] = (barisPita >> 8) & 0xff;
    buf.set(bit.subarray(mulai * byktPerBaris, mulai * byktPerBaris + panjangData), 8);

    potongan.push(buf);
  }

  // `lebar` tidak dipakai langsung di sini — byktPerBaris sudah menurunkannya —
  // tapi dibiarkan tereja agar bentuk BitmapMono tetap jelas saat dibaca ulang.
  void lebar;
  return potongan;
};

/** Gabungkan beberapa potongan byte menjadi satu. */
export const gabungBytes = (bagian: Uint8Array[]): Uint8Array => {
  const total = bagian.reduce((n, b) => n + b.length, 0);
  const hasil = new Uint8Array(total);
  let posisi = 0;
  for (const b of bagian) {
    hasil.set(b, posisi);
    posisi += b.length;
  }
  return hasil;
};

/**
 * Rangkai satu cetakan utuh dari sebuah gambar: inisialisasi, raster berpita,
 * lalu umpan kertas di akhir supaya struk bisa disobek tanpa memotong isinya.
 */
export const susunCetakanGambar = (gambar: DataGambar, opsi?: { umpanAkhir?: number; ambang?: number }): Uint8Array => {
  const bitmap = gambarKeBitmapMono(gambar, opsi?.ambang ?? AMBANG_HITAM);
  return gabungBytes([
    perintahInisialisasi(),
    ...perintahRaster(bitmap),
    perintahUmpanBaris(opsi?.umpanAkhir ?? 4),
  ]);
};
