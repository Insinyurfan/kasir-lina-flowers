# Verifikasi Apply: galeri, checkout, dan area staf

## Baseline sebelum perubahan (30 Desember 2026)

Pemeriksaan ini hanya memakai pembacaan database, API publik, status Git, dan daftar **nama** variabel Production Vercel. Tidak ada kredensial atau data pribadi yang dicetak.

| Metrik | Baseline |
| --- | ---: |
| Product total | 80 (termasuk 2 contoh `[UJI]`) |
| Produk aktif POS yang terlihat menurut filter galeri | 61 |
| Produk pada API galeri publik | 61 |
| Produk retail aktif / API publik retail | 2 / 2, seluruhnya contoh `[UJI]` |
| Produk galeri bervarian / jumlah pilihan varian | 12 / 45 |
| Produk galeri tanpa foto | 0 |
| Produk galeri tanpa berat per pcs | 61 |
| Produk galeri dengan satuan harga gross | 61 |
| Induk dengan harga dasar Rp0 namun semua varian berharga positif | 4 (ID 44, 90, 100, 102) |
| Kategori katalog / harga retail aktif | 1 kategori contoh / 3 harga contoh |
| OrderRequest | 1 berstatus `Diterima` |
| Transaction / Payment / OnlineOrder | 270 / 282 / 0 |
| Status checkout publik | `enabled=false` |

ID 61 produk galeri menurut pembacaan target: `95,29,17,8,24,25,30,7,6,4,23,5,18,28,98,102,91,15,34,21,9,19,16,14,96,44,57,53,22,86,76,46,89,54,20,27,58,31,59,42,45,92,103,43,52,26,37,100,73,62,61,80,60,70,104,64,77,90,94,97,93`. Bandingkan sebagai himpunan saat cutover; urutan API dapat berubah.

