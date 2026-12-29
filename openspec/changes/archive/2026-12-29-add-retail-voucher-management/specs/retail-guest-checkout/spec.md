## MODIFIED Requirements

### Requirement: Total ditinjau dan dihitung ulang sebelum pesanan

Sistem MUST menampilkan rincian subtotal barang, diskon barang, biaya packing, tarif ongkir, diskon ongkir, dan total dalam rupiah bilangan bulat aman. Pelanggan MAY memasukkan satu kode voucher; diskon nominal barang MUST dibatasi subtotal barang, diskon ongkir MUST dibatasi tarif ongkir, dan biaya packing MUST tidak dipotong oleh voucher. Pelanggan MUST memilih layanan yang tersedia untuk seluruh paket dan menyetujui total yang ditampilkan. Server MUST menghitung ulang saat pembuatan pesanan; perubahan harga, status, paket, tarif, biaya, voucher, atau kuota MUST meminta peninjauan baru tanpa menyimpan pesanan. Checkout tanpa kode tetap tanpa minimum pembelian.

#### Scenario: Data berubah setelah pratinjau
- **WHEN** harga atau tarif berubah sebelum pelanggan mengirim persetujuan
- **THEN** server menolak total lama dan mengembalikan rincian baru untuk ditinjau

#### Scenario: Layanan atau tarif belum siap
- **WHEN** layanan yang dipilih hilang, provider gagal, atau biaya packing tidak aktif
- **THEN** tidak ada total final dan tidak ada pesanan yang dibuat

#### Scenario: Voucher barang atau ongkir dibatasi komponen
- **WHEN** kode sah mempunyai nominal lebih besar dari subtotal barang atau ongkir yang dipilih
- **THEN** potongan hanya sebesar komponen terkait, tidak berpindah ke packing atau komponen lain

#### Scenario: Kode tidak tersedia saat submit
- **WHEN** kode menjadi nonaktif, lewat periode, atau kuota habis sebelum order dibuat
- **THEN** checkout meminta peninjauan ulang dan tidak menyimpan order dengan diskon lama

