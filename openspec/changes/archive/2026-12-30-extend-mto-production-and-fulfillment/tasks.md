## 1. Data dan aturan

- [x] 1.1 Tambah skema progres item, peristiwa, paket dan transisi dengan migrasi aditif; uji SQL dua kali serta histori lama.
- [x] 1.2 Hitung kebutuhan pcs, kesiapan QC, paket dan ringkasan pemenuhan dari snapshot; uji parsial, banyak paket dan status manual.

## 2. Operasi staf

- [x] 2.1 Tambah API Owner/Admin untuk jumlah disiapkan dan QC dengan versi, alasan, refund hold dan audit; uji batas jumlah serta konflik.
- [x] 2.2 Tambah API kemasan dan pickup manual dengan ukuran fisik, urutan status, izin dan audit; uji gagal pickup, retur serta aksi ganda.
- [x] 2.3 Tambah antrean, rekap pcs, formulir QC, pengemasan, label, dan status pickup pada halaman staf; uji desktop/ponsel.
- [x] 2.4 Tegakkan kesiapan QC dan semua paket dikemas sebelum resi pada API dan DB; uji tanpa mengganggu resi/rekonsiliasi lama.
- [x] 2.5 Tampilkan status manual terbatas pada pelacakan tamu; uji bukti akses, pembayaran pending dan privasi biaya/catatan internal.

## 3. Verifikasi dan rilis terbatas

- [x] 3.1 Jalankan regresi PostgreSQL dan browser, Prisma, TypeScript, lint, build dan OpenSpec; catat bukti.
- [x] 3.2 Cadangkan dan rehearse target, terapkan migrasi bila aman, sinkronkan spec, arsipkan, push cabang, dan periksa Preview dengan gate checkout tetap mati.
