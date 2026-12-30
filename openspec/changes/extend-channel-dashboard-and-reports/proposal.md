## Why

Transaksi retail sudah masuk histori POS, tetapi laporan lama belum memisahkan kanal, komponen ongkir, refund, dan antrean produksi. Pemilik memerlukan angka operasional yang dapat dicocokkan sampai transaksi sumber sebelum pilot.

## What Changes

- Tambah laporan Owner per hari/bulan WIB dengan filter kanal, ringkasan transaksi dan pembayaran, produk terlaris, serta rincian yang dapat ditelusuri.
- Pisahkan komponen retail, refund terkonfirmasi, biaya ongkir aktual, dan pengecualian pembayaran/pemenuhan tanpa menjumlahkan order online sebagai penjualan kedua.
- Tampilkan dashboard ringkas lintas kanal dan ekspor CSV dari angka yang sama; sejajarkan filter tanggal dashboard dan histori lama ke WIB.
- Beri label angka sebagai nilai tercatat operasional. Definisi omzet/laba resmi tetap menunggu kebijakan pemilik; laporan historis tidak diubah.

## Capabilities

### New Capabilities

- `channel-operational-reports`: Rekonsiliasi kanal, pembayaran, retail, produksi dan pengecualian dengan periode WIB dan batas akses Owner.

### Modified Capabilities

Tidak ada.

## Impact

API dan halaman laporan baru, navigasi Owner, sumber Transaction/Payment/OnlineOrder dan tabel retail yang sudah ada. Tidak ada migrasi, perubahan order, status pembayaran, atau angka laporan lama.
