## Context

`OnlineOrder` dan `RetailPaymentAttempt` sudah dibedakan dari `Transaction` POS. Status `PAID` saat ini hanya memutakhirkan order, klaim voucher, histori dan email. `Transaction` menjadi sumber histori/dashboard lama; `Payment` menjadi bukti penerimaan. Nomor TRX POS dipilih oleh kode lama dan belum menjadi sequence global. Produk order pending saat ini hanya memakai ID snapshot tanpa FK.

## Goals / Non-Goals

**Goals:** Penjualan satu kali, snapshot penuh, keterlacakan kanal, perlindungan dari operasi POS, migrasi aman dan pengujian idempoten.

**Non-Goals:** Menetapkan definisi laba/omzet neto/refund untuk laporan Phase 6, membentuk tugas/upah/stok otomatis, mengaktifkan pembayaran nyata, atau menyatukan akun tamu dengan master pelanggan.

## Decisions

- Tambah `Transaction.channel` dengan nilai bawaan `LEGACY`, referensi `onlineOrderId` unik dan kode order `retailCode`; tambah `retailBreakdown` JSON. POS dan penerimaan permintaan manual baru menulis kanal secara eksplisit. Nilai lama tetap `LEGACY` agar tidak diklasifikasikan tanpa bukti.
- Pada cabang pelunasan resmi di transaksi database yang sama, buat `Transaction` dan `Payment` dari snapshot `OnlineOrder`, `OnlineOrderItem`, serta waktu `settledAt`. `total_harga` dan nominal Payment sama dengan total order. Baris item mempertahankan bruto barang; selisih packing/ongkir/diskon berada di `retailBreakdown`, tidak dipaksakan sebagai produk palsu.
- `trxNumber` untuk retail tetap kosong karena nomor POS sekarang dapat dialokasikan paralel. Kode retail yang unik menjadi identitas tampilan/cetak. Jangan mengubah algoritme nomor POS dalam fase ini.
- Tambah FK `OnlineOrderItem.productId` ke Product dengan RESTRICT; arsip tetap boleh. Integrasi tidak membaca harga katalog. Tidak ada mutasi stok di Phase 5.1 agar pembayaran yang sudah sah tidak ditolak oleh perubahan stok setelah checkout; pengecualian stok ditangani pada pemenuhan Phase 5.2.
- Guard API POST/PATCH/DELETE transaksi dan pembayaran terhadap kanal RETAIL. Tambahkan perlindungan database untuk mutasi/hapus transaksi dan bukti pembayaran retail, termasuk penghapusan massal. Refund tetap dicatat dalam tabel refund, bukan mengedit nominal penjualan asli.
- Histori dan cetak menampilkan `retailCode` dan kanal pada transaksi retail. Laporan lama membaca `Transaction` satu kali; Phase 6 akan menyajikan komponen bruto, refund dan penerimaan neto menurut keputusan akuntansi pemilik.

## Risks / Trade-offs

- Pendapatan pada ringkasan lama yang memakai `total_harga` akan memasukkan ongkir dan packing retail; penguraian komponen, refund serta definisi omzet resmi harus diselesaikan pada Phase 6 sebelum metrik gabungan dipakai untuk keputusan bisnis. Tampilan perlu menyatakan batasnya.
- Produk lama yang akan dihapus setelah order pending tertahan oleh FK; Owner dapat mengarsipkan produk agar tetap hilang dari katalog.
- Jika proyeksi sale gagal, transaksi pelunasan di-rollback dan webhook/reconcile dapat mengulang setelah sebabnya diperbaiki; tidak boleh menandai order PAID tanpa catatan penjualan.

## Migration Plan

Tambahkan kolom dan FK secara aditif, pertahankan hitungan/isi POS. Pulihkan cadangan dan jalankan SQL dua kali pada salinan sebelum target. Terapkan sebelum push aplikasi. Uji pembayaran dummy, duplikat, refund, edit/hapus, laporan, cetak desktop/ponsel, lalu Preview dengan semua gate tetap mati.
