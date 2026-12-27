## Why

[Acuan Phase 0.1](../../../../docs/baseline/pos-dan-database.md#selisih-terhadap-harden-api-auth) menemukan bahwa beberapa cabang API masih dapat mengembalikan data internal di luar cakupan pemanggil. Sebelum katalog diperluas, Lina Flowers perlu menjaga harga grosir, data pesanan dan akses staf sambil mempertahankan POS, cetak, keranjang Tamu dan pemesanan manual.

## What Changes

- Buat kebijakan server yang mencakup 84 pasangan rute dan metode acuan beserta cabang publik, peran, objek, kolom dan efek tulis. Periksa setiap tambahan rute dengan aturan yang sama.
- **BREAKING** Batasi pembacaan master, pengaturan penuh, harga, varian, kode pelanggan, data akun dan unggahan menurut kebutuhan peran. Pengunjung publik hanya menerima informasi katalog dan identitas toko yang ditujukan untuk umum. Sediakan tampilan data minimum untuk keranjang Tamu, profil sendiri dan pemilih kasir.
- **BREAKING** Pertahankan kode order manual untuk ringkasan aman. Lindungi rincian negosiasi dan revisi menggunakan verifikasi tambahan pada pesanan terkait. Jangan kirim harga saat Menunggu atau Ditolak. Pertahankan pelacakan TRX tanpa login staf.
- Batasi notifikasi menurut peran sesi dan keranjang menurut pengguna serta ruang pakai. Tolak peran asing secara eksplisit. Pastikan konfigurasi sesi khusus digunakan sesuai ketentuan lama. Bedakan penolakan akses staf dari kegagalan verifikasi publik.
- Cocokkan bukti regresi dengan [harden-api-auth](../../harden-api-auth/tasks.md). Pakai ulang helper dan bukti yang masih berlaku. Pisahkan pengujian lokal dari rilis, pengaturan hosting dan penutupan change lama.

## Capabilities

### New Capabilities

- `internal-api-boundaries` — kontrak akses per cabang dan proyeksi data untuk alur publik, Tamu dan staf pada aplikasi lama, disertai pengujian isolasi dan kompatibilitas.

### Modified Capabilities

Tidak ada spesifikasi permanen terdaftar pada saat proposal dibuat. `api-authorization` masih berupa [delta aktif](../../harden-api-auth/specs/api-authorization/spec.md). Change ini memperinci batas objek dan kolom yang belum dicakupnya. Perbedaan kebijakan dan urutan penyelarasan dijelaskan di [design.md](design.md).

## Impact

- **Ruang kerja saat apply** meliputi handler dan helper terkait, pemanggil di katalog, orderan, lacak, login, layout, produk, akun, POS, notifikasi, laporan dan dokumen cetak, serta pengujian lokal terisolasi.
- **Dipertahankan** mencakup role Owner, Admin dan Tamu, negosiasi grosir, dokumen lama serta produksi manual. Tidak memperkenalkan akun retail, penyedia eksternal, migrasi atau perubahan aturan stok, tarif maupun histori.
- **Batas Phase 0.2** mencakup siapa yang boleh meminta operasi. Pencegahan hilangnya histori termasuk untuk Owner tetap menjadi kewajiban Phase 0.3. Lihat [keputusan H1, P1, S1](../../../../LINA_FLOWERS_MASTER_CONTEXT.md#11-klarifikasi-operasional-terbaru).
- Proposal ini belum mengubah aplikasi, konfigurasi, database atau deployment. Rincian perilaku yang diusulkan perlu ditinjau sebelum apply.
