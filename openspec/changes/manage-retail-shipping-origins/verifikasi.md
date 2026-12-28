# Verifikasi asal pengiriman retail

## Hasil

- `node scripts/uji-asal-pengiriman-input.mjs`: lulus untuk input wajib, batas panjang, telepon/kode pos, pasangan dan rentang koordinat, versi serta kolom asing.
- `node scripts/uji-akses.cjs`: lulus untuk 97 operasi API dan 296 penolakan akses tanpa peran yang sesuai.
- `node scripts/uji-integrasi-akses.cjs`: lulus pada PostgreSQL lokal sekali pakai; 650 pemeriksaan status dan 95 operasi berhasil. Mencakup Owner-only GET/POST/PATCH, perubahan default, konflik versi, permintaan bersaing, ringkasan audit tanpa alamat/telepon, dan regresi histori/katalog.
- `node scripts/uji-form-asal-pengiriman.cjs`: lulus untuk SSR/form dengan React mock, keadaan kosong/galat, POST/GET dan navigasi Owner. Ini bukan pengujian browser nyata.
- `node scripts/uji-migrasi-asal-dari-backup.cjs <cadangan>`: lulus pada pemulihan **skema public** dari cadangan Supabase ke PostgreSQL 18 lokal. SQL diterapkan dua kali; tabel asal kosong, indeks default tunggal ada, dan jumlah `Product`/`Transaction`/`TransactionItem`/`User` tetap `78/269/1125/4`. Skema Supabase selain `public` tidak termasuk uji pemulihan ini.
- ESLint terarah, `npx tsc --noEmit --incremental false`, `npm run build`, dan `npx openspec validate manage-retail-shipping-origins --strict`: lulus. Build masih mengeluarkan peringatan jejak NFT Prisma yang sudah ada.

## Database aktif dan batas

Pemeriksaan baca-saja menunjukkan tabel `RetailShippingOrigin` **belum ada** pada Supabase yang dipakai `.env`. Sebelum mutasi dibuat cadangan custom-format baru, 2.125.825 byte, dengan 731 baris daftar pemulihan; SHA-256 `0a6cda689f498d3cae6a24a01402cef8dd05115f2acd31a1209626e42ce0060c`. Berkas tersimpan di direktori sementara komputer ini dan tidak masuk Git. Hitungan dasar data aktif sama dengan hasil pemulihan di atas. SQL baru **belum diterapkan** pada Supabase aktif; persetujuan migrasi Phase 0.3–1.3 terdahulu tidak mencakup tabel ini.

Halaman Owner akan memerlukan tabel tersebut sebelum diuji pada Preview. Belum ada lokasi asal yang diisi, kredensial provider, tarif, order pickup, atau checkout. Koordinat asal saja belum cukup untuk kurir instan; tujuan, cakupan dan paket terukur juga diperlukan. Katalog publik dan POS tidak mengakses tabel baru ini.
