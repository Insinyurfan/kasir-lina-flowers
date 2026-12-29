## Why

Checkout retail kelak perlu menampilkan tarif SiCepat dan kurir instan setelah alamat serta pin diisi. Katalog masih kosong dan belum ada rencana kemasan terukur, sehingga tarif tidak boleh dibuat-buat atau dipanggil berulang dengan data tidak siap.

## What Changes

- Tambahkan adapter server Biteship Rates API yang hanya menerima satu paket fisik terukur, nilai barang, asal aktif dan tujuan lengkap.
- Batasi keluaran ke layanan SiCepat, Grab, dan Gojek yang valid; bedakan tidak siap, tidak ada layanan, dan kegagalan provider.
- Uji dengan respons tiruan tanpa API key nyata atau request berbayar. Tracking tetap manual dan tidak memakai Tracking API.

## Capabilities

### New Capabilities

- `retail-shipping-rate-adapter`: validasi input tarif dan normalisasi penawaran kurir dari Rates API tanpa membuka kunci atau data asal ke publik.

### Modified Capabilities

Tidak ada.

## Impact

Pustaka server dan pengujian. Belum ada endpoint checkout, order kurir, penagihan, atau panggilan Rates API nyata. Asal Owner dan estimasi paket yang sudah ada menjadi prasyarat.