Variabel Production yang diperlukan untuk tarif, Midtrans, dan email retail belum terlihat pada daftar nama variabel Vercel. `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, serta variabel Supabase/R2 ada; nilainya tidak diperiksa atau dicatat. Baseline kode: `main` pada `97403f7`, dengan change ini dikerjakan di cabang `codex/unify-storefront-checkout-and-staff-workspaces`.

## Migrasi dan rehearsal lokal

- Cadangan target sebelum Apply: `D:\kasir-lina-flowers-backups\unify-storefront-before-apply-20261230-193046.dump` (format custom, 2.232.720 byte, 929 entri archive; daftar `pg_restore` terbaca).
- PostgreSQL 18 lokal terisolasi pada `127.0.0.1:55432`, salinan tabel aplikasi di database `lina_public_rehearsal`. Restore seluruh skema Supabase tidak cocok dengan server PostgreSQL biasa karena ekstensi `supabase_vault` tidak tersedia; restore `public` berhasil dan mencakup semua tabel aplikasi yang diuji.
- `prisma/scripts/unify-storefront-checkout.sql` berhasil dijalankan dua kali. Prisma `validate` dan `generate` lulus. Pembacaan 1 OrderRequest lama dan 282 Payment lama lulus; tidak ada OnlineOrder lama pada baseline untuk diuji.
- Rollback **hanya pada salinan lokal** menghapus tabel/kolom baru, lalu migrasi dapat diterapkan kembali. Hitungan sebelum migrasi, sesudah dua kali migrasi, dan sesudah rollback tetap Product 80, OrderRequest 1, Transaction 270, Payment 282, OnlineOrder 0. Pada target, rollback aplikasi tidak perlu menghapus skema aditif atau histori.

## Harga awal dan inisialisasi pada salinan

- `node --test scripts/retail-gallery-pricing.test.cjs`: 4/4 lulus, termasuk gross 144, pembulatan, varian absolut dengan induk Rp0, batas nilai dan konversi berulang.
- `scripts/retail-gallery-seed.cjs` pratinjau: 61 kandidat, 61 memiliki harga awal positif, 0 pengecualian. Laporan terperinci tersimpan di `D:\kasir-lina-flowers-backups\pg-rehearsal-20261230\retail-preview.json` untuk tinjauan sebelum target nyata.
- Apply **hanya pada salinan lokal**: 61 produk dan 45 varian diterbitkan, 61 audit inisialisasi, `ProductPrice` naik dari 3 ke 105 (102 harga baru); 0 produk arsip diterbitkan dan 0 slug ganda. Rerun melaporkan 61 sudah diinisialisasi dan jumlah baris tetap.
- Hash harga POS seluruh 80 produk sama sebelum/sesudah: `29ba320d4a2e67e2bf84569009ff7ffc`. Hash `total_harga` seluruh 270 nota juga sama: `4094da9d769ff81054cb1c21515b1bf7`. Database target belum diinisialisasi.
- Setelah harga retail produk ID 95 dinaikkan **pada salinan lokal saja** dari Rp3.750 ke Rp3.751 dan seed dijalankan ulang, nilai retail tetap hasil koreksi; hash harga POS dan nota di atas masih identik. Pratinjau Owner di `/toko/dashboard` menampilkan harga awal, harga retail kini, status dan pengecualian tanpa membuka harga POS melalui endpoint publik.
- API katalog pada salinan setelah seed mengembalikan 61 produk nyata dan 94 pilihan berharga positif, meski 61 deskripsi serta ukuran per pcs belum ada. Dua contoh `[UJI]` masih terpisah sampai cleanup target. Rencana checkout tanpa profil paket tetap `NOT_READY`.

## Area staf dan keranjang

- Pada server Next lokal `:3001` yang tersambung **hanya** ke salinan PostgreSQL, `scripts/check-staff-routes-copy.cjs` lulus untuk anonim, Owner, Admin, Tamu dan bookmark `/dashboard`. Redirect server saat streaming Next dapat mengembalikan HTTP 200 berisi sinyal `NEXT_REDIRECT`; pengujian juga memastikan isi pratinjau Owner tidak bocor kepada anonim/Tamu/Admin.
- Login baru serta sesi yang tersimpan diarahkan ke `/pilih-area` (Tamu tetap ke `/produk`). Dashboard Kasir baru memakai komponen dashboard lama pada `/kasir/dashboard`; alias lama masih tersedia. Pemeriksaan operasi nota dan histori secara penuh masih masuk tugas regresi.
- Formulir alamat/ongkir dilepas dari `/toko/keranjang`; subtotal tetap dihitung dari katalog terbaru. `node scripts/uji-keranjang-retail.mjs` lulus. Biaya pengiriman, diskon dan kemasan belum dikalkulasi di keranjang.

## Profil paket

- `node scripts/uji-profil-paket-retail.mjs`: profil kosong/tidak aktif ditolak; 5 pcs dengan kapasitas 3 dialokasikan ke 2 paket, masing-masing memakai berat total kemasan, versi tercatat; batas paket, prioritas varian, dan pengecualian tulip lulus.
- `node scripts/uji-profil-paket-api-copy.cjs`: GET/POST/PATCH hanya Owner, input tidak sah dan versi usang ditolak, profil aktif kedua untuk cakupan sama ditolak oleh indeks, dua event audit tersimpan. Profil uji di salinan dinonaktifkan setelah tes.
- `scripts/check-retail-gallery-copy.cjs` menguji pilihan nyata tanpa ukuran per pcs: tanpa profil `NOT_READY`, dengan profil uji Owner pada salinan rencana paket `READY` dan berat total 1.000 g. Profil uji kemudian dinonaktifkan; tidak ada ukuran/berat yang diisi pada Product target.

## Regresi kode dan browser

- `npm run build` dan `npx tsc --noEmit` lulus. ESLint terarah pada seluruh file aplikasi/skrip yang diubah atau ditambah (kecuali Prisma hasil generate) lulus. `openspec validate unify-storefront-checkout-and-staff-workspaces --strict` lulus. `git diff --check` hanya melaporkan spasi akhir pada berkas tipe Prisma hasil generate; tidak ada kesalahan pada kode aplikasi.
- `node scripts/uji-integrasi-akses.cjs --browser` lulus pada PostgreSQL sementara: 896 pemeriksaan status, 135 operasi, nota dan histori POS, harga/katalog/foto retail Owner, peran, produksi, ongkir, voucher, Midtrans simulasi, email outbox, refund, laporan, galeri → detail → keranjang → checkout → pelacakan pada lebar 1440 dan 390 piksel. Penyimpanan foto melalui UI Marketplace dipastikan tidak mengubah harga POS. Setelah pemeriksaan cutover API ditambahkan, `node scripts/uji-integrasi-akses.cjs` lulus dengan 900 pemeriksaan; permintaan manual baru ditolak 410 ketika cutover aktif, sementara verifikasi order lama tetap dapat dipanggil.
- `node scripts/capture-retail-review.cjs http://localhost:3001 D:\kasir-lina-flowers-backups\pg-rehearsal-20261230\screenshots` menyimpan 12 tangkapan layar desktop/ponsel untuk galeri, etalase, detail, keranjang, checkout, dan `/lacak`. Keranjang dan checkout ditunggu sampai form siap. Pengujian tambahan pada skrip ini memeriksa tautan galeri ID 104 varian 935 ke slug dan pilihan retail yang tepat, serta pergantian logo/nama toko setelah respons pengaturan berubah.
- Keterbatasan visual lokal: host foto lama `pub-33bec4176b1b4bd1a21fbcb2c6d6cf44.r2.dev` tidak terjangkau dari lingkungan uji (HEAD timeout; optimizer Next mengembalikan 504), sehingga foto pada **galeri lama dan retail** kosong pada screenshot lokal. URL foto pada API katalog tetap menunjuk ke objek R2 yang sama. Pemeriksaan foto pada jaringan Production perlu dilakukan setelah rilis; perubahan kode tidak mengganti host atau aset foto.

