## Context

Lihat `proposal.md` dan `specs/retail-shipping-origins/spec.md`. Tidak ada master asal saat ini. Alamat toko lama pada `StoreSetting` dipakai nota dan tidak cocok untuk dua titik pickup. API internal memakai `requireRole` dan katalog publik hanya mengirim data produk terbit.

## Goals / Non-Goals

**Goals:** Penyimpanan asal khusus retail yang privat, dapat dikelola Owner, dan siap dipilih oleh layanan tarif pada tahap berikutnya.

**Non-Goals:** Membuat order kurir, pickup nyata, memilih provider, mengisi alamat untuk Owner, mengubah alamat pada nota lama, atau menampilkan alamat asal ke pembeli.

## Decisions

### 1. Tabel asal terpisah dan migrasi aditif

Gunakan `RetailShippingOrigin` dengan nama, kontak, telepon, alamat, provinsi/kota/kecamatan, kode pos, pasangan koordinat opsional, catatan, `active`, `isDefault`, `version`, serta timestamp. Koordinat asal dibutuhkan oleh kurir instan; lokasi tanpa koordinat tetap dapat disimpan untuk penyiapan layanan reguler, tetapi tidak boleh dianggap siap untuk tarif instan. Jangan mengambil alamat dari `StoreSetting` karena alamat nota dan alamat pickup punya tujuan berbeda. Tidak ada seed, sehingga kondisi awal kosong dan checkout tidak boleh menganggap ongkir nol.

### 2. Default tunggal pada database

Indeks unik parsial untuk `isDefault=true` mencegah dua default bahkan bila dua request bersamaan. Perubahan default dilakukan dalam transaksi dengan advisory lock khusus asal pengiriman; nonaktifkan default ditolak. Alternatif hanya memeriksa di UI ditolak karena request paralel dapat menembusnya.

### 3. API dan audit privat

API `GET/POST/PATCH /api/asal-pengiriman-retail` memakai `requireRole(Owner)` sebelum query, `Cache-Control: private, no-store`, allowlist input, batas panjang, validasi nomor telepon/kode pos, pasangan koordinat dan versi. Audit menyimpan ID, status dan versi saja; rincian alamat, nama kontak, telepon dan koordinat tidak ditulis ke activity log umum. Halaman Owner menampilkan formulir dan keadaan kosong tanpa alamat contoh. Alternatif memakai API pengaturan umum ditolak karena API itu juga dibaca katalog publik dan halaman lama.

## Risks / Trade-offs

- **Alamat pribadi bocor lewat log atau respons publik** → API terpisah Owner saja, audit ringkas, uji matriks akses.
- **Perubahan default bersaing** → transaksi dan indeks unik parsial; uji dua mutasi dan versi lama.
- **Provider nanti meminta ID area** → tambahkan identitas area provider setelah akun tersedia; wilayah teks dan kode pos saja tidak dianggap cukup untuk semua tarif. Koordinat asal diisi Owner dan diverifikasi terhadap lokasi fisik sebelum kurir instan diaktifkan.

## Migration Plan

Bangun dan uji SQL idempoten pada PostgreSQL sementara dengan data lama tetap utuh. Backup serta pemeriksaan skema aktif dilakukan sebelum penerapan Supabase setelah Owner menyetujui migrasi baru. Deploy aplikasi dengan tabel kosong; tidak ada lokasi atau tarif yang diaktifkan otomatis.

### Pemilih pin setelah fondasi asal terpasang

Form Owner memakai komponen peta klien yang dimuat hanya setelah tombol pemilih pin ditekan. OpenFreeMap menyediakan tile publik tanpa key dan MapLibre menampilkan atribusi. Klik peta atau izin geolokasi perangkat mengisi pasangan koordinat; input angka tetap tersedia agar tidak bergantung pada tile, WebGL, atau geolokasi. Peta tidak menebak alamat, kecamatan, maupun kode pos. Komponen dapat dipakai ulang pada tujuan checkout, tetapi perubahan ini belum membuka checkout.
