# Verifikasi adapter tarif Biteship

- `node scripts/uji-biteship-rates.mjs`: lulus untuk satu paket terukur, dua payload reguler/instan, asal dan tujuan tidak siap, harga hilang, kurir asing, pickup tidak tersedia, layanan kosong, kunci hilang, HTTP gagal, JSON tidak sah, dan kegagalan fetch. Seluruh respons memakai fixture; **tidak ada permintaan jaringan atau biaya API**.
- ESLint terarah dan `npx tsc --noEmit --incremental false`: lulus.
- `npm run build`: lulus, dengan peringatan jejak NFT Prisma yang sudah ada.
- `npx openspec validate prepare-biteship-rate-quotes --strict`: lulus.

Adapter hanya menerima **satu** paket fisik yang sudah diukur. Dua paket atau data ukuran/alamat belum lengkap menghasilkan `NOT_READY` tanpa panggilan provider. Respons `NO_SERVICE` tidak diubah menjadi ongkir nol; kegagalan provider menghasilkan `UNAVAILABLE`. Hanya harga eksplisit rupiah dari layanan pickup yang diteruskan. Tracking tetap manual.

Koreksi kesiapan mode: SiCepat REG dapat memakai asal aktif berkode pos tanpa koordinat, sedangkan mode instan tetap menolak asal tanpa pin. Pin tujuan tetap diwajibkan pada kedua mode sesuai alur pengisian pelanggan. Suite adapter, ESLint terarah, TypeScript, dan OpenSpec strict lulus kembali tanpa request jaringan. Kode kurir Gojek `gojek` mengikuti [daftar Courier API Biteship](https://biteship.com/id/docs/api/couriers/overview); artikel bantuan yang menyebut `gosend` bukan sumber utama untuk kode API.

Belum ada API key Biteship, produk retail terbit, aturan kemasan terukur, endpoint checkout atau panggilan Rates API nyata. Mode reguler dan instan dirancang sebagai dua request tarif; pada paket Starter Biteship masing-masing dapat dikenai biaya per request. Harga hasil fixture bukan harga toko. Sebelum penagihan pelanggan, perlu pemeriksaan ulang asal, tujuan, paket dan penawaran nyata.
