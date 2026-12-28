## Context

Lihat `proposal.md` dan `specs/shipping-package-estimation/spec.md`. Phase 1.3 menyimpan berat gram serta panjang, lebar, tinggi milimeter per pcs, termasuk override empat ukuran varian secara bersama. Keranjang retail menyimpan ID dan jumlah; katalog publik sengaja tidak mengirim ukuran. Pengukuran paket nyata dan aturan kemasan toko belum tersedia.

## Goals / Non-Goals

**Goals:** Kalkulator domain yang deterministik dan dapat diuji untuk memvalidasi rencana fisik satu atau beberapa paket, tanpa meminta data internal melalui API publik.

**Non-Goals:** Menebak susunan barang, menentukan jenis kemasan, tarif SiCepat/provider, pembulatan berat tagihan, biaya packing pelanggan, penyimpanan aturan, checkout, atau pengajuan pickup.

## Decisions

### 1. Rencana eksplisit dari sisi server

Kalkulator menerima baris beridentitas produk+varian, jumlah dan empat ukuran efektif, serta daftar paket yang masing-masing memuat alokasi baris, berat kemasan, ukuran luar dan identitas versi rencana. Panggilan berikutnya wajib membangun input dari data server serta rencana Owner/aturan yang sudah disahkan. Alternatif mengirim berat dari browser ditolak karena dapat dimanipulasi. Alternatif memakai volume unit dijumlahkan sebagai ukuran luar ditolak karena bentuk bando dan susunan campuran tidak linear.

### 2. Angka dasar, bukan berat tagihan

Keluaran berisi gram fisik isi/kemasan/total dan dimensi luar milimeter tiap paket. Volume luar dapat dihitung sebagai data geometris, tetapi faktor volumetrik serta pembulatan tetap milik layanan kurir ketika quote diintegrasikan. Alternatif pembagi 6.000 atau tarif default ditolak karena belum dikonfirmasi untuk akun toko.

### 3. Validasi atomik dan hasil bertipe

Untuk kekurangan data atau alokasi yang tidak lengkap, kembalikan `NOT_READY` dengan alasan tanpa daftar paket siap kutip. Jumlah, ukuran dan total dibatasi bilangan bulat aman; tidak ada pembulatan diam-diam. Untuk hasil siap, sertakan versi rencana agar perubahan aturan di masa depan tidak menafsirkan ulang quote lama. Alternatif menerima paket parsial ditolak karena ongkir beberapa paket harus dihitung dari seluruh pilihan.

## Risks / Trade-offs

- **Rencana manual dapat berbeda dari kemasan setelah QC** → tandai hasil sebagai estimasi; perubahan fisik memerlukan quote baru dan rekonsiliasi pada fase berikutnya.
- **Belum ada master rencana tersimpan** → tahap ini hanya menyediakan domain yang aman; tidak ada ongkir pelanggan sampai Owner mengukur serta mengesahkan aturan dan integrasi tarif.
- **Barang yang dapat dilipat atau disusun tidak mengikuti volume unit** → tidak simpulkan dimensi paket otomatis dari ukuran unit.

## Migration Plan

Tidak ada perubahan skema atau data. Terapkan modul dan tes pada cabang Preview; rollback cukup kembali ke commit sebelumnya. Integrasi dengan master rencana dan tarif kurir membutuhkan change terpisah sebelum checkout.
