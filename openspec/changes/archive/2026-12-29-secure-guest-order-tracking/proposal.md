## Why

Checkout retail kini menyimpan pesanan tamu, tetapi pembeli belum dapat melihat statusnya dengan aman. Kode pesanan saja mudah dibagikan atau ditebak dan tidak boleh membuka alamat, kontak, atau rincian tagihan.

## What Changes

- Tambahkan akses tamu memakai kode pesanan dan bukti rahasia berumur terbatas, dengan pemeriksaan server dan batas percobaan. Bukti awal diberikan hanya kepada pembeli pada respons checkout; pengiriman email otomatis menyusul ketika kanal transaksional tersedia.
- Sediakan halaman pelacakan retail tersendiri tanpa mengubah `/lacak` untuk permintaan manual. Jangan tempatkan bukti akses di URL atau log.
- Owner dapat mencatat resi dan tautan HTTPS yang telah diperiksa untuk paket retail. Pelanggan yang terotorisasi dapat membuka tautan kurir tersebut; sistem tidak membutuhkan Tracking API berbayar.
- Beri jalur penerbitan ulang bukti akses oleh Owner setelah verifikasi pembeli, dengan jejak audit yang tidak menyimpan token mentah.

## Capabilities

### New Capabilities

- `retail-guest-order-tracking`: akses rincian pesanan retail tamu dengan bukti berumur terbatas serta tampilan status yang aman.
- `retail-manual-shipment-tracking`: pencatatan resi dan tautan lacak oleh Owner untuk paket pesanan online.

### Modified Capabilities

- `retail-online-orders`: siklus bukti akses harus tetap terlindungi meski checkout diulang atau produk diarsipkan.

## Impact

Migrasi aditif untuk masa berlaku akses dan catatan pengiriman, API tamu dan Owner, halaman retail, serta respons checkout. Tidak menyentuh transaksi POS atau pelacakan permintaan manual. Aktivasi checkout publik tetap menunggu pembayaran, voucher, dan konfigurasi nyata.
