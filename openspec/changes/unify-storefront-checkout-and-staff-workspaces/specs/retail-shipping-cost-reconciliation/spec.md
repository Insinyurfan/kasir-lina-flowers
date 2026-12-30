## MODIFIED Requirements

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
