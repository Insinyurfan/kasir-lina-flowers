## Why

Harga ongkir pada checkout adalah snapshot penawaran, sedangkan tagihan kurir setelah pengemasan dapat berbeda. Tanpa catatan per paket, toko tidak bisa menelusuri selisih atau memastikan keputusan Owner sebelum paket dijemput.

## What Changes

- Catat ongkir aktual per paket, bukti/rujukan tagihan, pelaku, waktu, dan versi perubahan.
- Hitung jumlah ongkir aktual, ongkir yang dibayar pembeli setelah voucher, subsidi promo, dan selisih secara terpisah. Harga order dan bukti pembayaran tetap tidak berubah.
- Terapkan toleransi awal nol untuk kelebihan ongkir. Owner meninjau dan menyetujui selisih sebelum pemenuhan dapat diteruskan; persetujuan gugur bila biaya diperbarui.
- Tambah layar operasional dan penjagaan server pada pencatatan resi. Tidak ada penagihan tambahan otomatis.

## Capabilities

### New Capabilities

- `retail-shipping-cost-reconciliation`: Rekonsiliasi ongkir aktual per paket dan keputusan selisih.

### Modified Capabilities

- `retail-manual-shipment-tracking`: Resi menunggu rekonsiliasi ongkir yang lengkap dan persetujuan selisih jika perlu.

## Impact

Skema PostgreSQL/Prisma, API dan halaman pengiriman retail, validasi resi, tes PostgreSQL/browser, serta dokumen operasi. Produk dan katalog manual tidak berubah.
