## 1. Skema dan kalkulasi

- [ ] 1.1 Tambah tabel permintaan serta event refund dengan SQL aditif dan Prisma; uji migrasi dua kali pada PostgreSQL sementara tanpa mengubah data lama.
- [ ] 1.2 Buat kalkulator saldo refund total/per komponen yang mengunci refund berpotensi diproses; uji batas, dua persetujuan serentak dan snapshot voucher.

## 2. Permintaan dan keputusan staf

- [ ] 2.1 Buat API Admin/Owner untuk mencatat permintaan, dan API khusus Owner untuk menyetujui/menolak dengan versi dan audit; uji izin, idempotensi, konflik dan privasi.
- [ ] 2.2 Buat tampilan staf untuk daftar, rincian, keputusan, serta peninjauan order terkirim; uji browser desktop dan ponsel.

## 3. Refund provider dan rekonsiliasi

- [ ] 3.1 Tambah adapter refund Midtrans dengan key persisten dan gate default mati; uji metode didukung/tidak, timeout, respons rusak dan duplikasi.
- [ ] 3.2 Hubungkan aksi Owner ke instruksi refund sekali saja; uji dua klik bersamaan, jaringan ambigu dan larangan otomatis pada order terkirim.
- [ ] 3.3 Rekonsiliasi GET Status dan webhook refund memeriksa key, nominal, merchant, environment serta konfirmasi bank; uji pending, confirmed, mismatch dan event ganda.

## 4. Order, tamu dan rilis terbatas

- [ ] 4.1 Tahan pemenuhan saat refund terbuka, sediakan penutupan order melalui keputusan Owner dan ringkasan terbatas untuk tamu; uji izin, pengiriman, refund parsial dan histori.
- [ ] 4.2 Jalankan regresi PostgreSQL, browser, TypeScript, lint terarah, build dan OpenSpec; catat keterbatasan metode serta provider nyata.
- [ ] 4.3 Cadangkan target, rehearsal dan migrasi bila aman, sinkronkan spec, arsipkan, push cabang dan periksa Preview; pastikan checkout, pembayaran serta refund publik tetap bergate mati.
