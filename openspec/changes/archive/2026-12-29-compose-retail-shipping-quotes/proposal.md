## Why

Kalkulator paket dan adaptor tarif retail sudah tersedia, tetapi belum ada satu alur server yang memastikan keduanya dipakai berurutan. Tanpa penghubung ini, checkout mendatang berisiko meminta tarif dari paket yang belum terukur atau menampilkan hasil parsial sebagai harga final.

## What Changes

- Menambahkan penghubung domain server untuk menyusun estimasi paket, memeriksa kesiapan rute reguler dan instan, lalu meminta tarif hanya untuk mode yang siap.
- Menandai hasil sebagai penawaran sementara yang harus diperiksa ulang sebelum tagihan.
- Menguji penghubung memakai data sintetis dan respons provider tiruan, tanpa panggilan API nyata.

## Capabilities

### New Capabilities

- `retail-shipping-quote-orchestration`: menyusun estimasi paket dan penawaran dua mode kurir dengan status eksplisit, asal paket terlacak, serta tanpa tarif buatan.

### Modified Capabilities

Tidak ada.

## Impact

Modul domain baru di `lib/`, tipe fetch adaptor tarif, tes domain, dan dokumentasi. Tidak menambah endpoint publik, migrasi database, checkout, atau produk terbit.
