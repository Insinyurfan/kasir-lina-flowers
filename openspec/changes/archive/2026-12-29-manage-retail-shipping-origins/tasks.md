## 1. Data dan aturan lokasi

- [x] 1.1 Tambahkan model Prisma dan SQL migrasi aditif/idempoten untuk lokasi asal tanpa seed, dengan indeks default tunggal; uji penerapan dua kali pada PostgreSQL sementara dan data lama tetap utuh.
- [x] 1.2 Tambahkan pembaca input ketat untuk nama, kontak, telepon, alamat, wilayah, kode pos, pasangan koordinat, catatan dan versi; uji data kosong, panjang berlebih, karakter tidak sah dan kolom asing.

## 2. API Owner

- [x] 2.1 Tambahkan GET/POST/PATCH Owner dengan respons no-store serta konflik versi; uji anonim/Admin/Tamu ditolak dan Owner dapat membaca/menyimpan lokasi.
- [x] 2.2 Atur perpindahan default atomik, larangan menonaktifkan default, dan log aktivitas tanpa alamat/telepon; uji dua lokasi, versi lama dan permintaan bersaing.

## 3. Antarmuka dan integrasi

- [x] 3.1 Sediakan halaman dan navigasi Owner untuk tambah, ubah, aktif/nonaktif dan pilih default tanpa data contoh; uji keadaan kosong, galat dan pengiriman formulir.
- [x] 3.2 Jalankan lint terarah, TypeScript/build, pengujian akses/regresi serta OpenSpec strict; catat hasil dan batas migrasi Supabase/penyedia tarif pada `verifikasi.md`.
- [x] 3.3 Tambahkan pemilih pin peta yang dimuat sesuai permintaan pada form Owner dan fallback input manual; uji SSR, perubahan koordinat, lint, build dan akses formulir.
