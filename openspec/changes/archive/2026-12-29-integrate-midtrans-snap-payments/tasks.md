## 1. Kontrak dan skema

- [x] 1.1 Tambah skema percobaan, event dan anomali pembayaran serta migrasi aditif; uji Prisma dan SQL dua kali pada PostgreSQL sementara.
- [x] 1.2 Buat adapter Snap sandbox dan parser status/notifikasi yang membatasi URL, waktu, nominal serta respons; uji fixture sukses, pending, gagal, 404 dan respons rusak.

## 2. Pembayaran tamu

- [x] 2.1 Buat API mulai/lanjut bayar untuk tamu yang dibuktikan, gate default mati, referensi persisten dan retry jaringan aman; uji dua permintaan serentak serta kredensial hilang.
- [x] 2.2 Tambah tautan bayar dan keadaan verifikasi pada detail tamu, tanpa mempercayai redirect browser; uji browser desktop dan ponsel.

## 3. Status dan rekonsiliasi

- [x] 3.1 Buat webhook verifikasi tanda tangan dan GET Status, validasi merchant/IDR/nominal, transisi idempoten order serta voucher; uji event ganda, terlambat dan nominal salah.
- [x] 3.2 Sediakan rekonsiliasi staf untuk percobaan tidak pasti, kegagalan definitif, reversal dan dana terlambat pada percobaan tertutup; uji izin, konflik serta privasi.

## 4. Verifikasi dan rilis terbatas

- [x] 4.1 Jalankan regresi PostgreSQL, browser, TypeScript, lint terarah, build dan OpenSpec; catat keterbatasan sandbox/provider.
- [x] 4.2 Cadangkan target, rehearsal, migrasi bila aman, sinkronkan spec, arsipkan, push cabang dan periksa Preview; gate publik tetap mati.
