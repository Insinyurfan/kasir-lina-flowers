# Verifikasi Phase 1.1

Pembanding pada 6d6e373. Panduan Next.js lokal Route Handlers serta Server and Client Components dibaca sebelum perubahan. Uji integrasi awal dengan klaster PostgreSQL sementara lulus, termasuk 232 pemeriksaan status sebelum rangkaian H1.

| Acuan | Pembaca dan penulis yang diperiksa | Hasil awal |
|---|---|---|
| MTO-01 | Produk, varian, katalog, pengaturan, cart SQL, store POS, request dan transaksi | Stok 0 menutup pilihan, 99999 dianggap tersedia, beranda membatasi 99, kasir mengurangi jumlah stok. |
| POS-04 | Store, cart dan POS | Dua kode pelanggan dan satuan dibedakan saat simpan dan muat ulang. |
| POS-08 | Transaksi, packing, laporan dan cetak | Alfa dan Beta tetap memiliki subtotal Rp8.000 dan Rp36.000 setelah master berubah. |

## Hasil Apply · 28 Desember 2026

Semua pengujian data menggunakan contoh sintetis dan PostgreSQL lokal sementara. Pengujian sengaja mengganti direktori dan port yang dilaporkan sebagai kontrol negatif. Keduanya ditolak sebelum penyiapan skema. Build menggunakan alamat basis data lokal terisolasi. Tidak ada migrasi atau aktivasi pada toko aktif.

| Pemeriksaan | Bukti setelah perubahan |
|---|---|
| Transisi skema | Pembaca lama tetap mendapatkan ID produk, jumlah dan subtotal yang sama. Skrip 0.3 dan 1.1 dijalankan dua kali per tahap. Daftar FK, stok per ID 0, 1 dan 99999, informasi toko dan baris lama dipertahankan. Produk lama mulai dalam mode LEGACY. |
| Hak pengelolaan | Owner membuat produk MTO tanpa isian stok. Admin dapat mengganti nama dan menambah varian yang mengikuti induk. Perubahan status tersisip ditolak utuh. Saat kembali ke LEGACY perlu konfirmasi stok. |
| Status dan waktu | Uji fungsi mencakup 4 status induk × 5 opsi turunan termasuk pewarisan. Tersembunyi dan arsip memblokir pesanan. Merah tertutup, hijau tersembunyi dan biru aktif. Produk dengan seluruh variasi tersembunyi hilang dari katalog publik dan Tamu. Rentang 2–4, 3–5 dan 5–7 diuji beserta penghapusan nilai khusus, pre-order dan pasangan tidak sah. Kombinasi 2–6 dan 4–5 menghasilkan 4–6 hari kalender. |
| MTO-01 dan POS-04 | Uji katalog ponsel dan API cart staf mempertahankan 1, 12, 13, 24, 25, 99, 100 dan 7200 setelah muat ulang. Baris A dan B serta satuan berbeda tetap terpisah. Harga dasar khusus tetap tersimpan. Cart Tamu hanya untuk pertanyaan. Kuantitas tidak sah, gabungan melebihi Int, subtotal dan total berlebih ditolak. Batas 50 kombinasi berbeda diuji dengan 50 berhasil dan 51 ditolak. |
| Penjualan | POS campuran dengan 7200 pcs, satu produk lama dan satu varian menghasilkan Rp28.813.000. Stok produk lama berubah dari 100 ke 99 dan stok MTO tetap 0. Tanpa penyesuaian stok, status dan estimasi tetap diperiksa. Penerimaan setelah revisi menyimpan pre-order 4–7 hari. Packing dan pengiriman berhasil tanpa penugasan atau upah. |
| Konflik dan histori | Dua koneksi menunggu kunci untuk masing-masing urutan perubahan produk vs penjualan, rentang toko vs penjualan dan varian vs penerimaan. Penulis global sekarang mengunci baris toko langsung. Perubahan lebih dulu menghasilkan 409 pada pilihan lama. Bila transaksi menang lebih dulu, estimasi yang tersimpan bertahan. Request lama yang berpindah mode perlu ditinjau dan masih dapat ditolak. Uji kegagalan H1 memeriksa rollback detail, stok dan pembayaran. Konflik MTO memeriksa jumlah transaksi, rincian, pembayaran, notifikasi dan log. |
| POS-08 dan POS-10 | Pemeriksaan histori, koreksi, pembayaran, packing, arsip, laporan dan cetak ulang lulus. Browser memeriksa struk, label dan surat jalan. |
| Pemulihan | Setelah pg_dump di T0, produk contoh ditutup tanpa mengubah mode atau stok dan satu penjualan baru dibuat. Salinan terisolasi hasil pg_restore cocok dengan T0 untuk produk, variasi, rincian permintaan, keranjang, penjualan, pembayaran, penugasan, FK, indeks dan laporan. Penghapusan produk bersejarah tetap ditolak. Selisih setelah T0 teridentifikasi tepat satu transaksi. |

## Pemeriksaan yang dapat diulang

- `node scripts/uji-akses.cjs` lulus untuk 84 operasi, 248 penolakan, 13 cabang tambahan, pemeriksaan service worker, sesi dan unggahan simulasi.
- `node --experimental-strip-types scripts/uji-perhitungan.mts` lulus 21/21. Node melaporkan peringatan tipe modul.
- `node scripts/uji-integrasi-akses.cjs --browser` dijalankan setelah build, dengan PostgreSQL 18 serta Playwright Core dan Chromium lokal. Termasuk 232 pemeriksaan status, 82 operasi berhasil pada rangkaian akses, [uji histori](../../../../scripts/uji-histori.cjs) dan [uji MTO](../../../../scripts/uji-mto.cjs).
- Chromium 390 × 844 menguji pencarian, modal jumlah, pemulihan dan persetujuan perubahan ke 5–8 hari. Pada 1440 × 900 diuji tambah ulang dan muat ulang POS, pembuatan oleh Owner, pembatasan Admin, pergantian akun, kegagalan API dan simulasi WhatsApp. Kamera pemindai dan printer fisik belum diuji. Service worker diblokir di browser uji. Pesan dan cetakan tidak dikirim.
- Skema Prisma valid, Prisma Client dibuat ulang dan pemeriksaan TypeScript tanpa emisi lulus. ESLint pada sumber yang diubah dibandingkan dengan 6d6e373. Dua peringatan penggunaan img sudah ada di daftar request dan modal nota manual. Tidak ada kesalahan baru. `npm run build` selesai 33/33 dengan peringatan Node dan Turbopack. Pemeriksaan diff dan validasi ketat OpenSpec untuk perubahan ini dan kedua spesifikasi utama lulus.

## Batas rilis dan pemulihan

1. Sebelum penerapan, verifikasi target dan cadangan sesuai [prosedur pemulihan](../../../../docs/baseline/verifikasi-dan-pemulihan.md). Pastikan [skema histori](../../../../prisma/scripts/histori-penjualan.sql) sudah berlaku sebelum [skema MTO](../../../../prisma/scripts/mto.sql).
2. Pisahkan persetujuan skema, rilis aplikasi dan aktivasi MTO. Periksa semua penulis termasuk klien dengan cache lama sebelum mengaktifkan satu produk uji. Periksa juga pemindai, cetak fisik dan sesi dengan cache toko.
3. Jika ditemukan masalah, hentikan aktivasi dan tutup pilihan terdampak. Pertahankan skema serta pembaca yang memahami MTO. Rekonsiliasi transaksi, stok, harga dan salinan estimasi sejak cadangan sebelum pemulihan. Jangan menganggap 99999 sebagai persediaan fisik.
