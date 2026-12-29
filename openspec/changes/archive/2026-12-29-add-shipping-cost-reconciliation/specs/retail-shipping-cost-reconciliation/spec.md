## Purpose

Memisahkan penawaran ongkir checkout dari tagihan kurir nyata, sehingga selisih setiap pesanan dan keputusan operasional dapat ditelusuri tanpa mengubah tagihan pembeli.

## ADDED Requirements

### Requirement: Ongkir aktual dicatat per paket dengan histori perubahan

Sistem MUST mengizinkan hanya staf berwenang mencatat nominal ongkir aktual dan rujukan tagihan per paket pada pesanan lunas tanpa penahanan. Nomor paket MUST mengikuti snapshot pesanan; masukan MUST nonnegatif dan berversi. Setiap perubahan MUST mempunyai pelaku dan waktu, serta MUST tidak mengubah harga order, pembayaran, atau biaya promo.

#### Scenario: Catatan pertama dan koreksi
- **WHEN** Owner menyimpan ongkir aktual satu paket dan kemudian mengoreksi nominal dengan versi terbaru
- **THEN** nilai aktif diperbarui dan kedua tindakan tercatat untuk audit

#### Scenario: Pembayaran belum sah atau versi usang
- **WHEN** pencatatan diajukan pada order belum lunas, ditahan, atau dengan versi usang
- **THEN** sistem menolak tanpa mengubah catatan

### Requirement: Selisih dihitung dari snapshot dan disetujui sebelum resi

Sistem MUST menampilkan ongkir kutipan bruto, diskon ongkir, beban bersih pembeli, total aktual, dan selisih aktual terhadap kutipan bruto secara terpisah. Semua paket MUST memiliki biaya aktual sebelum rekonsiliasi lengkap. Kelebihan terhadap kutipan bruto dengan toleransi awal Rp0 MUST memerlukan alasan dan persetujuan Owner. Persetujuan MUST batal saat biaya berubah. Tanpa rekonsiliasi lengkap atau persetujuan yang masih berlaku, resi MUST ditolak. Sistem MUST NOT membuat tagihan tambahan atau mengubah penjualan retail otomatis.

#### Scenario: Kurir menagih lebih dari kutipan
- **WHEN** total biaya aktual melebihi kutipan bruto dan Owner belum menyetujui selisih
- **THEN** rekonsiliasi menampilkan kelebihan dan pencatatan resi ditolak

#### Scenario: Voucher ongkir dan biaya kurir tetap
- **WHEN** voucher menurunkan ongkir yang dibayar pembeli tetapi biaya aktual tidak melebihi kutipan bruto
- **THEN** subsidi promo tampil terpisah dan persetujuan kelebihan tidak diperlukan

#### Scenario: Biaya berubah setelah persetujuan
- **WHEN** biaya paket dikoreksi setelah persetujuan Owner tetapi sebelum pengiriman
- **THEN** persetujuan sebelumnya tidak berlaku dan keputusan ulang diperlukan bila masih melebihi kutipan

### Requirement: Biaya internal hanya tersedia untuk staf

Nominal biaya aktual, rujukan tagihan dan alasan keputusan MUST hanya tersedia bagi staf berwenang. Halaman pelacakan tamu MUST tetap menampilkan ongkir yang dibayar sesuai snapshot pesanan dan informasi resi, tanpa biaya internal.

#### Scenario: Pembeli membuka pelacakan sah
- **WHEN** tamu mengakses pesanan dengan bukti aktif
- **THEN** rincian biaya internal dan keputusan Owner tidak disertakan
