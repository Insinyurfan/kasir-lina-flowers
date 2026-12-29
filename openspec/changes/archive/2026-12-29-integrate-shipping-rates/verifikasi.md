# Verifikasi Phase 3.1 — tarif pengiriman retail

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

## Hasil

- `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit --incremental false`, `npm run build`, dan ESLint terarah pada berkas yang diubah: lulus.
- Uji aturan kemasan, tarif multi paket, form tujuan, serta tarif satu paket yang sudah ada: lulus. Provider pada uji menggunakan respons tiruan.
- `node scripts/uji-integrasi-akses.cjs`: lulus, 676 pemeriksaan status dan 99 operasi berhasil pada PostgreSQL sementara. Pengujian mencakup izin Owner, validasi, versi aturan, harga server, kuota tarif, privasi respons, POS, katalog manual, dan histori.
- `node scripts/uji-integrasi-akses.cjs --browser`: lulus dengan Chrome lokal; form Owner, etalase dan keranjang pada lebar 1440 dan 390 piksel, keadaan kosong/gagal, serta regresi katalog manual dan sesi pengguna diperiksa.
- `npx openspec validate integrate-shipping-rates --strict`: lulus.
- Cadangan database aktif dibuat ulang dalam format PostgreSQL custom dan dipulihkan pada cluster sementara. SQL migrasi dijalankan dua kali di salinan itu; kedua tabel baru kosong dan jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Migrasi aditif lalu diterapkan pada Supabase target `.env.local` setelah pemeriksaan host, skema, cadangan, dan jumlah baris. Kedua tabel baru tetap kosong dan jumlah tabel lama tidak berubah. Cadangan lokal: `C:\Users\USER\AppData\Local\Temp\lina-packing-before-live-hGdYTW\before-2747b1df-1570-4e5d-aa58-0795eb864d8f.dump`; SHA-256 `c18903c7c48cf6d000654dd8784021e52b837cdf07f2aa7d4eaffdd0bb458f64`.

## Batas

Belum ada produk retail diterbitkan, asal default, hasil ukur kemasan, ataupun kunci API tarif pada database/lingkungan aktif. Tarif nyata SiCepat, Grab, dan Gojek belum diuji. Penawaran pada keranjang bersifat sementara dan belum membuat order atau menerima pembayaran. Rilis domain produksi belum dilakukan.

`git diff --check` melaporkan spasi akhir pada `lib/generated/prisma/index.d.ts` yang ditulis generator Prisma; berkas sumber yang diubah tidak menunjukkan masalah tersebut.
