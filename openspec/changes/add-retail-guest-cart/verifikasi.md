# Verifikasi Phase 2.2 — Keranjang tamu retail

## Perilaku yang diperiksa

- `/toko` dan detail tetap memakai katalog retail publik. Detail pilihan yang tersedia menampilkan jumlah pcs dan **Tambah ke keranjang**. Tidak ada tombol **Beli Sekarang**, bayar, atau pembuatan pesanan pada fase ini.
- Keranjang memakai `lina_retail_cart_v1`, terpisah dari `lina_katalog_keranjang` di `/` dan `/api/cart` internal. Provider memulihkan isi setelah hidrasi, baru menulis setelah pemulihan, serta menyimak pembaruan `storage` dari tab lain. Penyimpanan yang diblokir tidak menggagalkan halaman; isi sesi tetap di memori.
- Harga, status, foto dan estimasi yang berlaku dibaca dari `GET /api/katalog-retail` tanpa cache bisnis. Snapshot browser hanya dipakai untuk penanda perubahan. Pilihan ditarik diberi label umum dan bisa dihapus; pilihan tidak tersedia tidak masuk subtotal. API gagal menampilkan aksi coba lagi tanpa harga tersimpan.
- Penggabungan pilihan sama, pemisahan varian, pembacaan ulang data tersimpan, jumlah pcs bulat positif, jumlah sah 7.200 pcs, penolakan subtotal melampaui batas, dan penghapusan baris terarah diperiksa pada uji model. Render terisolasi memeriksa keadaan kosong, rincian varian, harga baru, perubahan, varian ditarik, galat, dan tidak adanya harga lama pada tampilan.

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
|---|---|
| `node scripts/uji-keranjang-retail.mjs` | Lulus |
| `node scripts/uji-render-etalase.cjs` | Lulus, mencakup render keranjang |
| `node scripts/uji-akses.cjs` | Lulus: 94 operasi sesuai matriks, 284 penolakan akses tanpa bisnis, sesi dan unggahan simulasi |
| ESLint terarah untuk seluruh berkas Phase 2.2 | Lulus |
| `npx tsc --noEmit --incremental false` | Lulus sesudah build menyegarkan tipe rute Next |
| `npm run build` | Lulus; `/toko/keranjang` tercantum sebagai rute statis. Ada peringatan NFT pada jejak Prisma yang sudah ada. |
| `npx openspec validate add-retail-guest-cart --strict` | Lulus |
| HTTP lokal tanpa cookie | `/toko`, `/toko/keranjang`, `/`, dan `/api/katalog-retail` masing-masing 200; API berisi `[]` karena belum ada produk retail terbit. |

Tidak ada perubahan skema Prisma, migrasi, endpoint backend, maupun kunci keranjang manual dalam change ini.

## Preview online

Commit `dc66af6` didorong ke `codex/phase-0-3-histori` dan Vercel membuat Preview `READY` untuk SHA yang sama. Melalui `vercel curl` terautentikasi, `/toko` dan `/toko/keranjang` merespons 200, sementara `/api/katalog-retail` mengembalikan `[]`. Preview ini dilindungi Vercel Authentication; pemeriksaan HTTP tersebut tidak membuktikan interaksi di browser. Tautan cabang: `https://linaflowers-git-codex-phase-0-3-histori-insinyurfan-s-projects.vercel.app/toko/keranjang`.

## Batas verifikasi

Pemilik memilih melanjutkan tanpa pemeriksaan browser. Maka uji interaksi langsung tab, reload, pengendali jumlah, penyimpanan lokal, dan tampilan ponsel belum mempunyai bukti browser. Keranjang dengan produk nyata belum bisa diuji di Preview yang memakai katalog kosong; fixture sintetis hanya digunakan pada pengujian terisolasi, tidak diterbitkan ke data toko. Domain produksi masih memakai rilis lama sampai cabang ini dirilis secara terpisah.
