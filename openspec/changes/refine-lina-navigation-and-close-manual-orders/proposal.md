## Why

Area Marketplace dan pemilih area saat ini tampak seperti aplikasi terpisah dari Kasir, sementara perpindahan antararea tidak terlihat jelas. Galeri publik masih membuka pesanan manual karena cutover terikat pada kesiapan checkout, padahal Owner kini memilih menghentikan pengajuan manual baru segera.

## What Changes

- Satukan pola header, sumber logo/nama, warna, tipografi, dan tata letak responsif pada Kasir, Marketplace, pemilih area, serta halaman publik Lina Flowers. Pemilih area menampilkan logo, judul “Lina Flowers”, sapaan “Selamat Datang, [nama]”, dan dua kartu dengan gerak naik ringan saat hover/fokus.
- Sediakan jalan yang jelas dari Kasir ke Marketplace dan pemilih area, serta sebaliknya. Letakkan tombol Marketplace tepat di kiri tombol Katalog pada header Kasir desktop; berikan jalan setara pada navigasi ponsel dan seluruh halaman Marketplace.
- Pindahkan pintu dan halaman Laporan Kanal dari menu/dashboard Kasir ke Marketplace khusus Owner. URL lama tetap mengantar Owner ke halaman baru; API, filter, CSV, dan hak akses Owner tetap berlaku.
- Rapikan header galeri dan toko memakai hirarki logo, pencarian, aksi pesan, lacak, akun, dan keranjang yang sesuai tema Lina Flowers. Gunakan referensi susunan navigasi dari Kyou tanpa menyalin aset atau identitas visualnya. Tombol “Mau Pesan” pada `/` selalu menuju `/toko`; aksi produk menuju detail retail yang sesuai. Pada `/toko`, label Etalase yang sedang aktif tidak menjadi tautan ke halaman yang sama, dan keranjang tampil sebagai ikon dengan nama aksesibel serta jumlah barang.
- **BREAKING:** Tutup pembuatan permintaan manual publik baru di UI dan API **sekarang**, terpisah dari kesiapan checkout retail. Pengajuan melalui tautan lama ditolak dengan penjelasan yang jelas. Galeri foto, riwayat/pelacakan pesanan lama, dan kerja POS tetap tersedia.
- **BREAKING sementara bagi pembeli baru:** selama tarif kurir, profil paket, Midtrans, dan email belum siap, `/toko` tetap dapat dijelajahi dan keranjang dapat disiapkan, tetapi pembeli belum dapat menyelesaikan pesanan atau pembayaran. Tampilkan keadaan ini secara terus terang dan jangan menyajikan tombol bayar aktif atau jalur manual pengganti. Keputusan ini dikonfirmasi Owner untuk perubahan ini.

## Capabilities

### New Capabilities

- `staff-workspaces`: pelengkap kemampuan area staf yang masih berada pada change `unify-storefront-checkout-and-staff-workspaces`; mengatur konsistensi identitas visual, pemilih area, serta jalan dua arah Kasir/Marketplace tanpa mengubah hak peran.

### Modified Capabilities

- `retail-storefront`: galeri sebagai pintu retail, header publik yang ringkas, dan penutupan pengajuan manual baru yang tidak bergantung pada checkout.
- `channel-operational-reports`: penempatan Laporan Kanal di Marketplace dengan akses Owner dan kompatibilitas URL lama.

## Impact

Halaman `/`, `/toko/**`, `/pilih-area`, `/kasir/dashboard`, `/dashboard`, dan `/laporan-kanal`; shell/header staf serta menu desktop/ponsel; endpoint `/api/request-pesanan` dan status cutover; spesifikasi storefront lama yang saat ini masih menyatakan manual tetap terbuka sampai checkout siap. Tidak ada migrasi data atau perubahan pada harga, nota, transaksi POS, pesanan manual lama, atau gerbang pembayaran retail.
