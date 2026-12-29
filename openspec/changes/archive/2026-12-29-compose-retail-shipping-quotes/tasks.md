## 1. Kontrak dan penghubung

- [x] 1.1 Tambahkan tipe hasil penawaran yang hanya berisi status per mode, versi paket, waktu cek, dan tanda kutip ulang; verifikasi dengan TypeScript.
- [x] 1.2 Hubungkan kalkulator paket dengan pemeriksaan kesiapan rute per mode; uji tidak ada panggilan provider saat paket/rute belum siap dan hanya mode siap yang dipanggil.
- [x] 1.3 Kembalikan hasil `READY`, `NO_SERVICE`, `UNAVAILABLE`, dan `NOT_READY` per mode tanpa rahasia atau tarif buatan; uji respons tiruan dan kegagalan terisolasi.

## 2. Verifikasi

- [x] 2.1 Jalankan tes domain, lint terarah, TypeScript/build, dan OpenSpec strict; catat hasil dan batas integrasi pada `verifikasi.md`.
- [x] 2.2 Pastikan katalog publik, skema database, checkout, dan POS tidak berubah; periksa diff sebelum menutup change.
