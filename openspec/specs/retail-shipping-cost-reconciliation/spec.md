## Purpose

Memisahkan penawaran ongkir checkout dari tagihan kurir nyata, sehingga selisih setiap pesanan dan keputusan operasional dapat ditelusuri tanpa mengubah tagihan pembeli.

## Requirements

### Requirement: Ongkir aktual dicatat per paket dengan histori perubahan

Sistem MUST mengizinkan hanya staf berwenang mencatat nominal ongkir aktual dan rujukan tagihan per paket pada pesanan lunas tanpa penahanan. Nomor paket MUST mengikuti snapshot pesanan; masukan MUST nonnegatif dan berversi. Setiap perubahan MUST mempunyai pelaku dan waktu, serta MUST tidak mengubah harga order, pembayaran, atau biaya promo.

#### Scenario: Catatan pertama dan koreksi
- **WHEN** Owner menyimpan ongkir aktual satu paket dan kemudian mengoreksi nominal dengan versi terbaru
- **THEN** nilai aktif diperbarui dan kedua tindakan tercatat untuk audit

#### Scenario: Pembayaran belum sah atau versi usang
- **WHEN** pencatatan diajukan pada order belum lunas, ditahan, atau dengan versi usang
- **THEN** sistem menolak tanpa mengubah catatan

### Requirement: Selisih dihitung dari snapshot dan disetujui sebelum resi

Sistem MUST menampilkan tarif kurir dasar yang dikutip, tambahan biaya kirim, biaya kirim bruto pembeli, diskon ongkir, beban bersih pembeli, total biaya kurir aktual, dan selisih aktual terhadap tarif kurir dasar secara terpisah bagi staf. Semua paket MUST memiliki biaya aktual sebelum rekonsiliasi lengkap. Biaya aktual yang melampaui tarif kurir dasar dengan toleransi awal Rp0 MUST memerlukan alasan dan persetujuan Owner; tambahan 100% yang ditagih ke pelanggan MUST tidak otomatis dianggap persetujuan untuk membayar kelebihan kurir. Persetujuan MUST batal saat biaya berubah. Tanpa rekonsiliasi lengkap atau persetujuan yang masih berlaku, resi MUST ditolak. Sistem MUST NOT membuat tagihan tambahan atau mengubah penjualan retail otomatis.

#### Scenario: Kurir menagih lebih dari kutipan

- **WHEN** total biaya aktual melebihi tarif kurir dasar yang dikutip dan Owner belum menyetujui selisih
- **THEN** rekonsiliasi menampilkan kelebihan dan pencatatan resi ditolak meskipun biaya kirim pembeli lebih tinggi

#### Scenario: Voucher ongkir dan biaya kurir tetap

- **WHEN** voucher menurunkan biaya kirim yang dibayar pembeli tetapi biaya aktual tidak melebihi tarif kurir dasar
- **THEN** subsidi promo dan tambahan biaya kirim tampil terpisah tanpa persetujuan kelebihan kurir

#### Scenario: Biaya berubah setelah persetujuan

- **WHEN** biaya paket dikoreksi setelah persetujuan Owner tetapi sebelum pengiriman
- **THEN** persetujuan sebelumnya tidak berlaku dan keputusan ulang diperlukan bila masih melebihi tarif kurir dasar

### Requirement: Biaya internal hanya tersedia untuk staf

Nominal biaya aktual, rujukan tagihan dan alasan keputusan MUST hanya tersedia bagi staf berwenang. Halaman pelacakan tamu MUST tetap menampilkan ongkir yang dibayar sesuai snapshot pesanan dan informasi resi, tanpa biaya internal.

#### Scenario: Pembeli membuka pelacakan sah
- **WHEN** tamu mengakses pesanan dengan bukti aktif
- **THEN** rincian biaya internal dan keputusan Owner tidak disertakan
