## Purpose

Menyediakan pemeriksaan ongkir retail yang dapat dipakai pelanggan setelah mengisi alamat dan pin, dengan harga barang dan dasar paket selalu diperiksa ulang oleh server.

## Requirements

### Requirement: Permintaan publik memakai data server

Sistem MUST menerima identitas pilihan, jumlah pcs, dan tujuan yang tervalidasi. Server MUST mengambil ulang publikasi, harga, ketersediaan, ukuran, asal default, serta aturan kemasan sebelum mengutip. Nilai harga, berat, ukuran, dan asal yang dikirim klien MUST NOT dipercaya. Permintaan tidak sah atau terlalu besar MUST ditolak tanpa menghubungi provider.

#### Scenario: Harga dari klien diubah
- **WHEN** permintaan membawa harga atau ukuran buatan klien
- **THEN** server menolak kolom tersebut atau mengabaikannya dan memakai nilai yang dimuat ulang

#### Scenario: Keranjang usang
- **WHEN** produk atau varian ditarik atau tidak tersedia
- **THEN** penawaran ditolak dan pelanggan diminta meninjau keranjang

### Requirement: Hasil penawaran yang aman di keranjang

Sistem MUST menampilkan layanan reguler dan instan yang dapat melayani semua paket pada checkout setelah data alamat yang diperlukan siap. Setiap pilihan MUST menampilkan satu angka biaya kirim yang dibayar pembeli, yaitu dua kali tarif kurir sah secara bawaan; tarif dasar dan tambahan MUST tersedia hanya untuk perhitungan/audit staf. Keluaran MUST memuat jumlah paket, waktu pemeriksaan, dan penanda bahwa tarif perlu dicek ulang sebelum tagihan. Data tujuan MUST tidak disimpan oleh pemeriksaan tarif. Kegagalan atau kesiapan yang kurang MUST tampil jelas tanpa ongkir nol. Keluaran MUST NOT membuka alamat asal, kunci penyedia, harga gross POS, atau respons mentah.

#### Scenario: Layanan tersedia

- **WHEN** alamat, paket, asal, dan provider siap untuk rute reguler atau instan
- **THEN** checkout menampilkan pilihan layanan dengan biaya kirim pembeli yang sah dan diperiksa ulang saat “Pay now”

#### Scenario: Provider belum dikonfigurasi

- **WHEN** kredensial tarif tidak tersedia
- **THEN** pelanggan melihat kegagalan pemeriksaan, tanpa tarif buatan atau pesanan

#### Scenario: Keranjang berubah

- **WHEN** jumlah, pilihan, harga atau tujuan berubah setelah penawaran
- **THEN** penawaran lama tidak dipakai sebagai harga berlaku dan harus diperiksa ulang

#### Scenario: Tarif kurir Rp10.000

- **WHEN** provider memberikan tarif sah Rp10.000 dan kebijakan tambahan bawaan 100% berlaku
- **THEN** pelanggan melihat satu angka biaya kirim Rp20.000 untuk pilihan itu
- **AND** perhitungan internal menyimpan tarif dasar Rp10.000 serta tambahan Rp10.000 tanpa menerapkannya dua kali

### Requirement: Biaya API tarif dibatasi

Sistem MUST membatasi jumlah pemeriksaan tarif yang mencapai penyedia per pemanggil dan secara global lintas instance. Permintaan yang melewati batas MUST ditolak sebelum panggilan provider dengan waktu coba ulang yang jelas. Identitas jaringan pemanggil MUST tidak disimpan mentah dalam catatan batas.

#### Scenario: Batas per pemanggil tercapai
- **WHEN** pemanggil mengulang pemeriksaan melebihi jatah jendela waktu
- **THEN** sistem mengembalikan penolakan sementara tanpa panggilan provider

#### Scenario: Batas global tercapai
- **WHEN** total pemeriksaan aktif melampaui jatah global meskipun IP berbeda
- **THEN** sistem menolak permintaan berikutnya sebelum biaya provider muncul
