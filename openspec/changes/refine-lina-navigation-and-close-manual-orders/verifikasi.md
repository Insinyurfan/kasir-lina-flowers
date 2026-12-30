## Panduan Next.js dan keputusan implementasi

- Dibaca dari versi terpasang: `node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md`, `15-route-handlers.md`, dan `03-api-reference/04-functions/redirect.md`.
- Layout bersarang membungkus seluruh anak rute dan mempertahankan state selama navigasi; header Marketplace ditempatkan pada layout dashboard.
- Route Handler memakai `Request`/`Response` dan `GET` tidak di-cache secara default; status checkout tetap mengirim `Cache-Control: no-store`.
- `redirect()` dipakai pada halaman server untuk bookmark lama, di luar `try/catch` karena ia melempar sinyal navigasi.

## Pemeriksaan lokal

- `npx tsc --noEmit`: lulus. `npm run build`: lulus pada Next.js 16.2.4. Build menampilkan peringatan tracing Turbopack pada `next.config.ts`/Prisma yang sudah di luar berkas perubahan ini.
- ESLint terarah pada rute, komponen, helper, dan skrip yang diubah: 0 error; 5 peringatan `<img>` lama di `app/layout.tsx`. `git diff --check`: lulus.
- `node scripts/uji-integrasi-akses.cjs`: lulus dengan PostgreSQL sementara, 902 pemeriksaan status dan 135 operasi berhasil. Uji cutover menegaskan `publicCutover=true` dan `enabled=false` tanpa provider, POST create `410`, serta jumlah order/notifikasi tetap.
- `PLAYWRIGHT_CHANNEL=chrome node scripts/uji-integrasi-akses.cjs --browser`: lulus pada Chrome lokal. Mencakup galeri anonim dan `/pesan` ke `/toko`, fallback saat status/katalog gagal, Admin tidak melihat laporan, guard Owner, POS/nota, laporan filter/CSV, etalase/detail/keranjang desktop 1440 px dan ponsel 390 px, serta pelacakan manual lama. Chromium bawaan Playwright tidak tersedia, sehingga Chrome terpasang dipakai.
- `openspec validate refine-lina-navigation-and-close-manual-orders --strict`: lulus. Pengujian lokal memakai database sementara dan fixture provider; belum membuktikan konfigurasi Production atau transaksi pembayaran nyata.

## Sinkronisasi spesifikasi

- Delta change aktif `unify-storefront-checkout-and-staff-workspaces` diperbarui agar penutupan manual tidak lagi menunggu checkout. Desain dan catatan verifikasi change itu diberi penanda bahwa urutan cutover lama telah diganti.
- Seluruh 14 delta change lama disinkronkan lebih dulu ke spesifikasi utama, lalu 3 delta change ini. Persyaratan baru `staff-workspaces` dibuat sebagai spesifikasi utama; persyaratan lama lain tetap dipertahankan.
- `openspec validate --specs`: 28 spesifikasi lulus, 0 gagal. Kedua change aktif lulus `validate --strict`. `retail-storefront/spec.md` utama kini mewajibkan penutupan manual terpisah dari kesiapan checkout, dan tidak lagi menawarkan jalur manual baru.

## Rilis Production 31 Desember 2026

- Vercel Production `RETAIL_PUBLIC_CUTOVER_ENABLED=true`; `RETAIL_CHECKOUT_ENABLED` tetap tidak disetel sehingga checkout mati. Deploy terakhir `dpl_98TvijfRVypi5af9qHPY79J22vqq` berstatus Ready dan teralias ke `https://linaflowers.my.id`.
- Di domain Production, `/api/checkout-retail/status` mengembalikan `enabled=false` dan `publicCutover=true`. POST `create` ke `/api/request-pesanan` mengembalikan `410` sebelum tulis data. `verify` atas satu permintaan manual lama yang sudah ada mengembalikan `200` tanpa mengubah data.
- Pemeriksaan browser anonim di Chrome pada lebar 1440 px dan 390 px lulus untuk galeri dan CTA ke `/toko`, pengalihan `/pesan`, etalase/detail, keranjang dan checkout saat nonaktif, serta pengarah login untuk Kasir dan Laporan Kanal. `/api/laporan-kanal` anonim mengembalikan `401`.
- Pengujian Kasir dan Laporan Kanal dengan sesi Owner di Production menunggu hasil uji mandiri Owner. Pengujian peran dan filter/CSV sudah lulus di lingkungan lokal, tetapi belum dicatat sebagai verifikasi Production. Karena itu tugas 4.2 masih terbuka.
