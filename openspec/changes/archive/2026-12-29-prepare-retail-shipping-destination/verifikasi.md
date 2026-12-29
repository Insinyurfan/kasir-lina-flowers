# Verifikasi tujuan pengiriman retail

- `node scripts/uji-tujuan-retail.mjs`: lulus untuk isian lengkap, kode pos bernol awal, batas panjang, telepon, titik koordinat dan data asing.
- `node scripts/uji-form-tujuan-retail.cjs`: lulus untuk render form, pesan data kosong/lengkap, perubahan pin dan koordinat manual, serta tidak ada panggilan API.
- ESLint terarah, `npx tsc --noEmit --incremental false`, `npm run build`, dan `npx openspec validate prepare-retail-shipping-destination --strict`: lulus.
- Form hanya muncul pada keranjang berisi baris setelah katalog retail siap. Isian tidak disimpan ke `localStorage`, `sessionStorage`, database, atau API; belum ada tarif, checkout, dan pembayaran.
- Deployment Preview `8803f41` berstatus Ready. Melalui Vercel CLI terautentikasi, `/toko/keranjang` dan `/toko` merespons 200, sedangkan `/api/katalog-retail` merespons `[]` dengan 200.
- Katalog retail pada database aktif masih kosong. Karena form hanya muncul saat keranjang berisi produk terbit, interaksi visual form dengan produk nyata belum dapat diuji pada Preview. Uji komponen terisolasi dan build membuktikan perilaku form yang tersedia; pemeriksaan browser nyata tetap diperlukan setelah ada produk retail terbit.
