## Context

`OnlineOrder` sudah menyimpan ongkir bruto, diskon ongkir, paket, dan status pembayaran. Resi manual saat ini hanya memeriksa pembayaran dan refund. Baca proposal.md dan delta spec untuk perilaku baru.

## Goals / Non-Goals

**Goals:** Catatan ongkir aktual terpisah, keputusan Owner dapat diaudit, dan resi hanya pada order yang siap secara finansial.

**Non-Goals:** Tidak memanggil API kurir, menjadwalkan pickup, mengubah total order, atau otomatis menagih selisih kepada pembeli. Toleransi lebih dari nol menunggu kebijakan resmi.

## Decisions

- Simpan satu baris biaya per paket dengan versi dan tabel audit append-only. Kunci baris OnlineOrder dalam transaksi untuk mengurutkan koreksi, persetujuan, dan resi.
- Simpan fingerprint/hash rekonsiliasi saat Owner menyetujui kelebihan. Hitung ulang dari snapshot order dan biaya paket untuk mendeteksi perubahan. Tolak koreksi setelah resi pertama agar keputusan pengiriman tidak berubah diam-diam.
- Bandingkan biaya aktual dengan ongkir bruto untuk keputusan selisih; tampilkan diskon ongkir dan beban bersih pembeli sebagai kolom terpisah. Dengan demikian voucher tidak tampak sebagai kesalahan kurir.
- API staf dengan izin Owner, input terbatas dan respons no-store. Tidak menambah data biaya ke API pelacakan tamu. Resi memiliki pemeriksaan aplikasi dan trigger DB untuk jalur tulis lain.
- Migrasi SQL aditif dan idempoten. Terapkan pada target setelah cadangan segar, pemulihan ke database sementara, uji dua kali, dan cek hitungan data lama.

## Risks / Trade-offs

- [Biaya final belum diketahui] → Staf dapat menyimpan catatan bertahap; resi menunggu semua paket. Untuk operasi nyata, tunggu konfirmasi tagihan kurir.
- [Selisih dari pembulatan atau kemasan] → Owner menyetujui dengan alasan; tidak ada angka toleransi buatan.
- [Pembayaran ditahan saat persetujuan] → pemeriksaan status diulang pada transaksi resi, persetujuan tidak membuka pengiriman dengan sendirinya.
