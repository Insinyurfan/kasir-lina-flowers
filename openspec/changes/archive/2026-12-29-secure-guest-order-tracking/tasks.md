## 1. Data dan akses

- [x] 1.1 Tambah masa berlaku bukti dan tabel resi per paket melalui migrasi aditif; uji dua kali pada PostgreSQL sementara, indeks, dan hitungan lama.
- [x] 1.2 Buat pemeriksa kode/token/masa berlaku dengan respons seragam dan batas percobaan; uji token salah, kedaluwarsa, lintas order, serta kode tanpa token.
- [x] 1.3 Buat penerbitan ulang Owner dan perbaiki retry checkout agar token yang dicabut tidak dikembalikan; uji hak akses, audit, dan rotasi.

## 2. Resi manual dan layar

- [x] 2.1 Buat API Owner untuk resi per paket setelah bayar, validasi URL HTTPS, versi, audit, dan batas indeks; uji konflik serta pesanan belum bayar.
- [x] 2.2 Buat halaman pelacakan retail tamu dan antarmuka Owner; tampilkan kode/token saat checkout berhasil, tautan aman, tanpa mengubah `/lacak` manual.

## 3. Verifikasi dan rilis aman

- [x] 3.1 Jalankan domain, API, browser 1440/390, TypeScript, lint terarah, build, serta regresi POS dan katalog manual; dokumentasikan batas email/pembayaran.
- [x] 3.2 Cadangkan dan rehearsal pada target sebelum migrasi, terapkan bila aman, sinkronkan specs, arsipkan change, kirim ke cabang dan periksa Preview.
