## Why

Keranjang sudah dapat memeriksa ongkir dan biaya packing memiliki kebijakan Owner, tetapi pelanggan belum dapat meninjau total lalu membuat satu pesanan retail yang terpisah dari POS dan permintaan manual. Phase ini menyiapkan pesanan tamu yang aman dan dapat diulang sebelum pembayaran daring dihubungkan.

## What Changes

- Tambahkan peninjauan checkout tamu yang menghitung ulang harga, ketersediaan, paket, ongkir, dan biaya packing di server, meminta persetujuan bila angka berubah.
- Simpan pesanan, baris, asal/tujuan, paket dan komponen biaya sebagai snapshot terpisah dari transaksi POS; klik ulang memakai kunci idempoten.
- Lindungi pembuatan pesanan publik dengan batas akses dan sakelar rilis yang awalnya mati. Tanpa tarif nyata atau kebijakan aktif, tagihan tidak dibuat.
- Diskon pada pesanan baru bernilai nol hanya jika pelanggan tidak memakai voucher. Kode voucher dan pembayaran disambungkan pada change berikutnya sebelum checkout dibuka untuk pelanggan.

## Capabilities

### New Capabilities

- `retail-guest-checkout`: peninjauan dan pembuatan pesanan tanpa login dengan hitung ulang dan idempotensi.
- `retail-online-orders`: snapshot pesanan retail sebelum pembayaran, terpisah dari penjualan POS dan akses tracking.

### Modified Capabilities

- `retail-guest-cart`: keranjang dapat menuju checkout ketika sakelar rilis dan seluruh prasyarat siap.
- `retail-shipping-destination`: tujuan yang telah diisi dapat dipakai untuk checkout setelah pemeriksaan ulang server.

## Impact

Skema dan migrasi aditif, API publik, kalkulasi total, halaman checkout, serta keranjang. Tidak mengubah transaksi POS, permintaan manual di `/`, pelacakan guest, atau penerimaan pembayaran. Fitur publik tetap tertutup sampai tahap pembayaran, voucher, dan data resmi siap.
