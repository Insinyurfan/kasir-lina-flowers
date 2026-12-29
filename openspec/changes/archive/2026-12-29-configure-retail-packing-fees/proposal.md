## Why

Checkout retail belum dapat membentuk tagihan karena biaya packing baru disepakati sebagai rentang Rp2.000–Rp10.000, tanpa tingkat jumlah dan dasar per order/per paket yang ditetapkan. Owner perlu mengesahkan dan mengisi kebijakan itu di aplikasi sebelum biaya ditagih.

## What Changes

- Sediakan pengaturan Owner untuk memilih dasar biaya, tingkat jumlah pcs, batas per order, dan status aktif, tanpa angka awal buatan.
- Hitung biaya dari konfigurasi aktif secara deterministik dan berversi; hasil belum siap bila tidak ada kebijakan sah.
- Pisahkan biaya packing yang dibayar pelanggan dari berat kemasan, ongkir kurir, dan biaya bahan internal.

## Capabilities

### New Capabilities

- `retail-packing-fees`: kebijakan biaya packing retail yang dipilih Owner dan perhitungan aman untuk checkout.

### Modified Capabilities

Tidak ada.

## Impact

Skema dan migrasi aditif, API dan halaman Owner, kalkulator domain, serta kontrak biaya untuk checkout Phase 3.2. Belum membuat order atau menerima pembayaran, dan tidak mengubah POS maupun katalog permintaan manual.
