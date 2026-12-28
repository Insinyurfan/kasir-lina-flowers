## Context

Lihat [proposal](proposal.md) dan [aturan katalog retail](specs/retail-product-catalog/spec.md). Pada commit `414e0d8`, `Product` menyimpan harga grosir, satuan, status MTO, arsip dan galeri. `ProductVariant` menyimpan foto dan harga varian. [Harga retail](../../specs/channel-pricing-and-product-units/spec.md) tersedia di tabel terpisah. `Kelompok` pada skema berarti kelompok pengrajin sehingga tidak dapat dipakai sebagai kategori katalog.

API `/api/produk?public=1` melayani katalog permintaan manual tanpa harga. `/api/produk?tamu=1` melayani Tamu internal. POS, cart staf, transaksi dan penerimaan request masih membaca master produk. Perubahan kanal memerlukan pemeriksaan seluruh penulis baru tanpa memengaruhi nota yang telah diterbitkan.

## Goals / Non-Goals

**Tujuan desain.** Owner dapat melihat alasan kesiapan, melengkapi data, lalu menerbitkan produk atau varian secara bertahap. Satu master produk dan ID varian tetap digunakan. Katalog retail baru menyediakan keluaran terbatas untuk etalase pada Phase 2.1.

**Batas.** Tidak ada angka pengukuran default. Perhitungan berat paket, volumetrik, biaya packing, tarif SiCepat, halaman storefront baru, cart retail, atau pembayaran dibangun pada fase berikutnya. Kategori katalog tidak mengubah kelompok pengrajin.

## Decisions

### 1. Simpan identitas dan pengukuran secara aditif

Tambahkan kategori katalog dengan nama serta slug unik dan status aktif. Produk menyimpan referensi kategori opsional, slug unik opsional, deskripsi, berat gram dan tiga dimensi dalam milimeter. Satuan penyimpanan bilangan bulat mencegah pembulatan diam diam. Form Owner dapat menerima cm dengan satu angka desimal lalu mengubahnya menjadi milimeter secara tepat. Varian menyimpan empat nilai opsional sekaligus dan mewarisi semua nilai dari induk saat keempatnya kosong. Nilai sebagian ditolak. Arsip kategori mempertahankan referensi pada produk lama.

Alternatif memakai satu kolom kategori teks akan menyulitkan penonaktifan dan konsistensi nama. Alternatif mengisi berat contoh untuk produk lama berisiko menghasilkan ongkir keliru. Foto tetap memakai `gambar`, `gambarTambahan` dan `ProductVariant.gambar` yang sudah ada.

Slug dibuat saat Owner melengkapi produk, dengan pemeriksaan unik pada database. Mengubah nama tidak mengganti slug. Setelah terbit slug dikunci agar tautan dari pelanggan tetap bekerja. Jika aturan pengalihan URL kelak dibutuhkan, desain itu masuk perubahan tersendiri.

### 2. Pisahkan pilihan kanal dari arsip dan status

Tambahkan `posEnabled` bernilai benar dan `retailEnabled` bernilai salah secara default untuk data lama. Gunakan `retailEnabled` pada tingkat produk serta penanda terbit per varian. Produk tanpa variasi memakai izin produk. Produk bervariasi memerlukan pilihan varian yang diterbitkan secara sadar. Admin tetap boleh menambah varian, tetapi varian baru tidak terbit otomatis. Arsip dan status MTO dihitung setelah izin kanal. Status `UNAVAILABLE` dapat terlihat dengan label, namun tidak dapat dibeli. `HIDDEN` dan arsip tidak dikirim pada keluaran retail.

Jalur kasir baru menolak produk dengan `posEnabled=false` saat tambah keranjang, simpan cart, penjualan baru, dan penerimaan request yang membuat transaksi. Keranjang tersimpan yang berubah ditandai usang agar staf dapat meninjau atau menghapus baris. Koreksi nota yang mempertahankan baris lama tetap memakai perlindungan histori Phase 0.3. Katalog permintaan manual lama tidak dialihkan ke kanal baru dalam perubahan ini.

### 3. Hitung kesiapan dari sumber tepercaya

Fungsi server memeriksa data kategori aktif, slug, deskripsi, foto efektif, ukuran efektif, satuan yang terkonfirmasi, harga retail aktif, dan status ketersediaan. Kesiapan dibagi menjadi alasan tampil dan alasan dapat dipesan. Harga retail yang belum ada, satuan tak sah, kategori kosong, deskripsi kosong, foto kosong atau ukuran belum diukur menghalangi publikasi varian terkait. Status sementara tidak tersedia tetap dapat diterbitkan dengan label, tetapi tidak dapat dibeli. Status tersembunyi dan arsip tidak dapat terbit.

