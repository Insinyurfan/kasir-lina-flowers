## Why

Order retail yang dibayar sah sudah memiliki status, tetapi belum membentuk catatan penjualan pada histori kasir. Jika angka order dan transaksi dihitung terpisah atau webhook berulang membuat transaksi baru, omzet dan jumlah barang akan ganda.

## What Changes

- Catat tepat satu transaksi penjualan internal saat pembayaran retail pertama kali terverifikasi, memakai snapshot order, rincian barang/packing/ongkir/diskon, kanal retail dan referensi order unik.
- Simpan bukti pembayaran yang cocok dengan total order tanpa membuat piutang atau pelanggan grosir otomatis.
- Pertahankan keterlacakan order, pembayaran, dan penjualan; larang pengeditan atau penghapusan transaksi retail melalui operasi POS biasa. Koreksi mengikuti alur refund/anomali tersendiri.
- Pastikan webhook/rekonsiliasi berulang, produk yang diarsipkan, serta laporan dan cetak lama tidak menggandakan penjualan atau mengubah data historis POS.

## Capabilities

### New Capabilities

- `online-sales-pos-integration`: catatan penjualan tunggal dari pelunasan retail ke histori bersama, snapshot keuangan dan batas operasi POS.

### Modified Capabilities

Tidak ada. Kebijakan histori lama dan alur POS tetap berlaku.

## Impact

Skema Prisma/SQL aditif, transisi pembayaran terverifikasi, API transaksi dan pembayaran internal, tampilan histori/cetak, serta tes PostgreSQL/browser. Tidak mengaktifkan checkout atau pembayaran Preview dan tidak merilis domain produksi.
