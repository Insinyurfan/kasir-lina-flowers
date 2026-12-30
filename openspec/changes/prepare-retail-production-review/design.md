## Context

Preview dan Production memakai konfigurasi database yang sama. Produk publik manual dan retail berasal dari tabel Product. Semua 78 produk lama saat pemeriksaan mempunyai posEnabled aktif; belum ada produk retail yang diterbitkan dan belum ada OnlineOrder. Hanya Production mempunyai kredensial unggah R2.

## Goals / Non-Goals

**Goals:** Dua produk uji yang dapat ditinjau di /toko tanpa mengubah produk lama, tanpa masuk katalog manual atau POS, dan dapat dibersihkan setelah review.

**Non-Goals:** Menetapkan harga, ukuran, asal pengiriman atau kredensial provider resmi; membuka checkout atau menerima pembayaran nyata.

## Decisions

- Gunakan namespace slug uji-retail- untuk contoh review. Katalog manual menyaring namespace ini setelah membaca produk, sehingga slug NULL milik produk lama tetap aman. POS disembunyikan dengan posEnabled=false. Aturan ini terbatas pada data simulasi; tidak mengubah makna posEnabled bagi produk lain.
- Buat foto simulasi sebagai aset statis asli pada repo. Harga dan ukuran ditandai simulasi dalam nama/deskripsi dan antarmuka.
- Skrip seed memeriksa kondisi awal, menulis dua produk dengan satu transaksi, dan memeriksa kesiapan. Skrip cleanup hanya menerima ID/slug yang persis cocok dan menolak penghapusan jika ada rujukan transaksi atau pesanan.
- Deploy kode lebih dulu agar penyaringan katalog manual aktif sebelum data uji masuk database bersama. Checkout, pembayaran, refund dan email tetap mati.

## Risks / Trade-offs

- Produk uji terlihat pada domain publik selama review → beri label mencolok, cegah checkout lewat sakelar yang tetap mati, lalu hapus setelah review.
- Penerbitan dari cabang pengembangan memuat banyak fase sekaligus → periksa build, regresi, skema dan rute utama sebelum dan sesudah deploy; siap rollback deployment.
- Katalog manual membaca tabel yang sama → uji respons publik dan Tamu sebelum serta setelah seed, termasuk produk lama.

## Migration Plan

1. Cadangkan database target, pastikan migrasi retail sudah ada, dan pastikan sakelar transaksi mati.
2. Jalankan build dan regresi, lalu rilis kode ke Production tanpa data uji.
3. Periksa / dan /toko serta API status di domain produksi.
4. Jalankan seed idempoten dua produk; periksa kartu, detail, varian dan keranjang desktop/ponsel.
5. Saat review selesai, tarik publikasi lalu jalankan cleanup yang memeriksa rujukan. Untuk rollback aplikasi, kembalikan deployment Production sebelumnya; produk uji harus disembunyikan dahulu agar tidak terlihat di katalog lama.
