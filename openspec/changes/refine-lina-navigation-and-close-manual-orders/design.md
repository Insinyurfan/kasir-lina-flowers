## Context

Lihat `proposal.md` untuk alasan perubahan. Shell Kasir pada `app/layout.tsx` sudah mengambil identitas dari `/api/pengaturan?tampilan=1`, tetapi `/pilih-area` dan `/toko/dashboard/**` sengaja melewati shell itu dan menggambar halaman sendiri. Halaman Marketplace menaruh tautan operasional dan pratinjau harga panjang di beranda. Laporan Kanal masih berada di menu Keuangan Kasir dan `/laporan-kanal`, dengan API Owner saja.

Galeri `/` saat ini menunggu status cutover serta pemetaan slug retail sebelum menampilkan aksi retail; jika status tidak tersedia, alur manual dapat muncul lagi. Pada server, `retailPublicCutoverEnabled()` mensyaratkan `checkoutEnabled()`, sehingga penutupan manual belum dapat berlaku selama provider belum siap. Change `unify-storefront-checkout-and-staff-workspaces` masih aktif dan delta retail-nya menyatakan jadwal cutover lama. Keputusan Owner terbaru pada proposal ini menggantikan aturan waktu tersebut.

## Goals / Non-Goals

**Goals:**

- Satu sumber identitas visual dan navigasi staf yang bekerja pada desktop, ponsel, serta semua anak rute Marketplace.
- Penutupan pengajuan manual baru yang konsisten antara browser, tautan lama, dan API walaupun checkout retail tetap nonaktif.
- Mempertahankan kontrak akses Owner pada Laporan Kanal dan kompatibilitas bookmark lama.

**Non-Goals:**

- Mengaktifkan tarif kurir, Midtrans, email, atau checkout; mengubah harga/katalog; membuat aset visual dari Kyou.
- Memindahkan data laporan, pesanan manual lama, transaksi POS, atau nota ke tabel baru.

## Decisions

### 1. Header staf berbagi identitas, bukan seluruh shell Kasir

Buat bagian brand/header reusable yang membaca logo/nama dari sumber pengaturan yang sudah digunakan Kasir. Pakai token warna, font, dan ukuran navigasi yang ada; tempatkan header Marketplace pada layout `/toko/dashboard` agar semua anak mewarisinya, dan header pemilih area pada halamannya. Shell Kasir tetap mengelola menu POS lama; tambahkan pintu Marketplace tepat sebelum Katalog pada desktop serta padanannya pada menu ponsel. Hindari header ganda pada beranda Marketplace. Kegagalan mengambil logo memakai ikon/teks pengganti.

Alternatif menyatukan kedua area ke seluruh `app/layout.tsx` ditolak karena shell itu memuat menu, redirect, dan state Kasir yang tidak dibutuhkan setiap anak Marketplace. Komponen brand yang berbagi sumber lebih kecil risiko regresinya.

### 2. Marketplace mempunyai navigasi per pekerjaan

Ganti daftar tautan mentah pada beranda dengan kelompok kartu produk/harga, pengiriman/kemasan, pesanan/pembayaran, dan laporan; tampilkan hanya pintu yang sesuai peran. Pindahkan tabel pratinjau harga awal ke halaman produk Owner atau detail yang dibuka secara eksplisit sehingga beranda fokus pada navigasi. Header layout menyediakan Kasir, pilih area, dan toko publik secara konsisten. Pertahankan guard sesi/peran di server pada layout dan tambahkan guard Owner pada rute Laporan Kanal.

Alternatif hanya menambah tombol kembali pada beranda ditolak karena halaman turunan tetap kehilangan jalan antararea.

### 3. Satu lokasi UI Laporan Kanal

Pindahkan tampilan laporan ke `/toko/dashboard/laporan-kanal`; gunakan komponen laporan yang sama atau pindahkan implementasi sekarang tanpa menggandakan logika. Rute `/laporan-kanal` menjadi pengarah ke lokasi baru, sedangkan menu Kasir dan tautan ringkasan Kasir dihapus. API `/api/laporan-kanal`, CSV, rumus, dan WIB tetap sama. Rute baru memeriksa Owner di server sebelum merender data, bukan hanya menyembunyikan tautan.

Alternatif mempertahankan dua halaman dianggap membingungkan dan berisiko membuat perilaku laporan berbeda.

### 4. Penutupan manual dipisahkan dari kesiapan bayar

