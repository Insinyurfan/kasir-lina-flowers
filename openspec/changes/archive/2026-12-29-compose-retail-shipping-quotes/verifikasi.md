## Hasil

- `node scripts/uji-quote-ongkir-retail.mjs`: lulus. Kasus meliputi data kemasan/produk tidak siap, alokasi salah, lebih dari satu paket, tujuan tidak sah, asal tanpa pin, dua mode siap, API key kosong, respons tanpa layanan, kegagalan provider parsial, serta keluaran tanpa rahasia/lokasi.
- `node scripts/uji-biteship-rates.mjs` dan `node scripts/uji-estimasi-paket.mjs`: lulus.
- `npx tsc --noEmit --incremental false`: lulus.
- `npx eslint lib/retailShippingQuote.ts lib/biteshipRateQuote.ts scripts/uji-quote-ongkir-retail.mjs`: lulus.
- `npm run build`: lulus, termasuk rute `/`, `/toko`, dan `/toko/keranjang`. Build menampilkan peringatan penelusuran Prisma/NFT dari jalur yang tidak diubah.
- `npx openspec validate compose-retail-shipping-quotes --strict` dan `git diff --check`: lulus.

Semua tes tarif memakai fetch tiruan; tidak ada permintaan jaringan ke Biteship. Modul baru belum dipanggil endpoint atau halaman. Tidak ada migrasi skema, perubahan POS/katalog publik, penetapan harga atau ukuran produk, aturan kemasan nyata, atau aktivasi checkout. API key provider dan pengisian asal/paket nyata tetap diperlukan sebelum penawaran bisa ditampilkan kepada pelanggan. Hasil kutip ulang tetap wajib sebelum tagihan.
