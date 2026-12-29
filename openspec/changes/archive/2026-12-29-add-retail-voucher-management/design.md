## Context

Checkout Phase 3.2 sudah mempunyai kolom diskon barang dan ongkir, tetapi hanya menerima nol. Phase 3.3 memberi akses order dan resi manual; checkout publik tetap mati. Voucher perlu menghormati idempotensi order serta perubahan harga dan ongkir.

## Goals / Non-Goals

**Goals:** Kode yang dimasukkan manual, satu voucher per checkout, diskon nominal barang atau ongkir, tanpa minimum belanja, kuota terbatas atau unlimited, dan klaim atomik yang siap dihubungkan ke pembayaran.

**Non-Goals:** Publikasi daftar promo, persentase, gratis packing, batas per pembeli, minimum promo, cashback, pengiriman kode, finalisasi pembayaran atau refund. Kode dan nominal resmi diisi staf nanti.

## Decisions

- Normalisasi kode menjadi huruf besar, angka, garis bawah atau hubung dengan panjang terbatas. Owner/Admin membuatnya dalam panel privat. Tidak ada daftar kode pada API publik; hanya kode yang diketik yang diperiksa. Alternatif menampilkan semua kode publik ditunda karena pemilik belum meminta distribusi terbuka.
- Simpan `RetailVoucher` terpisah dengan jenis `GOODS`/`SHIPPING`, nominal, quota nullable untuk unlimited, periode opsional, status, dan versi. `RetailVoucherClaim` terikat unik ke order dengan status `RESERVED`/`REDEEMED`/`RELEASED`, nominal aktual dan batas waktu peninjauan. Jumlah klaim aktif menentukan sisa kuota; jangan hanya percaya penghitung di memori. Alternatif mengurangi kuota langsung saat pratinjau ditolak karena pratinjau dapat ditinggalkan.
- Pratinjau memeriksa kelayakan tanpa reservasi, mengembalikan jenis dan nominal untuk menghitung potongan per layanan. Saat submit, server mengutip ulang dan menghitung potongan lagi. Di transaksi serializable setelah memeriksa snapshot, kunci voucher pada DB dipakai sebelum menghitung klaim aktif dan membuat order serta klaim; retry idempoten selesai sebelum reservasi. Kode habis menghasilkan 409, bukan diskon nol diam-diam.
- Klaim `RESERVED` belum dianggap diskon terpakai secara finansial. Pelunasan terverifikasi pada Phase 4.1 mengubahnya sekali menjadi `REDEEMED`; kegagalan/kedaluwarsa definitif melepaskan ke `RELEASED` setelah pemeriksaan status provider. Jangan melepaskan klaim hanya karena waktu lokal lewat: notifikasi pembayaran dapat terlambat. Klaim yang tertahan terlalu lama harus terlihat untuk rekonsiliasi. Alternatif TTL yang otomatis membebaskan kuota ditolak karena dapat membuat dua pembayaran pada hak terakhir.
- Snapshot promo disimpan pada order dan klaim. Mengubah voucher tidak mengubah order lama. Kuota yang dipakai promo refundable ditentukan pada change refund; default aman adalah tidak melepaskan `REDEEMED` tanpa keputusan refund eksplisit.

## Risks / Trade-offs

- [Kuota tertahan oleh order tidak dibayar] → Phase 4.1 wajib menutup percobaan secara definitif dan merilis klaim; panel menampilkan klaim tertahan.
- [Promo berubah sesudah preview] → submit meminta pratinjau ulang, tidak membuat diskon terselubung.
- [Satu hak terakhir pada dua instance] → kunci database dan indeks unik memastikan satu pemenang; uji dua proses paralel.

## Migration Plan

Tambah tabel kosong serta kolom snapshot voucher nullable setelah cadangan dan rehearsal dua kali. Terapkan aplikasi di Preview dengan checkout gate tetap mati. Jangan aktifkan kode nyata sampai pembayaran, pelepasan klaim dan refund diuji. Rollback aplikasi tidak menghapus klaim atau diskon historis.