Ubah `retailPublicCutoverEnabled()` menjadi gerbang sendiri tanpa `checkoutEnabled()` dan gunakan satu nilai server untuk status publik serta penolakan tindakan `create` di `/api/request-pesanan`. Saat perubahan dirilis, gerbang penutupan bernilai aktif pada Production. Server menolak tindakan buat baru sebelum operasi tulis atau notifikasi, dengan status `410` dan pesan yang jujur bahwa pesanan baru belum dapat diselesaikan. Aksi `verify`/`track`, pembacaan lama, revisi order lama yang masih sah menurut bukti/status, dan penanganan staf tetap mengikuti aturan semula. POS tidak bergantung pada gerbang ini.

Galeri memakai mode tanpa pengajuan manual sebagai keadaan awal dan ketika status gagal dibaca. Tombol utama selalu `/toko`; aksi produk memakai slug/varian retail yang dipetakan, dan jika pemetaan gagal memakai `/toko` dengan penjelasan, tidak membuka form manual. Tautan `/pesan` dan teks fallback di halaman retail tidak mengundang pengajuan manual. Status checkout tetap berasal dari `checkoutEnabled()` dan tombol bayar tetap ditahan.

Alternatif mengaktifkan checkout secara semu ditolak karena dapat menerima pesanan tanpa tarif/pembayaran sah. Alternatif hanya menyembunyikan form browser ditolak karena endpoint lama masih dapat dipanggil langsung.

### 5. Header publik mengikuti hirarki Lina Flowers

Rapikan header galeri dan `RetailHeader` dengan logo/nama dari pengaturan yang sama, pencarian/aksi sesuai konteks halaman, serta susunan responsif yang dapat dipakai dengan keyboard. Referensi Kyou dipakai untuk hirarki navigasi saja. Pada `/toko`, Etalase menjadi penanda halaman aktif tanpa tautan ke dirinya; pada halaman anak tetap ada jalan kembali. Keranjang menjadi ikon dengan `aria-label` dan badge jumlah, termasuk keadaan keranjang kosong.

Alternatif menyembunyikan seluruh navigasi pada ponsel ditolak karena pembeli masih perlu lacak dan keranjang.

## Risks / Trade-offs

- **Tidak ada jalur pesanan baru selama provider belum siap** → tampilkan keadaan checkout yang jujur pada etalase, detail, keranjang, checkout, dan respons API. Ini merupakan keputusan Owner; jangan diam-diam membuka kembali manual.
- **UI dan API berbeda status ketika rilis bertahap atau cache lama** → API menjadi sumber keputusan akhir; respons status tidak di-cache, UI gagal tertutup, dan pemeriksaan Production mencakup halaman serta POST langsung.
- **Tautan slug galeri tidak tersedia atau produk ditarik** → arahkan ke `/toko` tanpa membuka manual dan beri pesan yang sesuai; jangan membuat slug/harga tebakan.
- **Perubahan shell memicu regresi Kasir** → batasi edit shell Kasir pada pintu navigasi dan komponen brand; uji POS, nota, bookmark, dan Tamu.
- **Delta change lama bertentangan saat sinkronisasi** → pada apply, tandai keputusan cutover terbaru ini sebagai pengganti aturan lama dalam catatan change aktif; sinkronkan perubahan lama yang tidak bertentangan lebih dulu, lalu delta ini, dan validasi spesifikasi akhir agar aturan manual tidak kembali terbuka saat archive.

## Migration Plan

1. Implementasikan kode dan uji lokal dengan manual ditutup serta checkout nonaktif. Periksa API create ditolak tanpa penulisan, order lama dapat dilacak/diproses, dan Kasir tetap membuat nota.
2. Periksa konfigurasi gerbang Production yang sebenarnya tanpa mengungkap rahasia. Rilis kode/UI dan aktifkan nilai cutover secara terkontrol; jangan mengaktifkan checkout hanya untuk menutup manual. Pastikan status publik dan endpoint create membaca nilai yang sama.
3. Verifikasi desktop/ponsel, Owner/Admin/Tamu, bookmark laporan lama, CTA galeri, ikon keranjang, serta kondisi checkout belum siap pada domain target. Catat bahwa pembeli belum bisa menyelesaikan pesanan baru.
4. Jika perlu rollback karena kerusakan navigasi atau data, kembalikan rilis kode. Membuka kembali pengajuan manual adalah perubahan kebijakan bisnis yang harus dilakukan secara sadar, bukan efek samping checkout nonaktif. Spesifikasi lama yang bertentangan harus diselesaikan sesuai urutan sinkronisasi di atas.
