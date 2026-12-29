## Context

Keranjang tamu, validasi katalog retail, penawaran ongkir multi paket, dan kebijakan biaya packing telah tersedia. Belum ada produk retail terbit, asal aktif, tarif provider, kebijakan biaya aktif, metode pembayaran daring, atau penyimpanan order online. POS dan OrderRequest manual mempunyai histori sendiri.

## Goals / Non-Goals

**Goals:** Kontrak total tunggal, snapshot order yang tidak tergantung katalog setelah dibuat, idempotensi, dan UI peninjauan dengan sakelar rilis awal mati.

**Non-Goals:** Menagih uang, mengirim email, menampilkan detail order kepada tamu, memakai voucher, memulai produksi, atau menulis Transaction POS. Voucher dan pembayaran disambungkan sebelum sakelar rilis dinyalakan.

## Decisions

- Tambah model order, baris, dan riwayat status terpisah. Simpan identitas barang, harga, MTO, paket, asal/tujuan, layanan dan rincian tagihan sebagai snapshot. Alternatif memakai Transaction/OrderRequest ditolak karena order menunggu bayar bukan penjualan dan jalur lama mempunyai izin serta semantik berbeda.
- Gunakan idempotency key acak dari klien, simpan HMAC key dan hash payload ternormalisasi. Retry identik mengembalikan order yang sama tanpa kutip ulang; isi berbeda menghasilkan 409. Token akses tamu dibuat dari secret dan key untuk pengembalian retry, hanya hash token disimpan. Alternatif menyimpan key dan token mentah ditolak.
- Baca ulang produk, asal dan kebijakan dalam snapshot server; quote provider dilakukan di luar transaksi baca; sebelum insert, cek ulang versi penting dalam transaksi. Tarif hanya dipakai jika layanan yang sama tersedia pada semua paket. Selisih total yang disetujui atau snapshot yang berubah menghasilkan 409 dengan kebutuhan tinjau ulang, bukan koreksi diam-diam.
- Pisahkan pratinjau dan pembuatan order. Pratinjau dapat dipakai tanpa menyimpan alamat; pembuatan menyimpan kontak/tujuan setelah persetujuan. Layanan hasil quote tidak punya masa berlaku buatan sehingga selalu dikutip ulang saat submit.
- Sakelar rilis server awal mati; kedua endpoint serta UI menolak pembuatan order saat mati. Pembayaran dan voucher harus selesai sebelum sakelar dihidupkan. Alternatif menampilkan tombol beli yang hanya menghasilkan nomor order tanpa cara bayar ditolak karena menyesatkan.
- Total memakai bilangan bulat IDR dan batas overflow. Diskon barang/ongkir disimpan nol jika tidak ada voucher; kode voucher belum diterima. Nilai nol tersebut mencerminkan tidak ada promo, bukan tarif ongkir atau packing yang tidak tersedia.

## Risks / Trade-offs

- [Provider berubah setelah pratinjau] → server meminta tarif ulang dan persetujuan total baru sebelum insert.
- [Klik ulang atau dua instance] → indeks unik HMAC key dan konflik payload membatasi satu order; uji dua permintaan bersamaan.
- [Data pribadi order bocor] → tidak ada GET publik berdasarkan kode, token hanya keluar pada submit/retry yang sah, audit tidak menyimpan alamat.
- [Phase pembayaran belum siap] → sakelar server dan UI menutup checkout; uji dengan provider tiruan pada lingkungan terisolasi.

## Migration Plan

Tambah tabel kosong setelah cadangan dan rehearsal pada salinan. Rilis aplikasi di Preview dengan sakelar mati. Setelah voucher, pembayaran sandbox, pengiriman token akses, data Owner dan pemeriksaan domain siap, sakelar dapat dipertimbangkan untuk rilis. Rollback aplikasi mempertahankan tabel order yang mungkin sudah berisi data uji; jangan hapus order tanpa inventaris.
