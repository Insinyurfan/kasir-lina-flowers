# Verifikasi Phase 4.2 refund retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- Prisma validate, TypeScript, lint terarah, Next build, dan `openspec validate --strict` lulus.
- Unit kalkulasi saldo, adapter refund, dan pembacaan GET Status lulus.
- Integrasi PostgreSQL sementara lulus: 834 pemeriksaan status dan 121 operasi, termasuk dua persetujuan dan dua instruksi serentak, webhook berulang, refund parsial/penuh, mismatch, penguncian resi, keputusan Owner, status tamu, order terkirim, histori, dan pemisahan POS. Rehearsal skema refund dijalankan dua kali.
- Browser lokal Chrome lulus pada desktop 1440 px dan ponsel 390 px; halaman refund Owner, katalog, pembayaran, pesanan, voucher dan regresi antarmuka lain diperiksa. Tidak ada uji provider Midtrans nyata.
- Sebelum migrasi target, `pg_dump` baru tersimpan di `C:\Users\USER\AppData\Local\Temp\lina-refund-before-live-xurwpM\before-0f022495-a17d-422b-aa41-2624edeffbfe.dump`; SHA-256 `0a8735a45e1aa4fb1dc3dc39331fb56cc2de4735b0a1bfbef1e8e9533584e6ec`. Salinan dipulihkan dan migrasi SQL aditif dijalankan dua kali. Pada target, dua tabel refund kosong; order online dan percobaan pembayaran tetap 0; Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- `RETAIL_CHECKOUT_ENABLED`, `RETAIL_PAYMENTS_ENABLED`, dan `RETAIL_REFUNDS_ENABLED` tidak diaktifkan. Refund nyata memerlukan kunci Midtrans, uji metode pada akun toko, harga/ukuran produk, asal, packing, dan tarif kirim resmi. Metode yang tidak didukung Midtrans tetap `MANUAL_REVIEW`, tanpa klaim dana selesai. Respons provider diterima tidak sama dengan konfirmasi bank.
- Perubahan aplikasi hanya untuk cabang dan Preview; domain produksi tidak dirilis oleh pekerjaan ini.
- Preview commit `5dd4640` pada `https://linaflowers-pwg0k7io3-insinyurfan-s-projects.vercel.app` berstatus Ready. `/toko` dan `/refund-retail` 200; API refund tanpa sesi 401. Status checkout `enabled:false`, POST pembayaran menolak karena belum dibuka, dan variabel sakelar refund tidak disetel di Preview. Alias domain produksi tidak dipakai untuk deploy ini.
