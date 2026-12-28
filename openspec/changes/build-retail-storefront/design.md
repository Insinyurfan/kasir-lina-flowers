## Context

Lihat [proposal.md](proposal.md) untuk tujuan. `GET /api/katalog-retail` saat ini mengembalikan array seluruh produk retail terbit yang lolos pemeriksaan server dengan `Cache-Control: no-store`. Setiap produk membawa slug, nama, deskripsi, kategori, foto, foto tambahan, dan pilihan berisi harga per pcs, status, ketersediaan serta estimasi. API menolak parameter query. Ia tidak membawa harga grosir atau stok numerik. Katalog manual berada di `app/(frontend)/page.tsx` pada `/`, memakai API dan penyimpanan keranjang sendiri. Layout global di `app/layout.tsx` membedakan rute publik melalui `PUBLIC_ROUTES`. `GaleriProduk` dan `useTampilBertahap` tersedia, tetapi bentuk data galeri lama berbeda dari respons retail. Service worker hanya memberi strategi navigasi khusus untuk `/`; semua `/api/*` dilewatkan tanpa cache.

## Goals / Non-Goals

**Goals:**
- Menghasilkan halaman retail yang aman untuk dibuka langsung, ramah perangkat kecil, dan konsisten dengan data retail terbaru.
- Memisahkan tampilan retail dari state keranjang manual dan menu staf, sambil memakai kembali galeri dan pengaturan gambar yang layak.
- Menjaga kegagalan jaringan serta data yang ditarik tetap terlihat sebagai kegagalan atau tidak tersedia, bukan harga lama yang seolah berlaku.

**Non-Goals:**
- Keranjang retail, checkout, pembayaran, ongkir aktual, akun pelanggan, dan pencatatan pesanan.
- Migrasi `/` ke beranda retail, penggantian alur manual, dan penerbitan otomatis produk lama.
- Mengubah skema database atau kontrak API katalog retail pada fase ini.

## Decisions

### 1. Rute terpisah untuk transisi

Gunakan `/toko` dan `/toko/p/[slug]`; tambahkan akar `/toko` ke daftar rute publik layout. Header retail lokal pada halaman ini menampilkan identitas toko, tautan kembali ke etalase, pelacakan bila relevan, dan jalur permintaan manual/grosir berlabel jelas. Jangan menambahkan item retail ke keranjang `localStorage` milik `/` atau memakai pengalihan ke `/login`. Alternatif memindahkan katalog lama dari `/` sekarang ditolak karena mengubah tautan dan perilaku yang telah dipakai sebelum checkout retail siap. Rute kanonik beranda bisa diputuskan setelah fase belanja selesai.

### 2. Satu sumber data publik saat ini

Muat `GET /api/katalog-retail` dengan pembacaan yang tidak memakai cache data bisnis, lalu validasi bentuk respons secara defensif di batas UI. Katalog dan detail menggunakan bentuk data retail terketik yang sama. Detail mencari slug dalam hasil terbit; slug yang tidak ada atau telah ditarik menampilkan keadaan tidak ditemukan, bukan mengambil detail dari API produk internal. Jangan memakai harga, stok, atau API katalog manual sebagai cadangan. Alternatif membuat endpoint per slug, filter, dan paginasi server ditunda karena kontrak saat ini sudah cukup untuk katalog awal dan API sekarang menolak query. Tinjau ulang ketika ukuran respons dan waktu muat nyata menuntutnya.

### 3. Aturan turunan tampilan yang stabil

Turunkan kategori unik dari produk yang diterbitkan. Pencarian cocokkan nama dan deskripsi publik tanpa peka huruf besar/kecil; filter kategori memakai slug tepat, filter “dapat dipesan” berlaku bila setidaknya satu pilihan `available`. Harga kartu adalah harga minimum dari pilihan yang tampil, diberi label “Mulai dari” bila lebih dari satu harga; urutan harga memakai nilai yang sama. Urutan terbaru mengikuti ID produk menurun yang sekarang diberikan API; nama dan harga memakai pembanding stabil dengan ID sebagai pemecah seri. Semua kriteria diterapkan sebelum pemuatan kartu bertahap. Untuk menghindari batas tampilan hook lama bertahan saat dua hasil berbeda kebetulan sama panjang, pasang ulang bagian daftar ketika pencarian, filter, atau urutan berubah. Alternatif memakai query server untuk setiap kontrol belum sesuai dengan API yang ada.

