## Context

Lihat `proposal.md` dan `specs/retail-shipping-destination/spec.md`. Keranjang retail memakai provider dan penyimpanan lokal tersendiri; tujuan belum ada. `LocationPinPicker` sudah dipakai pada form Owner dan dapat dipasang pada form pelanggan. Adapter tarif server belum memiliki endpoint, kemasan nyata, atau kunci penyedia.

## Goals / Non-Goals

**Goals:** Mengumpulkan tujuan secara sementara dan memvalidasinya dengan aturan yang dapat dipakai ulang ketika endpoint tarif dibangun.

**Non-Goals:** Mengirim data ke server, menyimpan alamat pelanggan, menampilkan tarif, membuat order, atau mengubah keranjang permintaan manual.

## Decisions

### 1. Form terkontrol pada halaman keranjang

Komponen tujuan dirender hanya ketika katalog berhasil dimuat dan keranjang berisi baris. State di memori komponen tidak masuk `RetailCartProvider` dan tidak ditulis ke `localStorage`/`sessionStorage`. Alternatif menyimpan draft alamat bersama keranjang ditolak karena data pribadi belum diperlukan sebelum checkout nyata.

### 2. Validator murni yang dapat dipakai server kelak

Pisahkan pembaca input tujuan dari JSX. Isian teks dipangkas, kode pos tetap string agar nol awal terjaga, telepon menerima 8–15 digit dengan tanda `+` opsional, koordinat harus berpasangan dan berada dalam rentang bumi. Form menampilkan satu atau beberapa alasan yang spesifik. Validasi klien ini untuk pengalaman mengisi; endpoint tarif kelak tetap wajib memvalidasi ulang di server.

### 3. Pin hanya sebagai titik, bukan pengganti alamat

Gunakan `LocationPinPicker` yang dimuat saat pembeli menekan tombol; ketukan/seret pin mengisi kedua koordinat. Jangan menebak provinsi, kota, kecamatan atau kode pos dari pin, dan jangan menempatkan titik semu sebagai tujuan. Alternatif reverse geocoding ditunda sampai penyedia serta aturan akurasi alamat tersedia.

## Risks / Trade-offs

- **Draft hilang setelah reload** → jelaskan bahwa isian belum tersimpan karena checkout belum aktif.
- **Alamat teks dan pin tidak cocok** → minta pembeli meninjau keduanya; belum mengirim permintaan tarif.
- **Peta pihak ketiga gagal** → input koordinat tetap tersedia.

## Migration Plan

Tidak ada migrasi. Rilis pada Preview, cek form dan keadaan katalog kosong. Rollback hanya mengembalikan kode halaman.
