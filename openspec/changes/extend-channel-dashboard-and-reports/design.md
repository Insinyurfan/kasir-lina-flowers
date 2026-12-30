## Keputusan

- Tambah `/api/laporan-kanal` dan `/laporan-kanal` terpisah dari laporan historis untuk menghindari perubahan definisi diam-diam. API Owner only, `private, no-store`.
- Rentang `mulai`/`selesai` memakai util `lib/waktu.ts`; mode harian dan bulanan dipilih UI. Batas maksimal 366 hari agar respons terkontrol; semua agregasi memakai filter server.
- Sumber nilai order adalah Transaction; relasi order hanya memperinci sale retail. Payment ditotal menurut Payment.tanggal. Refund CONFIRMED menurut bankConfirmedAt. Biaya aktual dari RetailShippingCost; tidak dihitung sebagai penjualan.
- Breakdown retail diambil dari snapshot `retailBreakdown`/OnlineOrder yang dihubungkan oleh sourceOrderId. Bila sumber tidak cocok, tampilkan exception, jangan mengoreksi otomatis.
- LEGACY tetap kategori eksplisit. Tidak menaksir kanal historis atau HPP. Nilai transaksi bukan angka omzet/laba resmi. Halaman menampilkan definisi ini dan mengekspor CSV dengan angka yang sama.
- Read only, tanpa perubahan DB. Pengujian memakai fixtures agregasi dan API auth, regresi POS/refund, build dan Preview.

## Risiko

Transaksi lama memiliki snapshot parsial; nama historis dipakai bila tersedia, selebihnya diberi label sumber tak lengkap. Biaya pengiriman yang belum dicatat tampak sebagai pengecualian, bukan nol biaya riil. Kebijakan akuntansi akhir tetap menunggu Owner.
