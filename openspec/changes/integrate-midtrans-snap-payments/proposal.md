## Why

Pesanan retail saat ini berhenti pada `WAITING_PAYMENT` tanpa tagihan atau verifikasi dana. Voucher sudah dapat menahan kuota, sehingga perlu penyelesaian pembayaran yang aman sebelum checkout dapat dibuka.

## What Changes

- Sediakan percobaan pembayaran Midtrans Snap untuk order tamu yang telah diverifikasi, dengan referensi unik, nominal terkunci, dan redirect resmi.
- Proses webhook yang diautentikasi dan periksa status provider sebelum menandai lunas, gagal atau kedaluwarsa. Simpan peristiwa dan hasilnya tanpa menggandakan efek bisnis.
- Finalisasi atau lepaskan klaim voucher ketika status dana telah definitif; sediakan rekonsiliasi untuk status tidak diketahui, event terlambat, dan konflik.
- Tampilkan cara melanjutkan pembayaran serta status verifikasi pada akses order tamu. Semua pembuatan tagihan berada di balik gate pembayaran yang mati secara bawaan.

## Capabilities

### New Capabilities

- `retail-snap-payments`: percobaan Snap, verifikasi notifikasi dan status, rekonsiliasi, serta efek pembayaran pada order dan voucher.

### Modified Capabilities

Tidak ada. Kontrak order dan voucher yang ada sudah menyatakan pelunasan sebagai pemicu terpisah; change ini menetapkan perilaku pemicu tersebut.

## Impact

Skema percobaan dan peristiwa pembayaran, API tamu/webhook/staf, adapter Midtrans, tampilan order tamu, migrasi aditif dan pengujian sandbox dengan provider tiruan. Tidak menambah penjualan POS; pencatatan penjualan dilakukan di Phase 5.1. Tidak membuka checkout publik atau mengubah domain produksi.
