## Why

Pelanggan belum dapat menyiapkan alamat dan titik tujuan retail sebelum meminta ongkir. Form tujuan perlu dibuat lebih dulu agar data yang kelak dikirim ke penyedia tarif lengkap, tanpa mengaktifkan checkout atau membuat tarif sementara.

## What Changes

- Tambahkan formulir tujuan pengiriman pada keranjang retail yang berisi nama penerima, telepon, alamat lengkap, provinsi, kota/kabupaten, kecamatan, kode pos, dan pin koordinat.
- Validasi pasangan koordinat, kode pos, telepon, serta panjang isian; tunjukkan alasan ketika belum lengkap.
- Gunakan pemilih pin yang sudah ada dengan izin lokasi perangkat hanya atas tindakan pelanggan. Data formulir hanya hidup selama halaman terbuka, tanpa dikirim atau disimpan sebagai pesanan.
- Jelaskan bahwa ongkir, checkout, dan pembayaran belum aktif. Tidak menampilkan tarif atau layanan kurir fiktif.

## Capabilities

### New Capabilities

- `retail-shipping-destination`: pengisian dan validasi tujuan retail sebelum penawaran ongkir.

### Modified Capabilities

Tidak ada.

## Impact

Komponen klien pada `/toko/keranjang`, validator data tujuan, dan pengujian. Tidak ada migrasi, perubahan API, penyimpanan PII, panggilan tarif, atau perubahan katalog manual `/`.
