## Why

[Keputusan H1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru) mewajibkan setiap rincian pembelian dan penjualan tetap utuh saat produk dihentikan. Saat ini Owner masih bisa menghapus detail transaksi lewat master produk, dan nama pada cetak ulang dapat berubah mengikuti katalog meskipun total nota tetap sama.

## What Changes

- **BREAKING** Kedua endpoint hapus permanen menolak produk yang pernah dipakai pada transaksi atau permintaan pesanan, baik aktif maupun sudah diarsipkan. Pengguna mendapat penjelasan dan pilihan **Arsipkan** jika produk masih aktif. Hak Owner tetap diperlukan untuk menghapus produk yang benar-benar bebas rujukan.
- Lindungi varian melalui penghapusan langsung maupun penyuntingan daftar varian pada produk. Cegah perubahan sebagian dan pembersihan foto saat operasi ditolak.
- Pertahankan nama produk, variasi, harga efektif, jumlah, satuan dan subtotal setiap baris beserta label pelanggan, relasi pembayaran, packing, tugas, setoran dan upah. Gunakan salinan data saat transaksi untuk nota baru. Bedakan bukti historis dari nama yang masih tersedia pada data lama.
- Selaraskan riwayat, rekap, cetak ulang, unduhan dan surat jalan. Pertahankan format dokumen, batas akses Phase 0.2, alur manual P1 dan perilaku stok lama S1.
- Uji perubahan master, akses dan operasi bersamaan di lingkungan terisolasi, termasuk perbandingan dua baris senilai Rp44.000 pada [POS-08](../../../../docs/baseline/kasus-regresi.md#pos-08--histori-setelah-perubahan-master).

## Capabilities

### New Capabilities

- `sales-history-integrity` menjaga keutuhan rincian pembelian dan penjualan, keputusan hapus atau arsip, sumber data historis serta konsistensi laporan dan dokumen sesudah perubahan master.

### Modified Capabilities

Tidak ada. Batas akses `internal-api-boundaries` tetap berlaku. Izin mengajukan operasi hapus tunduk pada pemeriksaan integritas.

## Impact

- Jalur terdampak mencakup `/api/produk`, `/api/produk/[id]`, `/api/produk/[id]/variants`, transaksi POS dan manual, penerimaan request, halaman produk, laporan serta pembentuk dokumen. Lihat [peta H1](../../../../docs/baseline/pos-dan-database.md#h1--histori-arsip-dan-penghapusan).
- Desain mengusulkan penambahan kolom kompatibel di Prisma untuk rincian yang belum tersimpan. Perubahan skema dan pengisian data dibahas untuk tahap implementasi dan harus diuji terisolasi dahulu. Proposal ini tidak mengubah database.
- Cakupan pembelian mengikuti data yang tersedia di request dan transaksi pelanggan. Tidak ditemukan model pengadaan tersendiri dalam skema lokal. Tidak ada modul baru untuk pengadaan, perubahan aturan koreksi nota oleh Owner, pemulihan spekulatif data hilang, penetapan upah retail atau peluncuran ke produksi.
