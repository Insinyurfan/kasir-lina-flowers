## Why

Pesanan retail yang lunas kini masuk histori penjualan, tetapi belum mempunyai antrean pengerjaan, QC, atau catatan pengemasan dan penjemputan. Staf perlu menyelesaikan order MTO secara manual tanpa membuat penugasan pengrajin atau upah fiktif.

## What Changes

- Tampilkan antrean order retail lunas dan rekap kebutuhan pcs dari snapshot order; catat jumlah disiapkan dan lolos QC per baris, termasuk koreksi dan histori pelaku.
- Catat pengemasan fisik per paket berdasarkan alokasi snapshot; beri label paket berisi kode, penerima, tujuan dan isi dari snapshot.
- Catat permintaan pickup, serah terima, gagal pickup, terkirim dan retur secara manual dengan jejak audit. Resi memerlukan seluruh item lolos QC dan seluruh paket sudah dikemas.
- Tampilkan status pemenuhan terbatas kepada tamu yang memiliki kunci akses, tanpa informasi pengrajin, biaya internal atau catatan operasional.
- Pertahankan POS, tugas pengrajin, setoran dan upah lama; tidak ada tugas, stok, atau pembayaran baru yang dibuat otomatis.

## Capabilities

### New Capabilities

- `retail-production-and-fulfillment`: Antrean, jumlah fisik, QC, kemasan, pickup manual dan label retail.

### Modified Capabilities

- `retail-manual-shipment-tracking`: Resi menunggu QC dan pengemasan paket selain rekonsiliasi ongkir.
- `retail-guest-order-tracking`: Tamu melihat status pemenuhan manual yang telah dicatat, tanpa data internal.

## Impact

Skema Prisma/PostgreSQL, API serta halaman staf retail, API dan halaman pelacakan tamu, validasi resi, label cetak, uji PostgreSQL/browser, serta migrasi aditif. Katalog permintaan di `/` tetap terpisah.
