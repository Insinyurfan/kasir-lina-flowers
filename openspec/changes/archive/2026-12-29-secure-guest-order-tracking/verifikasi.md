# Verifikasi pelacakan retail tamu dan resi manual

Tanggal: 2026-12-29. Cabang: `codex/phase-0-3-histori`.

- `npx prisma validate`, `npx prisma generate`, `npx tsc --noEmit --incremental false`, `npm run build`, ESLint terarah, dan `npx openspec validate secure-guest-order-tracking --strict`: lulus.
- `node scripts/uji-integrasi-akses.cjs --browser`: lulus pada PostgreSQL sementara dan Chrome lokal. Sebanyak 733 pemeriksaan status serta 108 operasi berhasil. Bukti sah/salah/kedaluwarsa/lintas pesanan, batas percobaan, rotasi Owner, retry checkout setelah rotasi, URL HTTPS, resi per paket dan versi konflik diuji. Penjualan POS tetap tidak berubah.
- Browser memeriksa halaman pelacakan retail pada lebar 1440 dan 390 piksel, kegagalan akses, tautan kurir tanpa membawa token di URL/penyimpanan browser, serta halaman Owner untuk mencatat resi dan menerbitkan ulang kunci. Regresi katalog manual, POS, histori, dan pengaturan Owner tetap lulus. Data order/resi pada browser adalah fixture sintetis.
- Migrasi SQL aditif dijalankan dua kali pada salinan `public` dari cadangan baru. Setelah rehearsal lulus, migrasi diterapkan pada Supabase aktif. `OnlineOrderShipment` kosong dan `OnlineOrder` tetap kosong. Jumlah Product/Transaction/TransactionItem/User tetap `78|269|1125|4`.
- Cadangan sebelum migrasi: `C:\Users\USER\AppData\Local\Temp\lina-tracking-before-live-1UBMDR\before-b50e33b2-d098-4626-bf70-6a50d6b33635.dump`; SHA-256 `97c28b3d2415c3c7910308f91d112edc4ba9e519fe6fbe1883beddd9a7533620`.

Bukti awal ditampilkan pada respons checkout untuk disimpan pembeli; penerbitan ulang oleh Owner memerlukan verifikasi identitas pembeli melalui kanal toko. Email otomatis, pembayaran, voucher, dan pembelian online resmi belum diaktifkan. Tautan lacak diisi manual oleh Owner, bukan hasil Tracking API atau jaminan pembaruan otomatis. Domain produksi belum dirilis dalam change ini.
