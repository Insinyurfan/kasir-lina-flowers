## Context

Order tamu, bukti akses, tagihan terkunci dan klaim voucher sudah tersedia. Checkout publik mati. Tidak ada akun atau kredensial Midtrans pada proyek; implementasi diuji dengan adapter tiruan dan tetap bergate. Midtrans menyatakan Snap dapat belum muncul di Get Status sebelum pembeli memilih metode, webhook dapat berulang/terlambat, dan keberhasilan perlu status transaksi serta risiko yang sah. Lihat [integrasi Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide), [notifikasi](https://docs.midtrans.com/reference/handle-notifications), dan [siklus status](https://docs.midtrans.com/docs/transaction-status-cycle).

## Goals / Non-Goals

**Goals:** Kontrak pembayaran yang idempoten, verifikasi server, rekonsiliasi, snapshot provider, efek tepat satu kali pada status order dan voucher.

**Non-Goals:** Refund, pencatatan Transaction POS, ongkir tambahan, email, akun pelanggan, aktivasi live atau metode pembayaran manual.

## Decisions

- Tambah `RetailPaymentAttempt` dengan referensi provider unik, status, nominal, lingkungan, waktu, URL resmi dan status sinkronisasi; tambahkan `RetailPaymentEvent` dan audit anomali yang tidak memuat payload sensitif. Phase ini membuat paling banyak satu percobaan utama per order. Percobaan lain memerlukan versi tagihan baru pada change berikutnya. Alternatif menyimpan token pada order ditolak karena gagal membedakan retry dan callback terlambat.
- Buat referensi dan baris `CREATING` sebelum jaringan, lalu panggil Snap tanpa transaksi DB terbuka. Jika panggilan ambigu, jangan memulai tagihan baru; periksa status/referensi dahulu. Bila perlu buat percobaan baru, tutup yang lama setelah verifikasi definitif. Alternatif memanggil provider di dalam transaksi ditolak karena lock dan timeout.
- Gunakan redirect resmi Snap untuk tamu yang dibuktikan melalui POST kode+kunci, tanpa token pada URL lokal. Server key hanya di server. Sandbox adalah default eksplisit; production memerlukan konfigurasi terpisah dan gate tetap mati sampai disetujui.
- Verifikasi SHA-512 notifikasi dengan perbandingan konstan, lalu GET Status resmi untuk keputusan finansial. Periksa merchant ID, referensi, `gross_amount`, IDR, status `settlement`/`capture`, risiko `accept` bila field tersedia, dan lingkungan. Unknown/404 Snap awal tidak berarti gagal. Data raw provider tidak disimpan. Alternatif mengandalkan redirect atau notifikasi saja ditolak.
- Gunakan transaksi serializable dan kunci baris order/attempt untuk transisi tepat sekali. Status sukses tidak diturunkan oleh event pending/expire. Reversal dan keberhasilan kedua ditandai anomali serta ditahan dari pemenuhan; keputusan refund ada di change berikutnya.
- Klaim `RESERVED` menjadi `REDEEMED` saat pelunasan sah; hanya kegagalan definitif untuk order yang belum lunas melepasnya. Masa `reservedUntil` sendiri tidak melepas kuota. Order gagal definitif ditutup, dan pembeli memulai checkout baru dengan harga, ongkir, voucher serta persetujuan terbaru; ini menjaga klaim unik per order yang ada.

## Risks / Trade-offs

- [Jaringan putus setelah Snap membuat token] → referensi persisten dan rekonsiliasi sebelum retry.
- [Dua webhook bersamaan] → keunikan referensi, transaksi terkunci, serta idempotensi event.
- [Reversal setelah settlement] → tahan pemenuhan dan tampilkan anomali; jangan hapus bukti dana.
- [Belum ada kredensial sandbox] → adapter tiruan dan gate mati; tidak mengklaim uji dengan dana atau akun nyata.

## Migration Plan

Cadangkan Supabase aktif, jalankan SQL aditif dua kali pada salinan `public`, lalu terapkan hanya jika hitungan dan skema sesuai. Deploy Preview dengan gate pembayaran serta checkout mati. Rollback aplikasi tidak menghapus riwayat pembayaran; webhook valid yang telanjur masuk tetap harus direkonsiliasi.
