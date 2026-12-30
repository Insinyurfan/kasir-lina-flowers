# Kesiapan rilis retail Lina Flowers

Status 30 Desember 2026: alur retail sudah dibuat pada cabang pengembangan dan Preview. Domain produksi masih melayani situs lama. Katalog retail belum memiliki produk yang diterbitkan; checkout, pembayaran, refund dan email transaksi belum diaktifkan untuk transaksi nyata. Jangan menafsirkan tampilan Preview sebagai toko yang sudah menerima pesanan.

## Yang sudah dapat ditinjau

- `/toko` menampilkan etalase dan keadaan kosong yang jujur. Katalog manual di `/` tetap menjadi jalur permintaan yang berlaku.
- Halaman detail, keranjang, checkout tamu, pelacakan, pembayaran, refund, email, produksi, pengiriman dan laporan kanal telah dibuat dengan sakelar rilis. Pengujian otomatis memakai data uji dan tiruan layanan untuk sebagian alur.
- Status checkout publik dapat diperiksa di `/api/checkout-retail/status`. Nilai `false` berarti pesanan online belum dibuka.

## Yang perlu diisi Owner sebelum pilot

1. Pilih produk yang akan dijual retail. Lengkapi kategori, deskripsi publik, foto, harga retail per pcs tiap pilihan, ketersediaan/MTO, berat dan panjang × lebar × tinggi hasil ukur per pcs. Terbitkan hanya setelah pemeriksaan data. Produk lama tidak diterbitkan otomatis.
2. Isi alamat asal dan aturan pengemasan berikut biayanya dengan angka operasional nyata. Lakukan uji kutipan pengiriman untuk alamat, titik pin, jumlah, berat dan ukuran yang berbeda.
3. Pilih dan siapkan akun Biteship untuk tarif SiCepat serta opsi instan yang benar-benar tersedia di area layanan. Ketersediaan Grab/Gojek harus diuji pada alamat nyata; jangan menjanjikan layanan yang tidak muncul pada kutipan.
4. Siapkan akun Midtrans dan kunci sandbox/produksi sesuai lingkungan. Siapkan domain pengirim Resend yang terverifikasi, alamat pengirim, kunci outbox, URL publik dan pengaturan cron. Simpan kredensial hanya di pengaturan lingkungan hosting.
5. Tetapkan operator untuk verifikasi pembayaran, pengemasan, biaya kurir aktual, resi dan tautan pelacakan manual, refund serta penanganan pengecualian. Tinjau definisi omzet dan laba resmi bila laporan akan dipakai sebagai laporan keuangan.

## Urutan pilot dan rilis

1. Cadangkan database dan periksa skema serta variabel lingkungan target. Gunakan sandbox provider dan satu produk nyata yang siap terbit untuk uji dari katalog hingga email, pembayaran, refund dan pelacakan. Periksa tampilan desktop dan ponsel.
2. Verifikasi tarif aktual, pembayaran dan webhook dengan provider; uji kegagalan, callback ganda, ongkir berubah, email tertunda, refund parsial/penuh dan resi manual. Uji printer label fisik dan pickup kurir bila dipakai.
3. Aktifkan sakelar layanan secara bertahap hanya setelah uji pilot lulus. Pantau pesanan dan anomali. Rilis domain produksi melalui keputusan rilis tersendiri, lalu periksa `/toko`, `/`, checkout, webhook dan pelacakan pada domain tersebut.

Tidak perlu membuat semua produk sekaligus untuk pilot. Semua produk yang akan diterbitkan tetap memerlukan data resmi masing-masing. Harga, ukuran atau ketersediaan tidak boleh diisi dengan nilai tebakan.