## Target dan gate transaksi

- Sesaat sebelum migrasi target, hitungan ulang tetap Product 80, OrderRequest 1, Transaction 270, Payment 282, OnlineOrder 0. Cadangan custom PostgreSQL di atas terbaca (`pg_restore --list`: 944 baris). Pratinjau target 61 siap, 0 pengecualian, dan data harga/slug sumber identik dengan pratinjau salinan lokal.
- Skema `prisma/scripts/unify-storefront-checkout.sql` diterapkan pada database target melalui koneksi langsung Supabase dengan `ON_ERROR_STOP=1`; setelahnya hitungan lima tabel tetap sama. Kebijakan tambahan ongkir dibuat dengan 100% tetapi **belum aktif** dan profil paket masih 0.
- Saat pemeriksaan, daftar nama variabel Production belum memuat `BITESHIP_API_KEY`, `MIDTRANS_*`, `RESEND_API_KEY`, `RETAIL_EMAIL_*`, atau flag checkout/cutover. Gate transaksi dan perpindahan CTA publik harus tetap mati. Owner perlu meninjau harga per pcs, mengukur serta menyetujui profil paket termasuk pengecualian tulip, menetapkan asal, mengaktifkan kebijakan ongkir, serta mengatur penyedia tarif, Midtrans dan email. Pilot sandbox harus mencakup tarif reguler/instan, webhook ganda, gagal/lanjut bayar, email bukti, refund dan resi manual sebelum transaksi nyata dibuka.

## Rilis Production dan inisialisasi (30 Desember 2026)

