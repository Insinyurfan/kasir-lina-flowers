## Context

Lihat [proposal](proposal.md). `RetailPaymentAttempt` menyimpan satu referensi Snap dan order `PAID` tetap terpisah dari `Transaction` POS. Webhook serta rekonsiliasi Phase 4.1 memeriksa GET Status, tetapi status refund kini masih masuk anomali umum. Kunci Midtrans nyata belum ada; `RETAIL_CHECKOUT_ENABLED` dan `RETAIL_PAYMENTS_ENABLED` tetap mati.

Midtrans menyediakan `/v2/{order_id atau transaction_id}/refund` dengan `refund_key` unik dan `amount`. GET Status mencantumkan daftar refund, termasuk `refund_key`, nominal, dan `bank_confirmed_at`; penerimaan instruksi belum membuktikan dana sudah kembali. Beberapa metode harus dikembalikan di luar Midtrans. Rujukan: [Refund API](https://docs.midtrans.com/reference/refund-transactions-card), [GET Status](https://docs.midtrans.com/docs/get-status-api-requests), [metode refund](https://docs.midtrans.com/docs/how-can-i-refund-transaction).

## Goals / Non-Goals

**Goals:** Persetujuan Owner yang dapat diaudit; batas kumulatif dan per komponen; satu kunci per instruksi; verifikasi konfirmasi provider; penahanan pemenuhan dan tampilan status tamu yang benar.

**Non-Goals:** Mengirim transfer bank di luar Midtrans, membatalkan otomatis order terkirim, mengubah POS/histori lama, menghitung ulang voucher, biaya gateway atau pajak, dan membuka refund produksi tanpa akun provider nyata.

## Decisions

- `RetailRefundRequest` berelasi ke percobaan pembayaran, menyimpan nominal barang/packing/ongkir, alasan, keputusan, status, `refundKey` unik, waktu provider/bank, versi dan aktor. `RetailRefundEvent` menyimpan transisi minimum. Tidak menyimpan payload mentah atau detail bank. Alternatif satu kolom refund pada order tidak dapat menampung refund parsial berulang dan audit.
- Admin/Owner membuat permintaan; hanya Owner memutuskan. Permintaan `REQUESTED` tidak mengurangi saldo yang tersedia. Saat persetujuan, transaksi serializable mengunci order dan payment attempt, menjumlah refund `APPROVED`, `SUBMITTING`, `UNKNOWN`, `ACCEPTED`, `CONFIRMED` serta kasus tinjauan berpotensi telah dikirim; nilai komponen tidak boleh melampaui snapshot neto. Tolak versi atau kuota yang sudah berubah. Alternatif validasi di browser rentan balapan.
- Persetujuan menyimpan `refundKey` dan nominal sebelum jaringan. Instruksi provider hanya dapat dimulai Owner ketika `RETAIL_REFUNDS_ENABLED=true`, konfigurasi Midtrans sesuai environment tagihan, metode diketahui mendukung, dan order tidak mempunyai mismatch/reversal. Aksi atomik mengubah `APPROVED` menjadi `SUBMITTING`, lalu memanggil provider di luar transaksi. Kegagalan jaringan menjadi `UNKNOWN`; tidak membuat key baru. Respons penolakan definitif dapat kembali ke Owner untuk tinjauan, tetapi saldo tetap ditahan sampai yakin provider tidak memprosesnya. Alternatif memanggil provider dalam transaksi menahan kunci terlalu lama.
- Rekonsiliasi GET Status memverifikasi referensi, merchant, lingkungan, IDR, nominal pembayaran, daftar refund dan identitas refund. Key+nominal yang cocok tanpa `bank_confirmed_at` menjadi `ACCEPTED`; dengan `bank_confirmed_at` menjadi `CONFIRMED`. Status refund pada webhook bertanda tangan memicu rekonsiliasi yang sama, bukan langsung mengubah order. Event berulang idempoten. Tidak adanya key saat jaringan ambigu tidak langsung mengizinkan key baru; Owner perlu meninjau dan bila aman mengulang key yang sama. Alternatif menganggap HTTP 200 refund sebagai selesai ditolak.
- `paymentHold` dipertahankan ketika refund terbuka, anomali, atau reversal. Pelepasan hold dilakukan lewat keputusan Owner sesudah status terverifikasi dan tidak boleh menghapus hold dari alasan lain. Refund penuh tidak otomatis mengubah order; Owner dapat menutup order yang belum memiliki kiriman dengan audit. Refund sebagian tidak mengubah pcs, snapshot harga atau kuota voucher.
- Metode yang Midtrans tidak dukung ditandai `MANUAL_REVIEW`, bukan `CONFIRMED`. Toko menyelesaikan transfer di luar aplikasi dengan prosedur keuangan terpisah; status tamu tidak menyebutnya selesai. Sebelum pilot, pilih kanal Snap yang refund-nya telah diuji pada akun toko atau tetapkan prosedur lanjutan untuk metode lain. Alternatif menandai selesai berdasarkan bukti input staf bertentangan dengan keputusan pemilik tentang verifikasi resmi.

## Risks / Trade-offs

- [Timeout setelah refund diterima] → Kunci refund persisten, status `UNKNOWN`, GET Status dan larangan membuat key baru.
- [Bank belum mengonfirmasi meski Midtrans menerima] → Status `ACCEPTED` tetap terlihat menunggu, tidak menjadi `CONFIRMED`.
- [Dua persetujuan bersamaan] → Kunci baris dan validasi jumlah pada transaksi serializable, ditambah uji balapan PostgreSQL.
- [Metode tanpa dukungan refund provider] → `MANUAL_REVIEW` dan tanpa label selesai; perlu SOP luar aplikasi sebelum kanal itu diaktifkan.
- [Order sudah dikirim atau reversal] → Hold, tinjauan Owner, tidak ada pembatalan otomatis.

## Migration Plan

Cadangkan target; pulihkan salinan `public` dan jalankan SQL aditif dua kali; pastikan data lama dan tabel pembayaran tetap utuh. Terapkan hanya setelah rehearsal lulus. Deploy Preview dengan `RETAIL_REFUNDS_ENABLED=false`, checkout dan pembayaran tetap mati. Rollback aplikasi tidak menghapus catatan refund atau menutup proses yang sudah dikirim ke provider; rekonsiliasi tetap wajib.
