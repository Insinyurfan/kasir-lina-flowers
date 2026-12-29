## 1. Skema dan privasi

- [x] 1.1 Tambahkan outbox SQL aditif dan Prisma, uji migrasi dua kali pada PostgreSQL sementara serta keutuhan data lama.
- [x] 1.2 Buat enkripsi/dekripsi pesan, validasi konfigurasi, template aman dan pembersihan ciphertext; uji token tidak bocor di URL/log/respons staf.

## 2. Peristiwa bisnis

- [x] 2.1 Antrekan email order awal dan rotasi akses secara atomik; uji deduplikasi checkout dan pembatalan email token lama.
- [x] 2.2 Antrekan email tagihan, pelunasan, kedaluwarsa, refund terkonfirmasi serta resi dari transaksi relevan; uji webhook ganda dan kegagalan email tidak mengulang bisnis.

## 3. Pengiriman dan pemulihan

- [x] 3.1 Buat adapter HTTP provider dengan kunci idempoten, timeout dan klasifikasi hasil; uji respons sukses, gagal definitif, ambigu dan payload berubah.
- [x] 3.2 Implementasikan klaim outbox atomik, retry terbatas dalam jendela aman dan status tinjauan; uji dua pekerja, crash/lease kedaluwarsa dan batas 24 jam.
- [x] 3.3 Tambahkan pemicu setelah respons, endpoint jadwal aman, daftar dan aksi Owner/Admin; uji izin, gangguan worker dan browser desktop/ponsel.

## 4. Rilis terbatas

- [x] 4.1 Jalankan uji PostgreSQL, browser, TypeScript, lint, build dan OpenSpec; dokumentasikan provider nyata yang belum dapat diuji.
- [x] 4.2 Cadangkan target, rehearsal dan migrasi bila aman, sinkronkan spec, arsipkan dan push cabang; periksa Preview dengan gate email/checkout/pembayaran/refund tetap mati.
