// Proyeksi untuk pembaca internal. Nilai katalog tetap terpisah dari snapshot.
type Identity = {
  productName: string | null;
  nameSource: string | null;
  product: { nama_produk: string };
};

export function namaHistoris(row: Identity) {
  if (row.productName?.trim()) return row.productName;
  if (!row.nameSource && row.product.nama_produk.trim()) return row.product.nama_produk;
  return "Tidak tercatat";
}

export function variasiHistoris(row: { variantId: number | null; variantName: string | null }) {
  return row.variantName || (row.variantId ? "Tidak tercatat" : null);
}

export function satuanHistoris(row: { satuanHarga: string }) {
  return row.satuanHarga.trim() ? row.satuanHarga : "Tidak tercatat";
}

type Detail = Identity & {
  variantId: number | null;
  variantName: string | null;
  satuanHarga: string;
  unitSource: string | null;
  jumlah: number;
  basePrice: number;
  priceModifier: number | null;
  subtotal: number;
};

export function histori<T extends { items: Detail[] }>(transaction: T) {
  return {
    ...transaction,
    items: transaction.items.map(row => {
      const notes = [];
      const nama_produk = namaHistoris(row);
      if (!row.productName?.trim() && !row.nameSource) notes.push("Nama katalog belum diamankan");
      if (row.nameSource === "transition") notes.push("Nama saat transisi");
      if (row.nameSource === "unknown" || (row.variantId && !row.variantName)) notes.push("Identitas tidak lengkap");
      if (!row.unitSource || row.unitSource === "legacy") notes.push("Satuan lama belum terverifikasi");
      if (row.unitSource === "default") notes.push("Satuan bawaan");
      if (!row.satuanHarga.trim()) notes.push("Satuan tidak tercatat");
      if (row.jumlah <= 0 || row.subtotal !== (row.basePrice + (row.priceModifier ?? 0)) * row.jumlah) {
        notes.push("Periksa jumlah dan subtotal");
      }
      return {
        ...row,
        product: { ...row.product, nama_produk },
        variantName: variasiHistoris(row),
        satuanHarga: satuanHistoris(row),
        catatanHistori: notes.join(" · ") || null,
      };
    }),
  };
}
