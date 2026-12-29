## Context

Phase 3.1 menyimpan aturan kemasan fisik dan menghasilkan paket berversi. Kebijakan harga packing pelanggan baru berupa rentang; tidak ada tingkat resmi atau pilihan per order/per paket. Checkout belum ada.

## Goals / Non-Goals

**Goals:** Membuat konfigurasi biaya yang dapat diisi kemudian, rumus tunggal yang dapat diuji, dan hasil berversi untuk checkout.

**Non-Goals:** Mengisi tarif contoh, menghitung ongkos bahan toko, mengubah ongkir provider, atau membuat order dan pembayaran.

## Decisions

- Satu konfigurasi aktif memuat `basis`, `maxOrderFee`, versi dan daftar tingkat dengan batas pcs atas. Tingkat pertama mulai dari 1 dan tingkat terakhir terbuka; batas berikutnya langsung mengikuti batas sebelumnya. Alternatif tingkat bebas ditolak karena dapat menghasilkan celah pada jumlah tertentu.
- Dasar `ORDER` memilih satu tingkat untuk total pcs. Dasar `PARCEL` memilih tingkat per paket dan menjumlahkannya dengan batas per order yang disahkan. Keduanya dapat dipilih Owner, sehingga pengembangan tidak menebak keputusan bisnis yang tertunda. Batas total dijaga Rp2.000–Rp10.000.
- Penyimpanan satu dokumen konfigurasi dengan versi dan pembaruan compare-and-swap memudahkan penggantian seluruh tingkat secara atomik. Pembaruan tidak mengubah snapshot order kelak. Kalkulator domain murni menerima jumlah paket dari planner yang telah memvalidasi alokasi.
- Konfigurasi awal tidak aktif dan tidak mempunyai tingkat. UI Owner meminta pilihan eksplisit dan angka nyata. Endpoint publik tidak membocorkan seluruh kebijakan; checkout kelak memakai hasil server.

## Risks / Trade-offs

- [Biaya yang diisi tidak sesuai bahan] → Owner melihat pratinjau beberapa jumlah pcs dan dapat menonaktifkan kebijakan; biaya bahan aktual tetap ledger terpisah.
- [Penghitungan per paket berubah karena rencana kemasan] → checkout harus menghitung ulang paket dan biaya sekaligus sebelum tagihan; simpan versi dan nominal saat order dibuat.
- [Konfigurasi kosong setelah migrasi] → checkout gagal tertutup dengan alasan jelas; POS dan katalog manual tidak memerlukan kebijakan ini.

## Migration Plan

Tambahkan tabel kosong secara aditif, uji pada cadangan dan database sementara, lalu terapkan setelah pemeriksaan target. Perubahan aplikasi dirilis di Preview. Rollback aplikasi aman karena tabel baru hanya dipakai retail; jangan hapus data pengaturan yang sudah diisi Owner.