Saat satu varian tidak lengkap, varian lengkap tetap dapat diterbitkan. Pemeriksaan ulang dilakukan pada setiap pembacaan katalog retail, sehingga pencabutan harga atau foto langsung memengaruhi keluaran. Owner melihat alasan per varian. Perubahan harga dan status memakai fungsi dari Phase 1.1 dan 1.2 tanpa membuat rumus harga kedua.

Data ukuran per pcs belum menentukan berat atau volume paket. Keluaran retail memuat angka ukur hanya bila perlu untuk antarmuka atau pengiriman berikutnya. Jangan menyatakan ongkir dari angka ini saja.

### 4. Gunakan API khusus dan transaksi terverifikasi

Sediakan endpoint Owner untuk kategori, data katalog, pemeriksaan kesiapan, dan penerbitan. Gunakan hak sesi sebelum membaca data privat dan daftar kolom tertutup pada mutasi. Cabang gabungan produk serta varian menolak penyisipan data katalog yang memerlukan hak Owner. Tulis kategori, pilihan varian dan keputusan terbit di dalam transaksi dengan versi untuk mendeteksi dua sesi yang mengubah produk sama. Simpan audit aktor dan nilai berubah sebagai bagian transaksi.

Sediakan GET `/api/katalog-retail` terpisah dari katalog manual. Pilih kolom publik secara eksplisit setelah filter terbit, arsip, status dan kesiapan. Respons tidak memuat harga grosir, stok numerik, tarif pengrajin atau patokan pelanggan. Gunakan header tanpa cache bersama bila kesiapan bergantung pada harga atau status terkini. Uji juga data tersembunyi pada pesan galat.

### 5. Rilis dan kompatibilitas

Uji skema aditif sesudah 0.3, 1.1 dan 1.2 pada PostgreSQL sementara. Bandingkan ID, FK, gambar, stok, harga, pengaturan retail dan nota per ID. Dua penulis yang bertabrakan harus berakhir dengan satu perubahan utuh. Pastikan penonaktifan POS tidak membuat koreksi nota atau cetak ulang gagal. Penerapan skema produksi, rilis aplikasi, pengisian pengukuran nyata dan aktivasi tiap produk dilakukan sebagai langkah terpisah.

## Risks / Trade-offs

- **Produk lama muncul di retail tanpa ditinjau**. Nilai default `retailEnabled=false` dan semua varian tidak terbit, lalu uji pembaca publik.
- **Ukuran palsu memengaruhi ongkir kelak**. Simpan kosong saat belum diukur, tampilkan alasan kesiapan dan minta Owner mengisi data nyata.
- **Harga atau status berubah setelah publikasi**. Periksa kesiapan saat membaca dan sebelum transaksi retail pada fase checkout.
- **Kanal POS memutus alur kasir lama**. Default POS tetap aktif, uji cart, request, koreksi, dokumen dan histori terisolasi.
- **Galeri berubah saat penyimpanan lain gagal**. Pertahankan pembersihan foto setelah commit dan uji rollback saat ada kegagalan.

## Migration Plan

1. Catat pembanding produk sintetis, varian, foto, harga, ukuran kosong, cart, nota dan cetak.
2. Jalankan SQL aditif dua kali setelah skema Phase 1.2 di klaster sementara. Periksa bawaan kanal, nilai kosong, relasi, indeks, dan pembaca lama.
3. Periksa API, browser ponsel serta desktop, konflik dua sesi, pemulihan cadangan dan kebocoran katalog.
4. Saat rilis disetujui tersendiri, terapkan skema dahulu, kemudian aplikasi. Owner dapat mengisi kategori, foto, harga, berat dan ukuran nyata pada contoh terpilih sebelum penerbitan. Biarkan produk lain dalam keadaan belum terbit.
5. Jika terjadi kesalahan, tutup penerbitan baru dan rekonsiliasi transaksi sejak cadangan. Pertahankan pembaca MTO, harga retail dan histori yang sesuai skema.

## Open Questions

Daftar produk pertama, kategori awal dan nilai ukur nyata akan diisi Owner menjelang penerbitan. Tidak ada angka contoh yang dijadikan data toko.
