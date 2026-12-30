## ADDED Requirements

### Requirement: Checkout terpandu dengan ringkasan tetap terlihat

Checkout MUST menampilkan header dengan latar visual bertema Lina Flowers, logo toko di kiri dan akses keranjang di kanan; formulir kontak/alamat pengiriman berada di sisi utama, sedangkan ringkasan foto, nama, varian, jumlah, harga per pcs, subtotal, kode voucher, potongan, biaya packing, biaya kirim, dan total berada di sisi ringkasan pada layar lebar. Pada ponsel seluruh bagian MUST tetap terbaca dan dapat dioperasikan. Negara/wilayah MUST dibatasi Indonesia; apartemen/suite dan simpan informasi adalah opsional. Metode pengiriman MUST baru tersedia setelah data tujuan untuk metode itu sah. Bagian pembayaran MUST menjelaskan bahwa pembayaran diproses Midtrans dan hanya menampilkan metode yang benar-benar diaktifkan. Pembeli MUST dapat memilih billing address sama dengan pengiriman atau berbeda dan mengisi alamat berbeda sebelum “Pay now” tersedia.

#### Scenario: Data kontak belum lengkap

- **WHEN** email, nama, alamat, provinsi, kota, kode pos atau telepon wajib belum sah
- **THEN** metode pengiriman dan “Pay now” belum dapat dikonfirmasi serta kolom bermasalah diberi alasan

#### Scenario: Billing berbeda

- **WHEN** pembeli memilih alamat penagihan berbeda
- **THEN** formulir billing tambahan muncul dan total tidak dapat dibayar sampai alamat itu sah

#### Scenario: Layar desktop dan ponsel

- **WHEN** pembeli berpindah dari layar lebar ke ponsel
- **THEN** ringkasan belanja dan semua langkah tetap tersedia tanpa mengubah isi keranjang atau data yang telah diisi

### Requirement: Biaya kirim pembeli dihitung dari tarif sah

Biaya kirim yang ditagih MUST berasal dari tarif kurir yang sah untuk paket dan rute terpilih ditambah 100% dari tarif itu secara bawaan, dengan kebijakan berversi yang hanya dapat diubah Owner. Pelanggan MUST melihat satu angka biaya kirim final untuk layanan terpilih, sedangkan sistem MUST menyimpan tarif dasar, tambahan, dan versi kebijakan secara terpisah. Diskon ongkir MUST diterapkan pada biaya kirim pembeli sesuai batas voucher, bukan mengubah tarif dasar kurir. Tarif yang gagal, nol tidak sah, atau sudah usang MUST NOT menghasilkan tagihan atau pembayaran.

#### Scenario: Tarif baru sebelum bayar

- **WHEN** tarif kurir berubah dari nilai yang telah ditinjau pembeli
- **THEN** biaya kirim dan total baru ditampilkan untuk persetujuan ulang sebelum pesanan atau tagihan dibuat

#### Scenario: Voucher ongkir

- **WHEN** voucher ongkir sah diterapkan
- **THEN** potongan dibatasi biaya kirim pembeli dan tarif kurir dasar tetap tersimpan utuh untuk rekonsiliasi

#### Scenario: Tidak ada tarif kurir

- **WHEN** penyedia gagal atau paket/asal belum siap
- **THEN** checkout tidak menganggap tambahan 100% sebagai pengganti tarif dan tidak membuka “Pay now”
