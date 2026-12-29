## Why

Order, pembayaran, refund dan resi retail sudah memiliki status yang dapat diverifikasi, tetapi pembeli belum menerima email transaksi dan kegagalan pengiriman belum dapat dilacak atau dipulihkan. Antrean email diperlukan sebelum checkout retail dibuka agar bukti akses pesanan tidak hanya tampil sekali di layar.

## What Changes

- Simpan email transaksi dalam outbox yang dibuat pada transaksi database yang sama dengan peristiwa order, pembayaran, refund atau resi; kunci peristiwa unik mencegah pengulangan bisnis menghasilkan email baru.
- Kirim kode dan bukti akses guest melalui pesan awal yang isinya dienkripsi selama menunggu pengiriman; email status berikutnya mengarah ke pelacakan yang tetap meminta bukti akses, tanpa menaruh token pada URL.
- Sediakan pekerja pengiriman Resend bergate mati bawaan, klaim baris atomik, kunci idempoten provider, penjadwalan ulang untuk kegagalan aman, serta tinjauan manual untuk hasil ambigu.
- Tampilkan antrean, kegagalan dan aksi pemulihan terbatas bagi Owner/Admin. Kegagalan email tidak mengulang pembayaran, refund, voucher, atau transaksi POS.

## Capabilities

### New Capabilities

- `retail-transactional-email`: antrean, privasi bukti akses, pengiriman, status dan pemulihan email retail.

### Modified Capabilities

Tidak ada perubahan kontrak bisnis yang sudah ada; email mengikuti transisi tersimpan.

## Impact

Tabel outbox dan audit aditif; integrasi pada checkout, pembayaran, refund, rotasi akses dan resi; adapter HTTP Resend, pekerja yang dipanggil secara aman, serta halaman staf. Dibutuhkan kunci enkripsi, API key dan domain pengirim terverifikasi sebelum aktivasi. Checkout, pembayaran, refund dan email tetap mati di Preview hingga data/provider siap; domain produksi tidak diubah.
