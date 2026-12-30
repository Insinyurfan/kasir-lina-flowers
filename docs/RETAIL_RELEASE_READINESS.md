# Kesiapan rilis retail Lina Flowers

Status 30 Desember 2026: kode retail telah dirilis ke `https://linaflowers.my.id/toko` untuk review publik. Dua produk `[UJI]` dengan harga, ukuran dan foto simulasi tampil di etalase. Katalog permintaan manual di `/` tetap aktif. Checkout, pembayaran, refund dan email transaksi belum diaktifkan untuk transaksi nyata. Dua contoh ini tidak boleh diperlakukan sebagai produk atau harga resmi.

## Yang sudah dapat ditinjau

- `/toko` menampilkan etalase, dua kartu contoh, detail dengan dan tanpa varian, pencarian, filter, serta keranjang lokal. Katalog manual di `/` tetap menjadi jalur permintaan yang berlaku.
- Halaman detail, keranjang, checkout tamu, pelacakan, pembayaran, refund, email, produksi, pengiriman dan laporan kanal telah dibuat dengan sakelar rilis. Pengujian otomatis memakai data uji dan tiruan layanan untuk sebagian alur.
- Status checkout publik dapat diperiksa di `/api/checkout-retail/status`. Nilai `false` berarti pesanan online belum dibuka.
- Produk uji tidak dapat dipilih untuk penjualan POS atau permintaan manual. Saat review selesai, operator dapat menariknya dengan skrip `scripts/retail-review-products.cjs --remove` setelah memeriksa tidak ada rujukan. Lihat [hasil verifikasi rilis](../openspec/changes/archive/2026-12-30-prepare-retail-production-review/verifikasi.md).

## Yang perlu diisi Owner sebelum pilot

1. Pilih produk yang akan dijual retail. Lengkapi kategori, deskripsi publik, foto, harga retail per pcs tiap pilihan, ketersediaan/MTO, berat dan panjang × lebar × tinggi hasil ukur per pcs. Terbitkan hanya setelah pemeriksaan data. Produk lama tidak diterbitkan otomatis.
2. Isi alamat asal dan aturan pengemasan berikut biayanya dengan angka operasional nyata. Lakukan uji kutipan pengiriman untuk alamat, titik pin, jumlah, berat dan ukuran yang berbeda.
3. Pilih dan siapkan akun Biteship untuk tarif SiCepat serta opsi instan yang benar-benar tersedia di area layanan. Ketersediaan Grab/Gojek harus diuji pada alamat nyata; jangan menjanjikan layanan yang tidak muncul pada kutipan.
4. Siapkan akun Midtrans dan kunci sandbox/produksi sesuai lingkungan. Siapkan domain pengirim Resend yang terverifikasi, alamat pengirim, kunci outbox, URL publik dan pengaturan cron. Simpan kredensial hanya di pengaturan lingkungan hosting.
5. Tetapkan operator untuk verifikasi pembayaran, pengemasan, biaya kurir aktual, resi dan tautan pelacakan manual, refund serta penanganan pengecualian. Tinjau definisi omzet dan laba resmi bila laporan akan dipakai sebagai laporan keuangan.

## Urutan pilot dan rilis

1. Cadangkan database dan periksa skema serta variabel lingkungan target. Gunakan sandbox provider dan satu produk nyata yang siap terbit untuk uji dari katalog hingga email, pembayaran, refund dan pelacakan. Periksa tampilan desktop dan ponsel.
2. Verifikasi tarif aktual, pembayaran dan webhook dengan provider; uji kegagalan, callback ganda, ongkir berubah, email tertunda, refund parsial/penuh dan resi manual. Uji printer label fisik dan pickup kurir bila dipakai.
3. Aktifkan sakelar layanan secara bertahap hanya setelah uji pilot lulus. Pantau pesanan dan anomali. Periksa `/toko`, `/`, checkout, webhook dan pelacakan pada domain produksi setelah setiap aktivasi.

Tidak perlu membuat semua produk sekaligus untuk pilot. Semua produk yang akan diterbitkan tetap memerlukan data resmi masing-masing. Harga, ukuran atau ketersediaan tidak boleh diisi dengan nilai tebakan.