- Deployment Vercel `dpl_7dPndnyGwkTbAnVoqXBfeReDQ9i1` berstatus `READY` dan dialiaskan ke `https://linaflowers.my.id`. Sebelum seed, `/`, `/toko`, `/lacak`, `/kasir/dashboard`, `/pos` dan API status mengembalikan HTTP 200. Status API `{enabled:false,publicCutover:false}`. Galeri publik berisi 61 produk tanpa harga; katalog retail saat itu hanya dua `[UJI]`.
- Inisialisasi target `node scripts/retail-gallery-seed.cjs --apply --target-reviewed` berhasil. Hasil: 61 produk nyata dan 45 varian terbit; 61 audit seed; 102 aturan harga retail pcs. Harga sumber gross/varian dan harga retail yang tersimpan sama dengan seluruh 61 pratinjau. Rerun mode pratinjau melaporkan `alreadySeeded:61`, 0 pengecualian.
- `node scripts/retail-review-products.cjs --remove` dijalankan setelah skrip memastikan kedua `[UJI]` tidak memiliki rujukan transaksi, permintaan, order retail, cart staf, atau aturan kemasan. Pemeriksaan ulang menghasilkan 0 `[UJI]`; API retail Production berisi tepat 61 produk nyata dan 94 pilihan. Galeri `/api/produk?public=1` tetap 61 produk dan tidak mengirim harga.
- Setelah pembersihan, Product 78 (80 dikurangi 2 contoh), OrderRequest 1, Transaction 270, Payment 282, OnlineOrder 0. Permintaan manual lama masih terbaca. Status checkout dan cutover tetap `false`. Optimizer foto Production untuk contoh produk ID 103 mengembalikan 200; timeout foto pada jaringan lokal tidak terjadi pada deployment Vercel.

## Prasyarat Owner untuk membuka transaksi

**Pembaruan keputusan cutover:** gerbang `RETAIL_PUBLIC_CUTOVER_ENABLED` pada change `refine-lina-navigation-and-close-manual-orders` kini menutup pembuatan manual baru sendiri, tanpa menunggu `RETAIL_CHECKOUT_ENABLED` atau provider. Langkah lama di bawah yang menyarankan mengaktifkan ketiganya bersamaan hanya mencatat keputusan historis dan tidak boleh dipakai untuk membuka kembali manual.

1. Tinjau dan koreksi semua harga retail per pcs di `/toko/dashboard/produk`. Harga awal berasal dari harga gross ÷ 144 dan bukan keputusan harga jual resmi.
2. Isi asal pengiriman nyata di Marketplace. Ukur profil paket standar dengan berat termasuk kemasan, panjang × lebar × tinggi luar, kapasitas pcs, dan cakupan. Buat pengecualian untuk produk yang tidak cocok, termasuk tulip. Aktifkan kebijakan biaya packing dan tambahan ongkir 100% setelah disetujui Owner.
3. Siapkan akun dan kredensial tarif `BITESHIP_API_KEY` yang mendukung layanan yang akan ditawarkan. Pastikan tarif reguler dan instan diuji pada alamat dan titik tujuan nyata; tidak ada tarif fallback bila penyedia gagal.
4. Siapkan Midtrans sandbox (`MIDTRANS_ENVIRONMENT`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_MERCHANT_ID`) dan webhook `/api/pembayaran-retail/webhook`. Siapkan pengiriman email (`RESEND_API_KEY`, `RETAIL_EMAIL_FROM`, `RETAIL_EMAIL_OUTBOX_KEY` acak 32 byte base64url, `RETAIL_PUBLIC_BASE_URL`, `RETAIL_EMAIL_ENABLED`) serta `CRON_SECRET` untuk outbox. Kredensial tidak dicatat dalam dokumen ini.
5. Lakukan pilot sandbox order lengkap: tarif reguler/instan, pembayaran gagal dan lanjut, webhook ganda, email bukti akses, refund, serta resi dan tautan kurir manual. Setelah hasil pilot dan harga/paket disetujui, aktifkan `RETAIL_PAYMENTS_ENABLED`, `RETAIL_CHECKOUT_ENABLED`, lalu `RETAIL_PUBLIC_CUTOVER_ENABLED` bersamaan dengan kesiapan pesanan publik. Saat ini ketiganya tidak disetel di Production, sehingga pengajuan manual baru tetap tersedia dan CTA galeri belum berpindah.