### 4. Detail dan galeri tanpa kebocoran data

Adaptasikan hanya `photo`/`photos` serta `options[].photo` ke bentuk `gambar`/`gambarTambahan`/`gambar` yang diharapkan `GaleriProduk`; jangan menyebarkan objek master produk ke komponen publik. Pilih varian pertama yang dapat dipesan sebagai pratinjau awal bila tersedia, atau pilihan tampil pertama bila semuanya tidak tersedia. Pilihan pelanggan memperbarui harga, status, estimasi, dan foto; varian yang tidak dapat dipesan tetap terlihat dengan labelnya. Gunakan slug dari API sebagai tautan detail dan penanganan “tidak ditemukan” untuk slug lain. Harga selalu diberi satuan `/pcs`. Estimasi berlabel hari kalender pengerjaan dan tidak digabung dengan waktu kirim. Alternatif membangun ulang galeri menambah dua implementasi interaksi foto yang perlu dirawat.

### 5. Kegagalan, cache, dan fase penjualan

Pisahkan keadaan memuat, kosong, tak ada hasil, gagal, dan detail tak ditemukan; kegagalan mempunyai aksi coba lagi. Jangan membuat tombol tambah keranjang, bayar, atau tautan checkout yang belum bisa menyelesaikan transaksi. Jelaskan bahwa checkout dan perhitungan ongkir retail akan tersedia pada fase berikutnya. Periksa service worker agar rute `/toko` dan detailnya tidak menampilkan respons HTML lama sebagai bukti harga atau ketersediaan terkini; data harga selalu dibaca lagi dari API tanpa cache. Alternatif menyimpan salinan katalog untuk offline ditolak karena status dan harga dapat berubah setelah produk diterbitkan.

## Risks / Trade-offs

- **Daftar penuh dari API membesar** → Ukur jumlah produk, ukuran respons dan waktu muat pada implementasi; gunakan kartu bertahap sekarang, lalu tambah endpoint pencarian/paginasi server pada perubahan lanjutan jika data nyata melewati batas yang wajar. Jangan menampilkan seluruh gambar sekaligus.
- **Produk ditarik saat detail masih terbuka** → Muat ulang data saat halaman dibuka kembali atau diminta ulang; jangan klaim checkout tersedia. Validasi server pada checkout fase selanjutnya tetap wajib.
- **Ketergantungan rilis Phase 1.3** → Bila skema retail atau produk terbit belum tersedia pada lingkungan tujuan, tampilkan galat atau keadaan kosong yang benar. Jangan menerbitkan contoh produk otomatis.
- **Layout dan service worker lama berpengaruh pada rute baru** → Uji kunjungan tanpa login, tautan langsung, refresh, navigasi balik, serta cache setelah rilis pada desktop dan ponsel.
- **Label harga awal menyembunyikan rentang** → Jelaskan “Mulai dari” di kartu dan tampilkan harga pilihan spesifik pada detail; tidak menyiratkan semua varian berharga sama.

## Migration Plan

Perubahan aplikasi bersifat aditif dan tidak membutuhkan migrasi data Phase 2.1. Sebelum rilis ke publik, pastikan prasyarat skema serta API Phase 1.1–1.3 diterapkan pada lingkungan tujuan dan Owner memilih produk yang memang ingin diterbitkan. Rilis `/toko` tanpa mengubah `/`. Periksa halaman kosong, produk terbit, foto, status, slug yang ditarik, tautan manual, dan akses anonim. Jika ada masalah, hentikan tautan promosi ke `/toko` atau kembalikan rilis aplikasi; histori serta katalog manual tetap dapat dipakai.
