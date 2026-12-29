# Verifikasi dasar estimasi paket retail

Kalkulator `lib/shippingPackage.ts` menerima baris produk/varian dengan ukuran efektif per pcs dan rencana alokasi satu atau beberapa paket yang telah diukur. Hasil `READY` memuat berat isi, berat kemasan, berat fisik, volume luar dan versi rencana per paket. Hasil `NOT_READY` hanya memuat alasan; tidak mempunyai rincian paket siap kutip. Faktor berat volumetrik, pembulatan kurir, ongkir dan biaya packing pelanggan belum dihitung.

## Hasil

- `node scripts/uji-estimasi-paket.mjs`: lulus untuk satu/dua paket, override varian, 7.200 pcs sah, ukuran kosong, jumlah pecahan/nol, identitas dan alokasi ganda/asing/kurang/lebih, versi hilang, ukuran tidak sah dan batas numerik.
- `tests/shippingPackage.type-test.ts`: `tsc` membuktikan rincian paket tidak dapat dibaca dari hasil `NOT_READY` tanpa pemeriksaan status.
- ESLint terarah untuk modul dan tes: lulus. `npx tsc --noEmit --incremental false`: lulus. `npm run build`: lulus dengan peringatan jejak NFT Prisma yang sudah ada.
- `npx openspec validate add-shipping-package-estimation --strict`: lulus.
- `node scripts/uji-akses.cjs`: lulus, termasuk 94 operasi API dan 284 penolakan tanpa akses bisnis. Uji model keranjang retail tetap lulus.
- Diff hanya menambah modul, tes dan dokumen; tidak mengubah skema, endpoint, katalog publik, POS atau penyimpanan keranjang manual.

## Batas penggunaan

Modul belum dipanggil oleh checkout atau API publik. Produk retail nyata dan rencana kemasan terukur belum tersedia; tes memakai fixture sintetis tanpa menulis ke database toko. Aturan kemasan yang tersimpan, pilihan asal, tarif layanan SiCepat, serta biaya packing pelanggan memerlukan pekerjaan berikutnya. Tidak ada klaim bahwa angka dari fixture merupakan ukuran atau tarif toko.
