## Context

Lihat [proposal](proposal.md) dan [spesifikasi](specs/retail-transactional-email/spec.md). Checkout sekarang mengembalikan bukti guest pada respons dan menyimpan hash di order. Transisi pembayaran, refund dan resi sudah berada dalam transaksi database. Domain produksi belum memakai cabang ini. Vercel Hobby dapat membatasi jadwal cron menjadi harian; pemanggilan bisa terlewat atau berganda. Resend memiliki deduplikasi request dalam jendela 24 jam, bukan selamanya.

## Goals / Non-Goals

**Goals:** Outbox tahan restart, pengiriman dan retry aman, email awal berisi bukti akses, pemulihan oleh staf, tanpa menggandakan bisnis.

**Non-Goals:** Email pemasaran, akun pelanggan, jaminan delivery inbox, mengirim email nyata dari data uji, atau membuka checkout produksi.

## Decisions

- `RetailEmailOutbox` menyimpan `eventKey` unik, order dan jenis event, penerima, ciphertext pesan/snapshot, hash bukti bila relevan, status, jumlah percobaan, waktu klaim, batas deduplikasi, ID provider, kesalahan aman dan waktu hasil. Buat baris pada transaksi bisnis yang sama. Setiap isi pesan tetap stabil untuk kunci provider yang sama; alternatif merender ulang saat retry berisiko mengirim payload berbeda dengan kunci sama.
- Enkripsi isi pesan dengan AES-256-GCM dan kunci khusus dari lingkungan. Email awal dibentuk saat checkout memakai token yang sedang tersedia; rotasi Owner membuat event baru. Pekerja membandingkan hash bukti pada order sebelum pengiriman; bila berbeda, event dibatalkan dan ciphertext dihapus. Setelah sukses, ciphertext dihapus. Alternatif menyimpan token mentah dalam JSON outbox ditolak.
- Adapter Resend HTTP memakai `Idempotency-Key` stabil per event, `fetch` timeout terbatas dan respons terstruktur. Hanya retry otomatis saat usia instruksi masih dalam jendela deduplikasi; timeout di luar jendela menjadi `REVIEW`. Kegagalan pasti dapat dicoba ulang setelah jeda dengan batas. Alternatif SMTP tidak memiliki deduplikasi lintas timeout yang sama.
- Klaim pekerjaan memakai transaksi database dan `FOR UPDATE SKIP LOCKED`; satu pemanggilan memproses sejumlah kecil baris. Eksekusi setelah respons dapat mempercepat pengiriman, sedangkan cron harian dan tombol staf memulihkan pekerjaan terlewat. Cron dan staf memakai fungsi klaim yang sama. Jadwal tidak menjadi sumber kebenaran.
- Email order awal dan rotasi hanya dapat dibuat bila kunci enkripsi valid. Checkout gate tambahan memastikan konfigurasi siap sebelum order publik diaktifkan. Transisi pembayaran/refund/pengiriman tidak boleh gagal karena email: bila konfigurasi kemudian hilang, pekerjaan aman tanpa token dapat ditahan untuk staf dan transaksi bisnis tetap berjalan.

## Risks / Trade-offs

- [Koneksi putus sesudah provider menerima] → retry kunci yang sama hanya dalam 24 jam; setelah itu tinjauan Owner dengan bukti dashboard provider.
- [Cron terlewat atau berulang] → outbox durable, klaim atomik dan halaman staf untuk memproses antrean.
- [Bukti akses diputar ketika email mengantre] → periksa hash terkini sebelum instruksi dan batalkan pesan lama.
- [Kunci enkripsi hilang/berubah] → pekerjaan tetap ditahan, tidak mencoba menebak atau menampilkan ciphertext; perlu pemulihan kunci lama atau penerbitan akses baru oleh Owner.

## Migration Plan

Cadangkan Supabase, pulihkan salinan dan jalankan SQL aditif dua kali; pastikan data POS dan order stabil. Terapkan skema sebelum push aplikasi. Uji provider dengan server tiruan, lalu Preview dengan gate email mati. Setelah akun, domain, kunci enkripsi dan DNS siap, lakukan uji end-to-end sandbox secara terpisah sebelum mengaktifkan email/checkout.
