## Why

Harga eceran Lina Flowers per pcs ditetapkan terpisah dari patokan grosir dan negosiasi pelanggan. Setelah [Phase 1.1](../../../specs/mto-product-availability/spec.md), produk yang bisa dibuat belum tentu memiliki harga eceran atau konversi satuan yang dapat dipakai dengan aman.

## What Changes

- Sediakan pengaturan harga retail per pcs untuk produk dan varian di master yang sama. Usulkan hak kelola khusus Owner dan pewarisan per varian hanya bila dipilih secara eksplisit.
- Tambahkan pemeriksaan satuan dan faktor pcs per produk. Tandai data yang perlu diperiksa tanpa mengubah data lama atau menebak faktor.
- Hitung harga retail dan subtotal di server berdasarkan pilihan terkini. Pisahkan hasil pemeriksaan harga dari keputusan publikasi. Jumlah besar tetap menggunakan harga per pcs.
- Pertahankan harga khusus, pembulatan, satuan, kode pelanggan dan koreksi kasir. Bandingkan hasil per baris terhadap pembanding lama dan simpan faktor yang terbukti untuk rincian penjualan baru.
- Uji pembatasan akses, perubahan bersamaan, histori, pemulihan serta ketiadaan kebocoran harga melalui katalog dan pesanan manual.

## Capabilities

### New Capabilities

- `channel-pricing-and-product-units` mengatur harga per kanal, konversi tepercaya, pemeriksaan harga retail dan kompatibilitas dengan harga kasir.

### Modified Capabilities

Tidak ada. [Akses API](../../../specs/internal-api-boundaries/spec.md), [proteksi histori](../../../specs/sales-history-integrity/spec.md) dan aturan MTO tetap berlaku.

## Impact

- Acuan bisnis meliputi [harga dan satuan](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#62-pilihan-penyimpanan-harga-usul) dan [pembanding kasir](../../../../docs/baseline/kasus-regresi.md). Angka simulasi hanya digunakan untuk pengujian.
- Perubahan yang diusulkan mencakup Prisma/PostgreSQL, layanan harga server, kontrol Owner pada produk, pemeriksaan rujukan hapus, pencatatan transaksi, serta pengujian POS, nota manual dan request.
- Phase 1.3 memilih kanal dan menerbitkan produk. Etalase dan cart retail menyusul pada 2.1 dan 2.2. Phase 1.2 tidak membuka checkout, mengubah negosiasi lama, mengatur upah retail atau mengisi harga produksi.
