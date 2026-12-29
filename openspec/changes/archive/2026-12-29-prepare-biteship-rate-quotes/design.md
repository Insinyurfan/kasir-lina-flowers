## Context

Lihat `proposal.md`. `estimateShippingPackages` menghasilkan paket fisik siap atau alasan belum siap; `RetailShippingOrigin` menyimpan titik asal privat. Belum ada kemasan terukur atau produk yang diterbitkan. Biteship Rates API menerima kode pos atau koordinat serta daftar item dengan berat gram, ukuran sentimeter dan nilai barang rupiah.

## Goals / Non-Goals

**Goals:** Adapter server yang dapat diuji dengan fetch tiruan dan kelak dipakai checkout setelah semua data siap.

**Non-Goals:** Endpoint publik, kalkulasi kemasan otomatis, tarif multi-paket, pemesanan kurir, tracking API, dan penggunaan API key sungguhan sekarang.

## Decisions

1. Satu panggilan per mode. Reguler memakai kode pos kedua sisi untuk akurasi area SiCepat dan tidak memerlukan pin asal; instan memakai koordinat kedua sisi untuk Grab/Gojek. Titik tujuan tetap diisi pelanggan sebelum pengecekan tarif. Satu panggilan gabungan koordinat dapat membuat tarif reguler meleset; dua mode mungkin memakai dua request berbayar dan kelak hanya dipanggil ketika checkout siap.
2. Hanya satu paket siap yang diterima. Berat fisik dan dimensi luar paket terukur menjadi satu item dengan kuantitas 1, sementara nilai barang berasal dari server. Jika lebih dari satu paket, adapter menolak sampai aturan provider beberapa kiriman disepakati. Jangan menyatukan ukuran dua paket secara palsu.
3. Hasil bertipe `READY`, `NO_SERVICE`, `NOT_READY`, atau `UNAVAILABLE`. Respons provider dipilih dari allowlist kurir, metode pickup dan nominal eksplisit yang sah. Respons mentah, alamat asal dan token tidak diteruskan. Provider error tidak dipetakan menjadi harga nol.
4. Kunci dimasukkan hanya melalui argumen server dan tidak dibaca dari prefiks lingkungan `NEXT_PUBLIC_`. Pengujian menyuntikkan fetch tiruan sehingga tidak ada biaya API. Checkout nantinya wajib melakukan revalidasi harga, keranjang, asal dan paket sebelum pembayaran.

## Risks / Trade-offs

- Dua jenis tarif dapat memerlukan dua request Rates API berbayar → panggil hanya setelah data valid dan gunakan pencegahan permintaan berulang pada endpoint checkout kelak.
- Harga setelah packing dapat berubah → hasil adapter hanya penawaran, bukan jaminan; catat waktu dan input penawaran saat checkout dibangun.
- Semua paket belum terwakili → status belum siap, bukan tarif gabungan buatan.

## Migration Plan

Tidak ada migrasi skema atau pemakaian API nyata. Tambahkan pustaka dan tes; sambungkan ke endpoint checkout setelah akun testing, origin dan aturan kemasan tersedia.
