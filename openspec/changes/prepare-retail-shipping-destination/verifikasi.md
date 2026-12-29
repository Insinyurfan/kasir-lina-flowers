# Verifikasi tujuan pengiriman retail

- `node scripts/uji-tujuan-retail.mjs`: lulus untuk isian lengkap, kode pos bernol awal, batas panjang, telepon, titik koordinat dan data asing.
- `node scripts/uji-form-tujuan-retail.cjs`: lulus untuk render form, pesan data kosong/lengkap, perubahan pin dan koordinat manual, serta tidak ada panggilan API.
- ESLint terarah, `npx tsc --noEmit --incremental false`, `npm run build`, dan `npx openspec validate prepare-retail-shipping-destination --strict`: lulus.
- Form hanya muncul pada keranjang berisi baris setelah katalog retail siap. Isian tidak disimpan ke `localStorage`, `sessionStorage`, database, atau API; belum ada tarif, checkout, dan pembayaran.
- Katalog retail pada database aktif masih kosong. Pemeriksaan HTTP Preview akan dicatat setelah deploy; pengujian interaksi visual form dengan produk nyata masih menunggu produk retail diterbitkan.
