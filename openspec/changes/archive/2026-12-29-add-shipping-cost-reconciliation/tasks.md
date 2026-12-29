## 1. Skema dan kalkulasi

- [x] 1.1 Tambah tabel biaya per paket, audit dan persetujuan serta migrasi aditif; buktikan SQL dua kali dan data lama tetap.
- [x] 1.2 Hitung ongkir bruto, subsidi voucher, bersih pembeli, total aktual dan selisih; uji kasus promo, kurang, lebih dan perubahan versi.

## 2. Operasional dan batas akses

- [x] 2.1 Tambah API Owner untuk daftar, simpan biaya dan persetujuan dengan kunci order, versi serta audit; uji izin, idempoten dan konflik.
- [x] 2.2 Tambah tampilan biaya serta keputusan pada halaman pengiriman; uji desktop dan ponsel.
- [x] 2.3 Tolak resi bila rekonsiliasi belum lengkap atau kelebihan belum disetujui, termasuk jalur DB langsung; uji pembayaran, refund, koreksi dan privasi pelacakan tamu.

## 3. Verifikasi dan penyelesaian

- [x] 3.1 Jalankan regresi PostgreSQL, browser, TypeScript, lint, build dan validasi OpenSpec; catat hasil.
- [x] 3.2 Cadangkan dan rehearse migrasi target, terapkan bila aman, sinkronkan spesifikasi, arsipkan change dan periksa Preview dengan gate checkout tetap mati.
