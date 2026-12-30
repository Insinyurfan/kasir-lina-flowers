## Why

Galeri publik, etalase retail, dua pelacak, dan menu internal saat ini terasa seperti beberapa situs berbeda. Pembeli perlu jalur yang jelas dari foto produk sampai pembayaran, sedangkan staf perlu memisahkan pekerjaan kasir dari pengaturan toko tanpa mengubah transaksi dan nota lama.

## What Changes

- **BREAKING untuk pesanan manual baru setelah checkout siap:** `/` tetap menjadi galeri foto tanpa harga, tetapi “Mau Pesan” dan aksi pada produk menuju `/toko` atau detail retail yang cocok saat alur pembayaran siap. Pengajuan manual publik baru ditutup pada cutover itu; akses pesanan manual lama dan operasi kasir tetap dipertahankan.
- Selaraskan seluruh halaman publik retail dengan identitas visual galeri utama: logo dan nama dari pengaturan toko yang sama, font, warna, latar, komponen, dan header responsif. Hilangkan navigasi “katalog manual/grosir” dari etalase setelah alur baru siap.
- Jadikan `/lacak` satu halaman pelacakan untuk pesanan manual lama dan retail, dengan mekanisme bukti akses masing-masing. `/toko/lacak` menjadi pengalihan kompatibilitas; status produksi dan resi dicatat staf serta tampil bagi pemilik pesanan yang sah.
- Sederhanakan `/toko/keranjang` menjadi daftar barang, pilihan, harga per pcs, kontrol jumlah/hapus, dan subtotal sementara. Alamat, layanan pengiriman, voucher, ringkasan tagihan, billing address, dan pembayaran pindah ke checkout dua kolom yang nyaman di ponsel.
- Siapkan tampilan seluruh 61 produk aktif yang kini terlihat di galeri sebagai retail, memakai foto lama dan harga awal per pcs dari harga dasar/varian per gross ÷ 144, dibulatkan ke rupiah. Empat harga dasar Rp0 ternyata mempunyai harga varian yang positif; pakai harga varian masing-masing. Harga awal dapat diedit Owner tanpa mengubah harga POS. Produk uji `[UJI]` ditarik setelah data nyata siap.
- Hilangkan syarat ukur berat dan panjang × lebar × tinggi **per produk** untuk tampil di etalase. Penawaran ongkir tetap memerlukan profil paket standar yang disetujui Owner atau aturan khusus, asal pengiriman, tujuan, dan tarif kurir sah; tidak ada ongkir buatan bila salah satunya belum siap. Biaya kirim kepada pembeli secara bawaan sebesar 2× tarif kurir yang sah dan tampil sebagai satu angka, sementara komponen serta selisih disimpan terpisah untuk audit staf.
- Setelah login, staf memilih area Kasir atau Marketplace. `/kasir/dashboard` membuka alur kasir lama, `/toko/dashboard` membuka pengelolaan retail dengan navigasi dan hak akses tersendiri. Tautan internal lama tetap kompatibel; operasi, nota, dan histori POS tetap menggunakan logika yang ada.
- Checkout tamu mengumpulkan email, nama depan/belakang, negara Indonesia, alamat lengkap, apartemen opsional, kota, pilihan provinsi, kode pos, telepon, opsi menyimpan informasi di perangkat, pilihan layanan yang tersedia, pilihan billing sama/berbeda, voucher, dan ringkasan produk. “Pay now” memulai Midtrans setelah total dikonfirmasi; kegagalan dapat dilanjutkan tanpa menggandakan order. Checkout nyata tetap bergate sampai data, profil paket, penyedia tarif, Midtrans, email, dan uji pilot siap.

## Capabilities

### New Capabilities

- `staff-workspaces`: pemilih area setelah login, dashboard/menus terpisah, peran, dan kompatibilitas tautan internal.

### Modified Capabilities

- `retail-storefront`: galeri utama sebagai pintu retail, identitas visual yang sama, dan penghapusan ajakan manual baru.
- `retail-product-catalog`: impor produk galeri, kesiapan tampilan tanpa ukuran per pcs, serta pratinjau dan koreksi Owner.
- `channel-pricing-and-product-units`: konversi satu kali dari harga gross yang ada untuk harga retail awal per pcs, tanpa mengubah harga POS atau menjadikan harga pelanggan sebagai sumber.
- `retail-guest-cart`: daftar barang dan subtotal saja; data tujuan serta ongkir tidak lagi muncul di keranjang.
- `retail-shipping-destination`: formulir kontak, tujuan, pin instan, billing, serta penyimpanan opsional yang aman pada checkout.
- `retail-packing-rules`: profil paket standar dapat menggantikan keharusan aturan per produk, tetap dengan batas kapasitas dan hasil ukur yang dikonfirmasi Owner.
- `shipping-package-estimation`: berat/ukuran paket dapat berasal dari profil standar berversi ketika ukuran per pcs kosong.
- `retail-shipping-quote-api`: penawaran ongkir diminta dan ditampilkan pada checkout setelah alamat siap, bukan pada keranjang.
- `retail-guest-checkout`: tahapan checkout, komponen biaya kirim, validasi billing, dan tindakan bayar yang jelas.
- `retail-online-orders`: snapshot kontak, billing, dasar tarif kurir dan biaya kirim pembeli.
- `retail-snap-payments`: tindakan “Pay now” dari checkout menuju sesi Midtrans tanpa tagihan ganda.
- `retail-shipping-cost-reconciliation`: bedakan tarif kurir, biaya kirim pembeli, dan biaya aktual kurir.
- `retail-guest-order-tracking`: satukan halaman pelacakan sambil mempertahankan bukti akses retail dan manual lama.

## Impact

Halaman `/`, `/toko/**`, `/lacak`, `/orderan`, `/login`, tata letak staf dan menu; API katalog, permintaan manual, ongkir, checkout, pembayaran, pelacakan; skema/snapshot order dan kebijakan pengiriman; pengaturan produk Owner dan migrasi data yang perlu cadangan serta rehearsal. Seluruh perubahan harus menjaga ID produk, transaksi/nota POS, pesanan manual lama, kunci akses, dan hak peran. Rilis pembelian nyata membutuhkan kredensial tarif, Midtrans, email, asal pengiriman, serta profil paket yang belum tersedia di Production.
