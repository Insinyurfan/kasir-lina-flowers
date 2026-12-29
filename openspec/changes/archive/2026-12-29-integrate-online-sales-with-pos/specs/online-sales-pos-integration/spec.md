## Purpose

Menghubungkan pelunasan retail dengan satu catatan penjualan historis yang dapat ditelusuri dan aman dari pengulangan webhook atau tindakan POS biasa.

## ADDED Requirements

### Requirement: Pelunasan retail membentuk satu penjualan

Pembayaran utama yang diverifikasi sah MUST membentuk tepat satu catatan penjualan berkanal RETAIL dan satu bukti penerimaan sebesar total order. Penjualan MUST merujuk order unik dan dibentuk secara atomik bersama perubahan status pembayaran. Order pending, gagal, kedaluwarsa, terlambat, atau anomali MUST NOT membentuk penjualan baru. Webhook atau rekonsiliasi yang diulang MUST NOT menggandakan penjualan ataupun penerimaan.

#### Scenario: Webhook lunas berulang
- **WHEN** provider melaporkan pelunasan yang sama melalui webhook dan rekonsiliasi
- **THEN** hanya satu penjualan dan satu pembayaran internal yang tercatat untuk order itu

#### Scenario: Pembayaran belum sah
- **WHEN** status provider pending, gagal, expired, atau tidak cocok dengan nominal/merchant
- **THEN** tidak ada penjualan retail yang dicatat

### Requirement: Snapshot penjualan tidak berubah mengikuti katalog

Catatan penjualan retail MUST menyimpan nama barang, varian, kuantitas pcs, harga satuan, subtotal, status MTO/estimasi, rincian bruto barang, diskon barang/ongkir, packing, ongkir dan total yang cocok dengan order pada saat lunas. Arsip atau perubahan katalog sesudah order MUST NOT mengubah nilai historis. Produk yang masih berada di order pending MUST tidak dapat dihapus secara fisik bila penghapusan akan menghalangi pencatatan penjualan.

#### Scenario: Produk diarsipkan sebelum pembayaran
- **WHEN** produk diarsipkan setelah checkout dan pembayaran kemudian terverifikasi
- **THEN** penjualan memakai snapshot order, tanpa membaca ulang harga katalog

### Requirement: Kanal dan batas operasi kasir jelas

Transaksi baru dari POS MUST berkanal POS, transaksi dari permintaan manual MUST berkanal MANUAL, dan transaksi lama tanpa bukti kanal MUST tetap tidak diklasifikasikan. Penjualan retail MUST tidak membuat pelanggan grosir, patokan harga pelanggan, tugas pengrajin, upah, piutang, atau mutasi stok secara implisit. Staf MUST dapat mengenali kode order retail pada histori/cetak, tetapi operasi edit/hapus transaksi dan pembayaran POS biasa MUST menolak penjualan retail; koreksi keuangan menggunakan alur refund/anomali retail.

#### Scenario: Owner mencoba menghapus penjualan retail lewat histori
- **WHEN** Owner memakai aksi hapus transaksi POS pada penjualan berkanal RETAIL
- **THEN** sistem menolak tindakan dan mempertahankan order, penjualan serta bukti pembayarannya

#### Scenario: Checkout retail tanpa akun pelanggan
- **WHEN** tamu membuat order dan membayar melalui provider
- **THEN** penjualan dapat ditelusuri lewat kode order tanpa membuat master Customer atau harga khusus grosir
