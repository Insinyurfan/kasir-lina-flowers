# Kesiapan rilis retail Lina Flowers

Status 31 Desember 2026: galeri `/` mengantar pembeli ke etalase retail di `https://linaflowers.my.id/toko`. Pengajuan manual publik **baru ditutup** melalui UI dan API, terpisah dari gerbang checkout. Checkout, pembayaran, refund dan email transaksi belum diaktifkan untuk transaksi nyata, sehingga pembeli belum dapat menyelesaikan pesanan baru. Permintaan manual lama tetap dapat dilacak dan ditangani. Dua produk contoh `[UJI]` telah ditarik pada rilis sebelumnya; etalase kini memuat produk nyata yang diinisialisasi, dengan harga awal yang masih perlu ditinjau Owner.

## Yang sudah dapat ditinjau

- `/toko` menampilkan etalase produk nyata, detail dengan dan tanpa varian, pencarian, filter, serta keranjang lokal. Galeri foto di `/` tetap tersedia tanpa formulir permintaan manual baru.
- Halaman detail, keranjang, checkout tamu, pelacakan, pembayaran, refund, email, produksi, pengiriman dan laporan kanal telah dibuat dengan sakelar rilis. Pengujian otomatis memakai data uji dan tiruan layanan untuk sebagian alur.
- Status checkout dan penutupan manual publik dapat diperiksa di `/api/checkout-retail/status`. Kombinasi `enabled=false` dan `publicCutover=true` berarti produk dapat dilihat, tetapi pesanan baru belum dapat diselesaikan dan API pengajuan manual baru mengembalikan `410`.
- Produk uji telah ditarik dengan pemeriksaan rujukan. Lihat [hasil verifikasi rilis sebelumnya](../openspec/changes/unify-storefront-checkout-and-staff-workspaces/verifikasi.md) dan [verifikasi cutover](../openspec/changes/refine-lina-navigation-and-close-manual-orders/verifikasi.md).

## Yang perlu diisi Owner sebelum pilot

1. Tinjau harga awal retail per pcs tiap pilihan yang sudah diinisialisasi, serta lengkapi kategori, deskripsi publik, foto, ketersediaan/MTO, dan data paket hasil ukur atau profil yang disetujui. Harga awal berasal dari konversi harga gross dan belum merupakan persetujuan harga jual resmi.
2. Isi alamat asal dan aturan pengemasan berikut biayanya dengan angka operasional nyata. Lakukan uji kutipan pengiriman untuk alamat, titik pin, jumlah, berat dan ukuran yang berbeda.
3. Pilih dan siapkan akun Biteship untuk tarif SiCepat serta opsi instan yang benar-benar tersedia di area layanan. Ketersediaan Grab/Gojek harus diuji pada alamat nyata; jangan menjanjikan layanan yang tidak muncul pada kutipan.
4. Siapkan akun Midtrans dan kunci sandbox/produksi sesuai lingkungan. Siapkan domain pengirim Resend yang terverifikasi, alamat pengirim, kunci outbox, URL publik dan pengaturan cron. Simpan kredensial hanya di pengaturan lingkungan hosting.
5. Tetapkan operator untuk verifikasi pembayaran, pengemasan, biaya kurir aktual, resi dan tautan pelacakan manual, refund serta penanganan pengecualian. Tinjau definisi omzet dan laba resmi bila laporan akan dipakai sebagai laporan keuangan.

## Urutan pilot dan rilis

1. Cadangkan database dan periksa skema serta variabel lingkungan target. Gunakan sandbox provider dan satu produk nyata yang siap terbit untuk uji dari katalog hingga email, pembayaran, refund dan pelacakan. Periksa tampilan desktop dan ponsel.
2. Verifikasi tarif aktual, pembayaran dan webhook dengan provider; uji kegagalan, callback ganda, ongkir berubah, email tertunda, refund parsial/penuh dan resi manual. Uji printer label fisik dan pickup kurir bila dipakai.
3. Gerbang penutupan manual sudah aktif. Aktifkan sakelar checkout, pembayaran, refund, dan email yang relevan secara bertahap hanya setelah pilot lulus; jangan mengubah gerbang manual sebagai jalan pintas. Pantau pesanan dan anomali. Periksa `/toko`, `/`, checkout, webhook dan pelacakan pada domain produksi setelah setiap aktivasi.

Tidak perlu membuat semua produk sekaligus untuk pilot. Semua produk yang akan diterbitkan tetap memerlukan data resmi masing-masing. Harga, ukuran atau ketersediaan tidak boleh diisi dengan nilai tebakan.
