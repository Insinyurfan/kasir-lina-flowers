# Verifikasi asal pengiriman retail

## Hasil

- `node scripts/uji-asal-pengiriman-input.mjs`: lulus untuk input wajib, batas panjang, telepon/kode pos, pasangan dan rentang koordinat, versi serta kolom asing.
- `node scripts/uji-akses.cjs`: lulus untuk 97 operasi API dan 296 penolakan akses tanpa peran yang sesuai.
- `node scripts/uji-integrasi-akses.cjs`: lulus pada PostgreSQL lokal sekali pakai; 650 pemeriksaan status dan 95 operasi berhasil. Mencakup Owner-only GET/POST/PATCH, perubahan default, konflik versi, permintaan bersaing, ringkasan audit tanpa alamat/telepon, dan regresi histori/katalog.
- `node scripts/uji-form-asal-pengiriman.cjs`: lulus untuk SSR/form dengan React mock, keadaan kosong/galat, POST/GET dan navigasi Owner. Ini bukan pengujian browser nyata.
- `node scripts/uji-migrasi-asal-dari-backup.cjs <cadangan>`: lulus pada pemulihan **skema public** dari cadangan Supabase ke PostgreSQL 18 lokal. SQL diterapkan dua kali; tabel asal kosong, indeks default tunggal ada, dan jumlah `Product`/`Transaction`/`TransactionItem`/`User` tetap `78/269/1125/4`. Skema Supabase selain `public` tidak termasuk uji pemulihan ini.
- ESLint terarah, `npx tsc --noEmit --incremental false`, `npm run build`, dan `npx openspec validate manage-retail-shipping-origins --strict`: lulus. Build masih mengeluarkan peringatan jejak NFT Prisma yang sudah ada.

## Database aktif dan batas

Pemeriksaan baca-saja sebelum penerapan menunjukkan tabel `RetailShippingOrigin` belum ada pada Supabase yang dipakai `.env`. Cadangan awal custom-format, 2.125.825 byte, dengan 731 baris daftar pemulihan dan SHA-256 `0a6cda689f498d3cae6a24a01402cef8dd05115f2acd31a1209626e42ce0060c`, disimpan di direktori sementara komputer ini dan tidak masuk Git. Hitungan dasar data aktif sama dengan hasil pemulihan di atas. Persetujuan migrasi Phase 0.3–1.3 terdahulu tidak mencakup tabel ini; pemilik kemudian memberi izin “ok lanjut”.

Dengan izin pemilik “ok lanjut”, migrasi diterapkan pada Supabase aktif setelah cadangan **baru** dan rehearsal pada skema `public`. Cadangan baru tersimpan hanya di komputer ini pada `C:\Users\USER\AppData\Local\Temp\lina-origin-before-live-qEotMT\before-998538ae-c7b9-44af-90eb-80c03a28a1a3.dump` (SHA-256 `91187ea108b60656d7f44a5d72447864afc155aceb505b2732876126c4d0baf2`). Sebelum dan sesudah migrasi, jumlah `Product`/`Transaction`/`TransactionItem`/`User` tetap `78/269/1125/4`. Tabel baru kosong dan indeks default tunggal terpasang. Skrip pelaksanaan memakai guard host Supabase, pemeriksaan skema kosong, backup, rehearsal, dan pemeriksaan hitungan ulang sebelum SQL dieksekusi.

Belum ada lokasi asal yang diisi, kredensial provider, tarif, order pickup, atau checkout. Koordinat asal saja belum cukup untuk kurir instan; tujuan, cakupan dan paket terukur juga diperlukan. Katalog publik dan POS tidak mengakses tabel baru ini. Pada Preview cabang, `/asal-pengiriman-retail` merespons 200 dan API asal menolak anonim dengan 401; interaksi login Owner belum diuji di browser.

## Pemilih pin setelah migrasi

Form Owner sekarang dapat membuka peta OpenFreeMap/MapLibre saat diminta, memilih atau menyeret pin, dan memakai lokasi perangkat dengan izin browser. Input koordinat manual tetap ada; peta tidak mengisi alamat maupun kode pos secara otomatis. `node scripts/uji-form-asal-pengiriman.cjs` memeriksa SSR, tombol peta, perubahan koordinat berpasangan dan simpan formulir; ESLint, TypeScript, build Next.js serta OpenSpec strict lulus. Interaksi peta nyata pada browser/ponsel belum diuji. OpenFreeMap adalah layanan tile publik tanpa SLA; saat layanan gagal, Owner tetap dapat mengetik koordinat.
