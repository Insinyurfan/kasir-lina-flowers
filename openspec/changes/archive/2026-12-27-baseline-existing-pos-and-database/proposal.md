## Why

Lina Flowers akan mengembangkan retail MTO di atas POS yang sudah digunakan. Sebelum mengubah izin, penghapusan produk atau stok, tim perlu dapat membandingkan hasil kasir, histori, laporan dan cetak ulang serta membedakan perilaku kode sekarang dari [keputusan terbaru pemilik](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru).

## What Changes

- Susun acuan kondisi awal yang dapat diperiksa ulang dari versi repository, skema Prisma, riwayat perubahan struktur dan inventaris API yang sudah ada. Tandai setiap fakta menurut bukti lokal, metadata aktif terverifikasi atau status belum terverifikasi.
- Petakan izin per operasi untuk Phase 0.2, serta jalur arsip, pemulihan, hapus dan ketergantungan cetak pada master produk untuk Phase 0.3. Identifikasi risiko kehilangan nama, variasi, harga, jumlah, satuan dan subtotal dari histori pembelian dan penjualan.
- Catat pemakaian stok numerik di jalur lama. Nilai seperti `99999` tidak mengukur ketersediaan atau kapasitas. Dokumentasikan produksi manual, tercatat dan campuran tanpa menjadikan administrasi pengrajin atau upah sebagai prasyarat penyelesaian.
- Definisikan contoh sintetis dengan hasil pembanding untuk POS, pembayaran, piutang, laporan WIB, produksi dan dokumen cetak. Bedakan hasil yang telah diamati, hasil menurut kode dan target yang belum terpenuhi.
- Susun daftar risiko, bukti penerimaan dan prosedur pemulihan untuk perubahan berikutnya. Gunakan kembali inventaris dan roadmap lama.

## Capabilities

### New Capabilities

Tidak ada kapabilitas aplikasi baru. Hasil Phase 0.1 berupa dokumentasi acuan dan skenario regresi yang dapat diulang.

### Modified Capabilities

Tidak ada perubahan persyaratan perilaku aplikasi pada fase ini. Metadata change menggunakan `skip_specs: true`. Keputusan pemilik menjadi batas penerimaan pada fase terkait, termasuk ketika kode saat ini belum memenuhinya.

## Impact

- **Hasil saat apply kelak** berupa dokumen acuan versi tertentu, matriks sumber dan risiko, kasus pembanding sintetis, serta rencana verifikasi dan pemulihan. Rincian terdapat di [design.md](design.md) dan [tasks.md](tasks.md).
- **Referensi baca** mencakup `prisma/`, handler API, POS, pengelolaan produk, produksi, laporan, utilitas cetak dan pengujian yang tersedia. Bandingkan dengan change aktif tanpa mengubah tugas atau statusnya.
- **Batas** mencakup seluruh Phase 0.1. Tidak ada perubahan runtime, dependensi, skema, data, konfigurasi produksi atau deployment. Tidak ada penghapusan percobaan pada data nyata. Jika metadata aktif tak dapat diverifikasi secara aman, tulis keterbatasannya. Jangan menyimpulkan skema aktif identik dengan skema lokal.
