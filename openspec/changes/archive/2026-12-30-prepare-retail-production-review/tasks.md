## 1. Isolasi dan contoh

- [x] 1.1 Saring namespace produk simulasi dari API katalog manual/Tamu dan buktikan keluaran produk lama tidak berubah melalui uji regresi.
- [x] 1.2 Tambahkan penanda harga simulasi pada kartu/detail dan dua foto contoh; verifikasi halaman desktop/ponsel.
- [x] 1.3 Siapkan seed dua produk [UJI] yang idempoten beserta cleanup aman; verifikasi pada database terisolasi dan hasil kesiapan katalog.

## 2. Pemeriksaan rilis

- [x] 2.1 Periksa skema, jumlah data, sakelar transaksi dan cadangan database target; catat hasil tanpa kredensial.
- [x] 2.2 Jalankan validasi OpenSpec, TypeScript, lint terarah, build dan regresi browser dengan produk contoh.

## 3. Deployment dan review

- [x] 3.1 Rilis kode ke Production dengan sakelar transaksi tetap mati; verifikasi rute /, /toko dan status checkout sebelum seed.
- [x] 3.2 Terbitkan dua produk simulasi dan verifikasi API retail, katalog manual, POS serta alur kartu/detail/keranjang pada desktop dan ponsel.
- [x] 3.3 Dokumentasikan tautan review, hasil verifikasi dan cara menarik data contoh.
