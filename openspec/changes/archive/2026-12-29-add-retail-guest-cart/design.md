## Context

Lihat `proposal.md` dan `specs/retail-guest-cart/spec.md`. `/toko` membaca `GET /api/katalog-retail` tanpa cache, yang sudah menyaring produk/varian retail dan memberi harga per pcs, status serta estimasi. `/` menyimpan keranjang permintaan manual dengan kunci `lina_katalog_keranjang`; `/api/cart` adalah keranjang staf/Tamu internal. Checkout retail dan ongkir belum ada. `retailTotal` memberi batas nominal 32-bit yang sudah dipakai aturan harga.

## Goals / Non-Goals

**Goals:** Menyediakan pilihan retail yang dapat dipulihkan, jumlah pcs yang benar, dan peninjauan perubahan tanpa menjadikan nilai browser sebagai harga tepercaya. Menjaga alur manual, POS, dan status checkout tetap terpisah.

**Non-Goals:** Order, pembayaran, ongkir, reservasi stok, sinkronisasi keranjang lintas perangkat, akun pelanggan, serta penerbitan produk lama otomatis.

## Decisions

### 1. Satu state retail untuk rute `/toko`

Tambahkan provider client pada layout `/toko` dan gunakan kunci penyimpanan baru `lina_retail_cart_v1`. Baris tersimpan hanya mengandung `productId`, `variantId`, `quantity`, dan snapshot harga/status/estimasi terakhir yang pernah ditinjau. Provider menunda pembacaan `localStorage` sampai setelah hidrasi, menangani penyimpanan yang diblokir, dan mendengar peristiwa `storage` untuk tab lain. Kunci dan state tidak dipakai `/`, `/api/cart`, atau POS. Alternatif menumpang keranjang manual ditolak karena satuan, harga, izin, dan tujuan pesanan berbeda.

### 2. Katalog publik sebagai data terkini

Detail serta halaman `/toko/keranjang` memakai pembaca katalog retail yang sama. Identitas baris dicocokkan ke produk dan pilihan yang masih keluar dari API. Nama, foto, harga, status, serta estimasi pada UI berasal dari pembacaan terbaru; snapshot tersimpan hanya untuk mendeteksi perubahan. Bila produk/varian hilang, tampilkan label umum “Pilihan tidak lagi ditampilkan” dan aksi hapus. Bila API gagal, sembunyikan ringkasan nominal serta beri coba lagi. Alternatif menyimpan seluruh objek produk sebagai sumber offline ditolak karena data dapat berubah atau ditarik.

### 3. Validasi jumlah dan peninjauan

Tambah hanya pilihan `available`. Gabungkan ID produk dan varian yang sama, tetapi biarkan varian lain terpisah. Normalisasi data tersimpan, batasi jumlah pada bilangan bulat positif dan batas nominal `retailTotal`; jangan gunakan ambang grosir atau maksimum 99 dari katalog manual. Perubahan harga/status/estimasi menandai baris; pelanggan dapat menerima snapshot terbaru hanya untuk baris yang masih tersedia. Baris yang hilang/tidak tersedia tetap membutuhkan tindakan hapus atau menunggu tersedia, bukan tombol menerima yang membuatnya dapat dipesan. Alternatif memperbarui snapshot secara diam-diam ditolak karena perubahan harga perlu terlihat.

### 4. Antarmuka pembelian bertahap

Detail produk menambah kontrol jumlah dan “Tambah ke keranjang” untuk pilihan yang dapat dipesan. Header retail memberi tautan keranjang dengan jumlah pcs. `/toko/keranjang` menampilkan baris, ubah/hapus, peringatan perubahan, serta subtotal sementara dengan penjelasan checkout dan ongkir belum aktif. Sesuai pilihan pemilik, “Beli Sekarang” baru ditambahkan saat checkout sungguhan tersedia. Alternatif memberi tombol “Beli Sekarang” yang hanya membuka keranjang ditolak karena menyiratkan transaksi dapat diselesaikan.

## Risks / Trade-offs

- **Penyimpanan lokal dapat dihapus atau dimanipulasi** → validasi bentuk saat membaca; semua informasi berlaku berasal dari API retail. Checkout kelak wajib memvalidasi ulang pada server.
- **Perubahan antar-tab atau saat halaman tidak aktif** → dengarkan `storage`, fokus, dan visibilitas; peninjauan muncul lagi bila nilai berubah sesudah diterima.
- **Produk ditarik saat tersimpan** → tahan baris umum yang dapat dihapus tanpa membuka detail lama atau menyisipkan produk manual.
- **Katalog penuh dibaca ulang** → cukup untuk ukuran katalog awal; ukur ukuran respons bila produk nyata tumbuh dan tambah API khusus pada perubahan berikutnya.

## Migration Plan

Tidak ada migrasi skema atau perubahan pada data produk. Rilis Preview terlebih dahulu; uji keranjang dengan produk sintetis pada database terisolasi dan pastikan katalog kosong produksi tidak menghasilkan baris contoh. Jika UI bermasalah, kembalikan rilis aplikasi; kunci penyimpanan retail baru tidak mengubah keranjang manual.
